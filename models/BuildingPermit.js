import mongoose from "mongoose";
import {
    APPLICATION_TYPES,
    DISCIPLINES,
    EVALUATION_STATUS,
    OCCUPANCY_GROUPS,
    PERMIT_STATUS,
    REQUIREMENT_STATUS,
    REQUIREMENTS,
    SCOPES_OF_WORK,
} from "../utils/constants.js";

const { ObjectId } = mongoose.Types;

const requirementSchema = new mongoose.Schema(
    {
        code: String,
        label: String,
        status: {
            type: String,
            enum: Object.values(REQUIREMENT_STATUS),
            default: REQUIREMENT_STATUS.PENDING,
        },
        remarks: String,
    },
    { _id: false },
);

const evaluationSchema = new mongoose.Schema(
    {
        discipline: String,
        label: String,
        status: {
            type: String,
            enum: Object.values(EVALUATION_STATUS),
            default: EVALUATION_STATUS.PENDING,
        },
        remarks: String,
        evaluatedBy: String,
        evaluatedAt: Date,
    },
    { _id: false },
);

const professionalSchema = new mongoose.Schema(
    {
        code: String,
        name: String,
        prcNo: String,
        ptrNo: String,
    },
    { _id: false },
);

const feeSchema = new mongoose.Schema(
    {
        description: { type: String, required: true },
        amount: { type: Number, required: true, min: 0 },
    },
    { _id: false },
);

const historySchema = new mongoose.Schema(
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

const buildingPermitSchema = new mongoose.Schema(
    {
        applicationNo: { type: String, required: true, unique: true },
        permitNo: { type: String, unique: true, sparse: true },
        status: {
            type: String,
            enum: Object.values(PERMIT_STATUS),
            default: PERMIT_STATUS.FILED,
        },

        applicationType: { type: String, enum: APPLICATION_TYPES, default: "New" },
        scopeOfWork: { type: String, enum: SCOPES_OF_WORK, required: true },
        scopeOthers: String,

        owner: {
            lastName: { type: String, required: true, trim: true },
            firstName: { type: String, required: true, trim: true },
            middleInitial: String,
            tin: String,
            formOfOwnership: String,
            address: String,
            contactNo: String,
            email: String,
        },

        location: {
            lotNo: String,
            blkNo: String,
            tctNo: String,
            taxDecNo: String,
            street: String,
            barangay: { type: String, required: true, trim: true },
            city: String,
            province: String,
        },

        project: {
            title: { type: String, required: true, trim: true },
            occupancyGroup: {
                type: String,
                enum: Object.keys(OCCUPANCY_GROUPS),
                required: true,
            },
            occupancyClassified: String, // e.g. "Single detached dwelling"
            numberOfUnits: Number,
            numberOfStoreys: Number,
            lotArea: Number, // sq.m
            totalFloorArea: Number, // sq.m
            estimatedCost: Number, // PHP
            proposedStart: Date,
            expectedCompletion: Date,
        },

        representative: {
            name: String,
            contactNo: String,
        },

        professionals: [professionalSchema],
        requirements: [requirementSchema],
        evaluations: [evaluationSchema],

        fees: [feeSchema],
        totalFees: { type: Number, default: 0 },
        assessedBy: String,
        assessedAt: Date,

        payment: {
            orNumber: String,
            amount: Number,
            datePaid: Date,
            receivedBy: String,
        },

        dateIssued: Date,
        approvedBy: String,
        releasedTo: String,
        releasedAt: Date,

        history: [historySchema],
        createdBy: { type: ObjectId, ref: "User" },
    },
    {
        timestamps: true,
        // Every save checks __v, so if two staff save the same application at
        // once the second gets a VersionError (409) instead of overwriting.
        optimisticConcurrency: true,
    },
);

buildingPermitSchema.pre("save", function () {
    if (this.isNew) {
        if (!this.requirements.length) {
            this.requirements = REQUIREMENTS.map(({ code, label }) => ({ code, label }));
        }
        if (!this.evaluations.length) {
            this.evaluations = DISCIPLINES.map(({ code, label }) => ({
                discipline: code,
                label,
            }));
        }
    }
    this.totalFees = this.fees.reduce((sum, fee) => sum + fee.amount, 0);
});

buildingPermitSchema.virtual("ownerName").get(function () {
    const { lastName, firstName, middleInitial } = this.owner || {};
    return [lastName && `${lastName},`, firstName, middleInitial && `${middleInitial}.`]
        .filter(Boolean)
        .join(" ");
});

buildingPermitSchema.set("toJSON", { virtuals: true });

export default mongoose.model("BuildingPermit", buildingPermitSchema);
