import { StatusCodes } from "http-status-codes";
import BuildingPermit from "../models/BuildingPermit.js";
import User from "../models/User.js";
import { nextNumber } from "../models/Counter.js";
import {
    BadRequestError,
    NotFoundError,
    UnauthorizedError,
} from "../errors/customErrors.js";
import {
    APPLICATION_TYPES,
    DISCIPLINES,
    EVALUATION_STATUS,
    FEE_PRESETS,
    FORMS_OF_OWNERSHIP,
    OCCUPANCY_GROUPS,
    PERMIT_STATUS,
    PROFESSIONALS,
    REQUIREMENT_STATUS,
    ROLE_LABELS,
    SCOPES_OF_WORK,
    STATUS_LABELS,
    USER_ROLES,
} from "../utils/constants.js";

const S = PERMIT_STATUS;
const R = USER_ROLES;

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const actorOf = async (req) => {
    const user = await User.findById(req.user.userId);
    return { by: req.user.userId, byName: user?.fullName || user?.username };
};

const log = (permit, actor, action, remarks) => {
    permit.history.push({ ...actor, action, status: permit.status, remarks });
};

// Only the fields of the application form, never workflow fields.
const pickApplication = (body) => {
    const { applicationType, scopeOfWork, scopeOthers, owner, location, project, representative, professionals } = body;
    return { applicationType, scopeOfWork, scopeOthers, owner, location, project, representative, professionals };
};

export const getOptions = (req, res) => {
    res.status(StatusCodes.OK).json({
        office: {
            lgu: process.env.OFFICE_LGU || "",
            province: process.env.OFFICE_PROVINCE || "",
            name: process.env.OFFICE_NAME || "Office of the Building Official",
        },
        statusLabels: STATUS_LABELS,
        roleLabels: ROLE_LABELS,
        applicationTypes: APPLICATION_TYPES,
        scopesOfWork: SCOPES_OF_WORK,
        occupancyGroups: OCCUPANCY_GROUPS,
        formsOfOwnership: FORMS_OF_OWNERSHIP,
        professionals: PROFESSIONALS,
        disciplines: DISCIPLINES,
        feePresets: FEE_PRESETS,
        workflow: WORKFLOW,
    });
};

export const getAllPermits = async (req, res) => {
    const { page = 1, limit = 15, search = "", status = "" } = req.query;

    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.max(1, Number(limit));
    const skip = (pageNum - 1) * limitNum;

    const query = {};
    if (status) query.status = status;
    if (search) {
        const regex = { $regex: escapeRegex(search), $options: "i" };
        query.$or = [
            { applicationNo: regex },
            { permitNo: regex },
            { "owner.lastName": regex },
            { "owner.firstName": regex },
            { "project.title": regex },
            { "location.barangay": regex },
        ];
    }

    const totalPermits = await BuildingPermit.countDocuments(query);
    const totalPages = Math.ceil(totalPermits / limitNum);

    const permits = await BuildingPermit.find(query)
        .select("applicationNo permitNo status scopeOfWork owner location project.title project.occupancyGroup totalFees createdAt")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum);

    res.status(StatusCodes.OK).json({
        totalPermits,
        totalPages,
        currentPage: pageNum,
        permits,
    });
};

export const getStats = async (req, res) => {
    const year = new Date().getFullYear();
    const startOfYear = new Date(year, 0, 1);

    const [byStatus, collected, issuedThisYear, recent] = await Promise.all([
        BuildingPermit.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
        BuildingPermit.aggregate([
            { $match: { "payment.datePaid": { $gte: startOfYear } } },
            { $group: { _id: null, total: { $sum: "$payment.amount" } } },
        ]),
        BuildingPermit.countDocuments({ dateIssued: { $gte: startOfYear } }),
        BuildingPermit.find()
            .select("applicationNo status owner project.title updatedAt")
            .sort({ updatedAt: -1 })
            .limit(8),
    ]);

    const counts = Object.fromEntries(Object.values(S).map((s) => [s, 0]));
    byStatus.forEach(({ _id, count }) => (counts[_id] = count));

    res.status(StatusCodes.OK).json({
        counts,
        collectedThisYear: collected[0]?.total || 0,
        issuedThisYear,
        recent,
    });
};

export const getPermit = (req, res) => {
    res.status(StatusCodes.OK).json({ permit: req.permit });
};

export const createPermit = async (req, res) => {
    const actor = await actorOf(req);
    const permit = new BuildingPermit({
        ...pickApplication(req.body),
        applicationNo: await nextNumber("APP"),
        createdBy: req.user.userId,
    });
    log(permit, actor, "Application received");
    await permit.save();
    res.status(StatusCodes.CREATED).json({ permit });
};

export const updatePermit = async (req, res) => {
    const { permit } = req;
    permit.set(pickApplication(req.body));
    log(permit, await actorOf(req), "Application details updated");
    await permit.save();
    res.status(StatusCodes.OK).json({ permit });
};

export const deletePermit = async (req, res) => {
    if ([S.ISSUED, S.RELEASED].includes(req.permit.status)) {
        throw new BadRequestError("issued permits cannot be deleted; cancel instead");
    }
    await req.permit.deleteOne();
    res.status(StatusCodes.OK).json({ msg: "application deleted" });
};

export const updateRequirements = async (req, res) => {
    const { permit } = req;
    const updates = new Map(req.body.requirements.map((r) => [r.code, r]));
    permit.requirements.forEach((reqt) => {
        const update = updates.get(reqt.code);
        if (update) {
            reqt.status = update.status;
            reqt.remarks = update.remarks;
        }
    });
    log(permit, await actorOf(req), "Documentary requirements updated");
    await permit.save();
    res.status(StatusCodes.OK).json({ permit });
};

export const updateEvaluation = async (req, res) => {
    const { permit } = req;
    const evaluation = permit.evaluations.find((e) => e.discipline === req.params.discipline);
    if (!evaluation) throw new NotFoundError("evaluation not found");

    const actor = await actorOf(req);
    evaluation.status = req.body.status;
    evaluation.remarks = req.body.remarks;
    evaluation.evaluatedBy = actor.byName;
    evaluation.evaluatedAt = new Date();
    log(
        permit,
        actor,
        `${evaluation.label} evaluation: ${req.body.status.replace("_", "-")}`,
        req.body.remarks,
    );
    await permit.save();
    res.status(StatusCodes.OK).json({ permit });
};

export const updateFees = async (req, res) => {
    const { permit } = req;
    const actor = await actorOf(req);
    permit.fees = req.body.fees.map(({ description, amount }) => ({ description, amount }));
    permit.assessedBy = actor.byName;
    permit.assessedAt = new Date();
    log(permit, actor, "Fees assessed");
    await permit.save();
    res.status(StatusCodes.OK).json({ permit });
};

// ---- Workflow ---------------------------------------------------------------
// Each action moves the application from one of `from` to `to`.
// `check` throws if the record isn't ready; `apply` writes extra fields.

const allDone = (items, doneStatuses) => items.every((i) => doneStatuses.includes(i.status));

const ACTIONS = {
    startEvaluation: {
        label: "Forwarded for technical evaluation",
        from: [S.FILED],
        to: S.UNDER_EVALUATION,
        roles: [R.RECEIVING],
        check: (p) => {
            if (!allDone(p.requirements, [REQUIREMENT_STATUS.SUBMITTED, REQUIREMENT_STATUS.NOT_APPLICABLE]))
                throw new BadRequestError("complete the documentary requirements first");
        },
    },
    returnForCompliance: {
        label: "Returned to applicant for compliance",
        from: [S.UNDER_EVALUATION],
        to: S.FOR_COMPLIANCE,
        roles: [R.EVALUATOR, R.BUILDING_OFFICIAL],
        remarksRequired: true,
    },
    resubmit: {
        label: "Compliance resubmitted",
        from: [S.FOR_COMPLIANCE],
        to: S.UNDER_EVALUATION,
        roles: [R.RECEIVING],
        apply: (p) => {
            // Findings flagged non-compliant go back to pending for re-evaluation.
            p.evaluations.forEach((e) => {
                if (e.status === EVALUATION_STATUS.NON_COMPLIANT) e.status = EVALUATION_STATUS.PENDING;
            });
        },
    },
    endorseForAssessment: {
        label: "Evaluation complete - endorsed for assessment",
        from: [S.UNDER_EVALUATION],
        to: S.FOR_ASSESSMENT,
        roles: [R.EVALUATOR, R.BUILDING_OFFICIAL],
        check: (p) => {
            if (!allDone(p.evaluations, [EVALUATION_STATUS.COMPLIANT, EVALUATION_STATUS.NOT_APPLICABLE]))
                throw new BadRequestError("all disciplines must be compliant or N/A");
        },
    },
    issueOrderOfPayment: {
        label: "Order of payment issued",
        from: [S.FOR_ASSESSMENT],
        to: S.FOR_PAYMENT,
        roles: [R.ASSESSOR],
        check: (p) => {
            if (!p.fees.length) throw new BadRequestError("assess the fees first");
        },
    },
    recordPayment: {
        label: "Payment received",
        from: [S.FOR_PAYMENT],
        to: S.FOR_APPROVAL,
        roles: [R.CASHIER],
        check: async (p, body) => {
            const orNumber = typeof body.orNumber === "string" ? body.orNumber.trim() : "";
            if (!orNumber) throw new BadRequestError("O.R. number is required");

            const amount = Number(body.amount);
            if (body.amount === undefined || body.amount === "" || !Number.isFinite(amount))
                throw new BadRequestError("amount paid must be a number");
            if (amount < p.totalFees)
                throw new BadRequestError(`amount paid is less than total fees (${p.totalFees.toFixed(2)})`);

            if (body.datePaid) {
                const datePaid = new Date(body.datePaid);
                if (Number.isNaN(datePaid.getTime())) throw new BadRequestError("date paid is not a valid date");
                // A plain yyyy-mm-dd is read as UTC midnight; allow a day so
                // "today" is never rejected because of the time zone.
                if (datePaid.getTime() > Date.now() + 24 * 60 * 60 * 1000) throw new BadRequestError("date paid cannot be in the future");
            }

            const used = await BuildingPermit.exists({ "payment.orNumber": orNumber, _id: { $ne: p._id } });
            if (used) throw new BadRequestError(`O.R. No. ${orNumber} is already recorded on another application`);
        },
        apply: (p, body, actor) => {
            p.payment = {
                orNumber: body.orNumber.trim(),
                amount: Number(body.amount),
                datePaid: body.datePaid ? new Date(body.datePaid) : new Date(),
                receivedBy: actor.byName,
            };
        },
        remarks: (p) => `O.R. No. ${p.payment.orNumber}`,
    },
    approve: {
        label: "Approved - building permit issued",
        from: [S.FOR_APPROVAL],
        to: S.ISSUED,
        roles: [R.BUILDING_OFFICIAL],
        apply: (p, body, actor) => {
            p.dateIssued = new Date();
            p.approvedBy = actor.byName;
        },
        // The permit number is taken only after this request has won the save,
        // so a double click or two approvers at once can't skip a BP number.
        afterSave: async (p) => {
            const permitNo = await nextNumber("BP");
            const lastEntry = p.history.length - 1;
            await BuildingPermit.updateOne(
                { _id: p._id, permitNo: { $exists: false } },
                {
                    $set: { permitNo, [`history.${lastEntry}.remarks`]: `Permit No. ${permitNo}` },
                    $inc: { __v: 1 },
                },
            );
            p.permitNo = permitNo;
            p.history[lastEntry].remarks = `Permit No. ${permitNo}`;
            p.__v += 1;
        },
    },
    release: {
        label: "Permit released",
        from: [S.ISSUED],
        to: S.RELEASED,
        roles: [R.RECEIVING],
        check: (p, body) => {
            if (!body.releasedTo?.trim()) throw new BadRequestError("name of person receiving is required");
        },
        apply: (p, body) => {
            p.releasedTo = body.releasedTo.trim();
            p.releasedAt = new Date();
        },
        remarks: (p) => `Received by ${p.releasedTo}`,
    },
    disapprove: {
        label: "Application disapproved",
        from: [S.FILED, S.UNDER_EVALUATION, S.FOR_COMPLIANCE, S.FOR_ASSESSMENT, S.FOR_APPROVAL],
        to: S.DISAPPROVED,
        roles: [R.BUILDING_OFFICIAL],
        remarksRequired: true,
    },
    cancel: {
        label: "Application cancelled",
        from: [S.FILED, S.UNDER_EVALUATION, S.FOR_COMPLIANCE, S.FOR_ASSESSMENT, S.FOR_PAYMENT, S.FOR_APPROVAL, S.ISSUED],
        to: S.CANCELLED,
        roles: [R.BUILDING_OFFICIAL],
        remarksRequired: true,
    },
};

// Lets the client show only the buttons this user may press.
const WORKFLOW = Object.fromEntries(
    Object.entries(ACTIONS).map(([key, { label, from, roles, remarksRequired }]) => [
        key,
        { label, from, roles: [R.ADMIN, ...roles], remarksRequired: !!remarksRequired },
    ]),
);

export const runAction = async (req, res) => {
    const { permit } = req;
    const action = ACTIONS[req.params.action];
    if (!action) throw new BadRequestError(`unknown action ${req.params.action}`);

    if (!WORKFLOW[req.params.action].roles.includes(req.user.role)) {
        throw new UnauthorizedError("your role cannot perform this action");
    }
    if (!action.from.includes(permit.status)) {
        throw new BadRequestError(
            `"${action.label}" is not allowed while application is ${STATUS_LABELS[permit.status].toLowerCase()}`,
        );
    }
    const remarks = req.body.remarks?.trim();
    if (action.remarksRequired && !remarks) throw new BadRequestError("remarks are required");

    const actor = await actorOf(req);
    await action.check?.(permit, req.body);
    await action.apply?.(permit, req.body, actor);
    permit.status = action.to;
    log(permit, actor, action.label, remarks || action.remarks?.(permit));
    // optimisticConcurrency: if someone else changed this application since it
    // was loaded, this throws and nothing below runs.
    await permit.save();
    await action.afterSave?.(permit);

    res.status(StatusCodes.OK).json({ permit });
};

// ---- Public tracking --------------------------------------------------------

// Application numbers are sequential, so the number alone would let anyone
// list every application. The owner's last name must match as well.
const normalizeName = (name) => String(name ?? "").trim().replace(/\s+/g, " ").toLowerCase();

export const trackPermit = async (req, res) => {
    const lastName = normalizeName(req.query.lastName);
    if (!lastName) throw new BadRequestError("owner's last name is required");

    const permit = await BuildingPermit.findOne({
        applicationNo: String(req.params.applicationNo).trim().toUpperCase(),
    });
    // Same message whether the number or the name is wrong, so neither can be probed alone.
    if (!permit || normalizeName(permit.owner?.lastName) !== lastName) {
        throw new NotFoundError("no application matches that number and last name");
    }

    res.status(StatusCodes.OK).json({
        applicationNo: permit.applicationNo,
        permitNo: permit.permitNo,
        status: permit.status,
        statusLabel: STATUS_LABELS[permit.status],
        projectTitle: permit.project.title,
        dateFiled: permit.createdAt,
        totalFees: permit.status === S.FOR_PAYMENT ? permit.totalFees : undefined,
        // Owner sees what to comply with, but not staff names
        deficiencies: permit.evaluations
            .filter((e) => e.status === EVALUATION_STATUS.NON_COMPLIANT)
            .map(({ label, remarks }) => ({ label, remarks })),
        // Stage changes only; internal steps (evaluations, checklist saves) are hidden
        history: permit.history
            .filter((h, i, all) => i === 0 || h.status !== all[i - 1].status)
            .map(({ action, at }) => ({ action, at })),
    });
};
