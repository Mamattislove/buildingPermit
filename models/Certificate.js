// CFEI and Certificate of Annual Inspection requests. Both follow the same
// steps: inspection -> assessment -> payment -> approval -> release.
import mongoose from "mongoose";
import { feeSchema, historySchema, paymentSchema } from "./sharedSchemas.js";
import {
    CERT_STATUS,
    CERTIFICATE_TYPES,
    INSPECTION_RESULT,
    OCCUPANCY_GROUPS,
} from "../utils/constants.js";

const { ObjectId } = mongoose.Types;

// One entry per site visit, so re-inspections keep the earlier findings.
const inspectionSchema = new mongoose.Schema(
    {
        result: { type: String, enum: Object.values(INSPECTION_RESULT), required: true },
        findings: String,
        dateInspected: Date,
        inspectedBy: String,
        by: { type: ObjectId, ref: "User" },
    },
    { _id: false, timestamps: { createdAt: "recordedAt", updatedAt: false } },
);

const certificateSchema = new mongoose.Schema(
    {
        type: { type: String, enum: Object.keys(CERTIFICATE_TYPES), required: true },
        requestNo: { type: String, required: true, unique: true },
        certificateNo: { type: String, unique: true, sparse: true },
        status: {
            type: String,
            enum: Object.values(CERT_STATUS),
            default: CERT_STATUS.FOR_INSPECTION,
        },

        // Optional link to a building permit issued in this system.
        buildingPermit: { type: ObjectId, ref: "BuildingPermit" },
        buildingPermitNo: String, // as printed; may be an old permit not in the system

        owner: {
            lastName: { type: String, required: true, trim: true },
            firstName: { type: String, required: true, trim: true },
            middleInitial: String,
            address: String,
            contactNo: String,
            email: String,
        },

        location: {
            lotNo: String,
            blkNo: String,
            street: String,
            barangay: { type: String, required: true, trim: true },
            city: String,
            province: String,
        },

        building: {
            name: { type: String, required: true, trim: true }, // building / project name
            occupancyGroup: { type: String, enum: [...Object.keys(OCCUPANCY_GROUPS), ""] },
            use: String, // e.g. "Single detached dwelling"
            numberOfStoreys: Number,
            totalFloorArea: Number, // sq.m
        },

        // CFEI only
        electrical: {
            electricalPermitNo: String,
            connectedLoad: Number, // kVA
            engineerName: String, // PEE / REE in charge
            engineerPrcNo: String,
        },

        // Annual inspection only
        inspectionYear: Number,

        inspections: [inspectionSchema],

        fees: [feeSchema],
        totalFees: { type: Number, default: 0 },
        assessedBy: String,
        assessedAt: Date,
        payment: paymentSchema,

        dateIssued: Date,
        validUntil: Date, // annual inspection: one year from issue
        approvedBy: String,
        releasedTo: String,
        releasedAt: Date,

        history: [historySchema],
        createdBy: { type: ObjectId, ref: "User" },
    },
    {
        timestamps: true,
        // Same protection as BuildingPermit: a stale save fails with 409.
        optimisticConcurrency: true,
    },
);

certificateSchema.pre("save", function () {
    this.totalFees = this.fees.reduce((sum, fee) => sum + fee.amount, 0);
});

certificateSchema.virtual("ownerName").get(function () {
    const { lastName, firstName, middleInitial } = this.owner || {};
    return [lastName && `${lastName},`, firstName, middleInitial && `${middleInitial}.`]
        .filter(Boolean)
        .join(" ");
});

certificateSchema.virtual("lastInspection").get(function () {
    return this.inspections?.at(-1) || null;
});

certificateSchema.set("toJSON", { virtuals: true });

export default mongoose.model("Certificate", certificateSchema);
