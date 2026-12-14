// CFEI and Certificate of Annual Inspection.
import { StatusCodes } from "http-status-codes";
import Certificate from "../models/Certificate.js";
import BuildingPermit from "../models/BuildingPermit.js";
import { nextNumber } from "../models/Counter.js";
import { BadRequestError } from "../errors/customErrors.js";
import { annualFees, cfeiFees, FEE_SCHEDULE } from "../utils/feeSchedule.js";
import {
    actorOf,
    applyPayment,
    assignNumberAfterSave,
    checkPayment,
    createActionRunner,
    describeWorkflow,
    log,
} from "../utils/workflow.js";
import {
    CERT_FEE_PRESETS,
    CERT_STATUS,
    CERT_STATUS_LABELS,
    CERTIFICATE_TYPES,
    INSPECTION_RESULT,
    PERMIT_STATUS,
    USER_ROLES,
} from "../utils/constants.js";

const S = CERT_STATUS;
const R = USER_ROLES;

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Only the fields of the request form, never workflow fields.
const pickRequest = (body) => {
    const { type, owner, location, building, electrical, inspectionYear } = body;
    return {
        type,
        owner,
        location,
        building,
        electrical: type === "cfei" ? electrical : undefined,
        inspectionYear: type === "annual" ? inspectionYear : undefined,
    };
};

// Links the request to a building permit in this system when the number
// matches one; an old permit number that isn't in the system is kept as text.
const linkBuildingPermit = async (certificate, buildingPermitNo) => {
    const no = typeof buildingPermitNo === "string" ? buildingPermitNo.trim().toUpperCase() : "";
    certificate.buildingPermitNo = no || undefined;
    certificate.buildingPermit = undefined;
    if (!no) return;

    const permit = await BuildingPermit.findOne({ permitNo: no }).select("status");
    if (!permit) return;
    if (![PERMIT_STATUS.ISSUED, PERMIT_STATUS.RELEASED].includes(permit.status)) {
        throw new BadRequestError(`building permit ${no} has not been issued`);
    }
    certificate.buildingPermit = permit._id;
};

const inspectionCheck = (c, body) => {
    if (body.dateInspected) {
        const date = new Date(body.dateInspected);
        if (Number.isNaN(date.getTime())) throw new BadRequestError("date inspected is not a valid date");
        if (date.getTime() > Date.now() + 24 * 60 * 60 * 1000)
            throw new BadRequestError("date inspected cannot be in the future");
    }
};

const recordInspection = (result) => (c, body, actor) => {
    c.inspections.push({
        result,
        findings: typeof body.remarks === "string" ? body.remarks.trim() : undefined,
        dateInspected: body.dateInspected ? new Date(body.dateInspected) : new Date(),
        inspectedBy: actor.byName,
        by: actor.by,
    });
};

const ACTIONS = {
    passInspection: {
        label: "Inspection passed",
        from: [S.FOR_INSPECTION],
        to: S.FOR_ASSESSMENT,
        roles: [R.INSPECTOR],
        check: inspectionCheck,
        apply: recordInspection(INSPECTION_RESULT.PASSED),
    },
    failInspection: {
        label: "Inspection failed - returned for correction",
        from: [S.FOR_INSPECTION],
        to: S.FOR_CORRECTION,
        roles: [R.INSPECTOR],
        remarksRequired: true,
        check: inspectionCheck,
        apply: recordInspection(INSPECTION_RESULT.FAILED),
    },
    requestReinspection: {
        label: "Corrections done - re-inspection requested",
        from: [S.FOR_CORRECTION],
        to: S.FOR_INSPECTION,
        roles: [R.RECEIVING],
    },
    issueOrderOfPayment: {
        label: "Order of payment issued",
        from: [S.FOR_ASSESSMENT],
        to: S.FOR_PAYMENT,
        roles: [R.ASSESSOR],
        check: (c) => {
            if (!c.fees.length) throw new BadRequestError("assess the fees first");
        },
    },
    recordPayment: {
        label: "Payment received",
        from: [S.FOR_PAYMENT],
        to: S.FOR_APPROVAL,
        roles: [R.CASHIER],
        check: checkPayment,
        apply: applyPayment,
        remarks: (c) => `O.R. No. ${c.payment.orNumber}`,
    },
    approve: {
        label: "Approved - certificate issued",
        from: [S.FOR_APPROVAL],
        to: S.ISSUED,
        roles: [R.BUILDING_OFFICIAL],
        apply: (c, body, actor) => {
            c.dateIssued = new Date();
            c.approvedBy = actor.byName;
            if (c.type === "annual") {
                const validUntil = new Date(c.dateIssued);
                validUntil.setFullYear(validUntil.getFullYear() + 1);
                c.validUntil = validUntil;
            }
        },
        afterSave: (c) =>
            assignNumberAfterSave(c, {
                field: "certificateNo",
                prefix: CERTIFICATE_TYPES[c.type].prefix,
                remark: (no) => `Certificate No. ${no}`,
            }),
    },
    release: {
        label: "Certificate released",
        from: [S.ISSUED],
        to: S.RELEASED,
        roles: [R.RECEIVING],
        check: (c, body) => {
            if (typeof body.releasedTo !== "string" || !body.releasedTo.trim())
                throw new BadRequestError("name of person receiving is required");
        },
        apply: (c, body) => {
            c.releasedTo = body.releasedTo.trim();
            c.releasedAt = new Date();
        },
        remarks: (c) => `Received by ${c.releasedTo}`,
    },
    disapprove: {
        label: "Request disapproved",
        from: [S.FOR_INSPECTION, S.FOR_CORRECTION, S.FOR_ASSESSMENT, S.FOR_APPROVAL],
        to: S.DISAPPROVED,
        roles: [R.BUILDING_OFFICIAL],
        remarksRequired: true,
    },
    cancel: {
        label: "Request cancelled",
        from: [S.FOR_INSPECTION, S.FOR_CORRECTION, S.FOR_ASSESSMENT, S.FOR_PAYMENT, S.FOR_APPROVAL, S.ISSUED],
        to: S.CANCELLED,
        roles: [R.BUILDING_OFFICIAL],
        remarksRequired: true,
    },
};

// Sent to the client with the permit options (GET /permits/options).
export const CERTIFICATE_OPTIONS = {
    types: CERTIFICATE_TYPES,
    statusLabels: CERT_STATUS_LABELS,
    feePresets: CERT_FEE_PRESETS,
    feeSchedule: FEE_SCHEDULE,
    workflow: describeWorkflow(ACTIONS),
};

export const runCertificateAction = createActionRunner({
    actions: ACTIONS,
    statusLabels: CERT_STATUS_LABELS,
    docKey: "certificate",
});

// ---- CRUD -------------------------------------------------------------------

export const getAllCertificates = async (req, res) => {
    const str = (v) => (typeof v === "string" ? v : "");
    const type = str(req.query.type);
    const status = str(req.query.status);
    const search = str(req.query.search).trim();
    const pageNum = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 15));

    const query = {};
    if (type) query.type = type;
    if (status) query.status = status;
    if (search) {
        const regex = { $regex: escapeRegex(search), $options: "i" };
        query.$or = [
            { requestNo: regex },
            { certificateNo: regex },
            { buildingPermitNo: regex },
            { "owner.lastName": regex },
            { "owner.firstName": regex },
            { "building.name": regex },
            { "location.barangay": regex },
        ];
    }

    const [totalCertificates, certificates] = await Promise.all([
        Certificate.countDocuments(query),
        Certificate.find(query)
            .select("type requestNo certificateNo buildingPermitNo status owner location.barangay building.name inspectionYear createdAt")
            .sort({ createdAt: -1 })
            .skip((pageNum - 1) * limitNum)
            .limit(limitNum),
    ]);

    res.status(StatusCodes.OK).json({
        totalCertificates,
        totalPages: Math.ceil(totalCertificates / limitNum),
        currentPage: pageNum,
        certificates,
    });
};

export const getCertificateStats = async (req, res) => {
    const byStatus = await Certificate.aggregate([
        { $group: { _id: { type: "$type", status: "$status" }, count: { $sum: 1 } } },
    ]);
    const counts = Object.fromEntries(
        Object.keys(CERTIFICATE_TYPES).map((t) => [t, Object.fromEntries(Object.values(S).map((s) => [s, 0]))]),
    );
    byStatus.forEach(({ _id, count }) => {
        if (counts[_id.type]) counts[_id.type][_id.status] = count;
    });
    res.status(StatusCodes.OK).json({ counts });
};

export const getCertificate = (req, res) => {
    res.status(StatusCodes.OK).json({ certificate: req.certificate });
};

export const createCertificate = async (req, res) => {
    const actor = await actorOf(req);
    const certificate = new Certificate({
        ...pickRequest(req.body),
        requestNo: await nextNumber("INSP"),
        createdBy: req.user.userId,
    });
    await linkBuildingPermit(certificate, req.body.buildingPermitNo);
    log(certificate, actor, `${CERTIFICATE_TYPES[certificate.type].short} request received`);
    await certificate.save();
    res.status(StatusCodes.CREATED).json({ certificate });
};

export const updateCertificate = async (req, res) => {
    const { certificate } = req;
    if (req.body.type !== certificate.type) {
        throw new BadRequestError("the certificate type cannot be changed; cancel and file a new request");
    }
    certificate.set(pickRequest(req.body));
    await linkBuildingPermit(certificate, req.body.buildingPermitNo);
    log(certificate, await actorOf(req), "Request details updated");
    await certificate.save();
    res.status(StatusCodes.OK).json({ certificate });
};

export const deleteCertificate = async (req, res) => {
    if ([S.ISSUED, S.RELEASED].includes(req.certificate.status)) {
        throw new BadRequestError("issued certificates cannot be deleted; cancel instead");
    }
    await req.certificate.deleteOne();
    res.status(StatusCodes.OK).json({ msg: "request deleted" });
};

// Suggested fee lines from the schedule. Saves nothing: the Assessor reviews
// them, can edit, then saves with PUT /fees.
export const calculateCertificateFees = (req, res) => {
    const input = req.body && typeof req.body === "object" ? req.body : {};
    const result = req.certificate.type === "cfei" ? cfeiFees(input) : annualFees(input);
    res.status(StatusCodes.OK).json(result);
};

export const updateCertificateFees = async (req, res) => {
    const { certificate } = req;
    const actor = await actorOf(req);
    certificate.fees = req.body.fees.map(({ description, amount }) => ({ description, amount }));
    certificate.assessedBy = actor.byName;
    certificate.assessedAt = new Date();
    log(certificate, actor, "Fees assessed");
    await certificate.save();
    res.status(StatusCodes.OK).json({ certificate });
};
