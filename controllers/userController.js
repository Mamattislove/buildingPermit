import { StatusCodes } from "http-status-codes";
import User from "../models/User.js";
import { NotFoundError } from "../errors/customErrors.js";

export const getCurrentUser = async (req, res) => {
    const user = await User.findById(req.user.userId);
    if (!user) throw new NotFoundError("user not found");
    res.status(StatusCodes.OK).json({ user });
};

export const getAllUsers = async (req, res) => {
    const users = await User.find().sort({ username: 1 });
    res.status(StatusCodes.OK).json({ users });
};

// Admin: change a staff member's name, position or role.
export const updateUser = async (req, res) => {
    const { fullName, position, role } = req.body;
    const user = await User.findByIdAndUpdate(
        req.params.userId,
        { fullName, position, role },
        { new: true, runValidators: true },
    );
    if (!user) throw new NotFoundError("user not found");
    res.status(StatusCodes.OK).json({ user });
};
