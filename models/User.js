import mongoose from "mongoose";
import { USER_ROLES } from "../utils/constants.js";

const userSchema = new mongoose.Schema(
    {
        username: { type: String, required: true, unique: true, trim: true },
        fullName: { type: String, trim: true }, // printed on permits
        position: { type: String, trim: true }, // e.g. "Municipal Building Official"
        email: { type: String, required: true, unique: true },
        password: { type: String, required: true }, // bcrypt hash
        role: {
            type: String,
            enum: Object.values(USER_ROLES),
            default: USER_ROLES.RECEIVING,
        },
    },
    { timestamps: true },
);

userSchema.methods.toJSON = function () {
    const obj = this.toObject();
    delete obj.password;
    return obj;
};

export default mongoose.model("User", userSchema);
