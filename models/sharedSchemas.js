// Sub-documents shared by BuildingPermit and Certificate.
import mongoose from "mongoose";

const { ObjectId } = mongoose.Types;

export const feeSchema = new mongoose.Schema(
    {
        description: { type: String, required: true },
        amount: { type: Number, required: true, min: 0 },
    },
    { _id: false },
);

export const paymentSchema = new mongoose.Schema(
    {
        orNumber: String,
        amount: Number,
        datePaid: Date,
        receivedBy: String,
    },
    { _id: false },
);

export const historySchema = new mongoose.Schema(
    {
        action: String,
        status: String,
        remarks: String,
        byName: String,
        by: { type: ObjectId, ref: "User" },
        at: { type: Date, default: Date.now },
    },
    { _id: false },
);
