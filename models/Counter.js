import mongoose from "mongoose";

// Yearly running numbers, e.g. { _id: "APP-2026", seq: 14 }
const counterSchema = new mongoose.Schema({
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 },
});

const Counter = mongoose.model("Counter", counterSchema);

// nextNumber("APP") -> "APP-2026-00015"
export const nextNumber = async (prefix) => {
    const year = new Date().getFullYear();
    const { seq } = await Counter.findOneAndUpdate(
        { _id: `${prefix}-${year}` },
        { $inc: { seq: 1 } },
        { new: true, upsert: true },
    );
    return `${prefix}-${year}-${String(seq).padStart(5, "0")}`;
};

export default Counter;
