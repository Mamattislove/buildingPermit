// Workflow engine shared by building permits and certificates.
//
// An action moves a record from one of `from` to `to`:
//   roles           who may run it (admin always may)
//   remarksRequired the user must give a reason
//   check(doc, body)            throw if the record isn't ready (may be async)
//   apply(doc, body, actor)     write extra fields before the save
//   afterSave(doc)              runs only once this request's save has won
//   remarks(doc)                history remark when the user gave none
import { StatusCodes } from "http-status-codes";
import mongoose from "mongoose";
import User from "../models/User.js";
import { nextNumber } from "../models/Counter.js";
import { BadRequestError, UnauthorizedError } from "../errors/customErrors.js";
import { USER_ROLES } from "./constants.js";

export const actorOf = async (req) => {
    const user = await User.findById(req.user.userId);
    return { by: req.user.userId, byName: user?.fullName || user?.username };
};

export const log = (doc, actor, action, remarks) => {
    doc.history.push({ ...actor, action, status: doc.status, remarks });
};

// What the client needs to show only the buttons a user may press.
export const describeWorkflow = (actions) =>
    Object.fromEntries(
        Object.entries(actions).map(([key, { label, from, roles, remarksRequired }]) => [
            key,
            { label, from, roles: [USER_ROLES.ADMIN, ...roles], remarksRequired: !!remarksRequired },
        ]),
    );

// Express handler for POST /:id/actions/:action. `docKey` is where the loader
// put the record on req (req.permit, req.certificate) and the response key.
export const createActionRunner = ({ actions, statusLabels, docKey }) => {
    const workflow = describeWorkflow(actions);
    return async (req, res) => {
        const doc = req[docKey];
        const action = actions[req.params.action];
        if (!action) throw new BadRequestError(`unknown action ${req.params.action}`);

        if (!workflow[req.params.action].roles.includes(req.user.role)) {
            throw new UnauthorizedError("your role cannot perform this action");
        }
        if (!action.from.includes(doc.status)) {
            throw new BadRequestError(
                `"${action.label}" is not allowed while this is ${statusLabels[doc.status].toLowerCase()}`,
            );
        }
        const remarks = typeof req.body.remarks === "string" ? req.body.remarks.trim() : "";
        if (action.remarksRequired && !remarks) throw new BadRequestError("remarks are required");

        const actor = await actorOf(req);
        await action.check?.(doc, req.body);
        await action.apply?.(doc, req.body, actor);
        doc.status = action.to;
        log(doc, actor, action.label, remarks || action.remarks?.(doc));
        // optimisticConcurrency: if someone else changed this record since it
        // was loaded, this throws (409) and nothing below runs.
        await doc.save();
        await action.afterSave?.(doc);

        res.status(StatusCodes.OK).json({ [docKey]: doc });
    };
};

// ---- Payment ----------------------------------------------------------------

// O.R. numbers are unique across permits and certificates.
const orNumberInUse = async (orNumber, exceptId) => {
    for (const name of ["BuildingPermit", "Certificate"]) {
        const Model = mongoose.models[name];
        if (Model && (await Model.exists({ "payment.orNumber": orNumber, _id: { $ne: exceptId } }))) {
            return true;
        }
    }
    return false;
};

export const checkPayment = async (doc, body) => {
    const orNumber = typeof body.orNumber === "string" ? body.orNumber.trim() : "";
    if (!orNumber) throw new BadRequestError("O.R. number is required");

    const amount = Number(body.amount);
    if (body.amount === undefined || body.amount === "" || !Number.isFinite(amount))
        throw new BadRequestError("amount paid must be a number");
    if (amount < doc.totalFees)
        throw new BadRequestError(`amount paid is less than total fees (${doc.totalFees.toFixed(2)})`);

    if (body.datePaid) {
        const datePaid = new Date(body.datePaid);
        if (Number.isNaN(datePaid.getTime())) throw new BadRequestError("date paid is not a valid date");
        // A plain yyyy-mm-dd is read as UTC midnight; allow a day so
        // "today" is never rejected because of the time zone.
        if (datePaid.getTime() > Date.now() + 24 * 60 * 60 * 1000)
            throw new BadRequestError("date paid cannot be in the future");
    }

    if (await orNumberInUse(orNumber, doc._id))
        throw new BadRequestError(`O.R. No. ${orNumber} is already recorded on another application`);
};

export const applyPayment = (doc, body, actor) => {
    doc.payment = {
        orNumber: body.orNumber.trim(),
        amount: Number(body.amount),
        datePaid: body.datePaid ? new Date(body.datePaid) : new Date(),
        receivedBy: actor.byName,
    };
};

// ---- Numbering on approval ---------------------------------------------------

// Takes the next number only after the approving save has won, so a double
// click or two approvers at once can't skip a number. Writes it straight to
// the database (no version check) so it can't be lost after the approval.
export const assignNumberAfterSave = async (doc, { field, prefix, remark }) => {
    const number = await nextNumber(prefix);
    const lastEntry = doc.history.length - 1;
    await doc.constructor.updateOne(
        { _id: doc._id, [field]: { $exists: false } },
        {
            $set: { [field]: number, [`history.${lastEntry}.remarks`]: remark(number) },
            $inc: { __v: 1 },
        },
    );
    doc[field] = number;
    doc.history[lastEntry].remarks = remark(number);
    doc.__v += 1;
    return number;
};
