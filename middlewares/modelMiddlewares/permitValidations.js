import { body } from "express-validator";
import { withValidationErrors } from "../validationMiddleware.js";
import { BadRequestError, NotFoundError } from "../../errors/customErrors.js";
import BuildingPermit from "../../models/BuildingPermit.js";
import {
    APPLICATION_TYPES,
    DISCIPLINES,
    EVALUATION_STATUS,
    OCCUPANCY_GROUPS,
    PERMIT_STATUS,
    REQUIREMENT_STATUS,
    SCOPES_OF_WORK,
} from "../../utils/constants.js";

const optionalNumber = (field) =>
    body(field)
        .optional({ values: "falsy" })
        .isFloat({ min: 0 })
        .withMessage(`${field} must be a positive number`)
        .toFloat();

const optionalDate = (field) =>
    body(field)
        .optional({ values: "falsy" })
        .isISO8601()
        .withMessage(`${field} must be a valid date`)
        .toDate();

// Same rules for create and edit; the whole application form is resubmitted.
export const validatePermitInput = withValidationErrors([
    body("applicationType")
        .optional()
        .isIn(APPLICATION_TYPES)
        .withMessage("invalid application type"),
    body("scopeOfWork").isIn(SCOPES_OF_WORK).withMessage("invalid scope of work"),
    body("owner.lastName").trim().notEmpty().withMessage("owner last name is required"),
    body("owner.firstName").trim().notEmpty().withMessage("owner first name is required"),
    body("owner.email")
        .optional({ values: "falsy" })
        .isEmail()
        .withMessage("invalid owner email"),
    body("location.barangay").trim().notEmpty().withMessage("barangay is required"),
    body("project.title").trim().notEmpty().withMessage("project title is required"),
    body("project.occupancyGroup")
        .isIn(Object.keys(OCCUPANCY_GROUPS))
        .withMessage("invalid occupancy group"),
    optionalNumber("project.numberOfUnits"),
    optionalNumber("project.numberOfStoreys"),
    optionalNumber("project.lotArea"),
    optionalNumber("project.totalFloorArea"),
    optionalNumber("project.estimatedCost"),
    optionalDate("project.proposedStart"),
    optionalDate("project.expectedCompletion"),
    body("professionals").optional().isArray(),
]);

export const validateRequirementsInput = withValidationErrors([
    body("requirements").isArray({ min: 1 }).withMessage("requirements are required"),
    body("requirements.*.code").notEmpty(),
    body("requirements.*.status")
        .isIn(Object.values(REQUIREMENT_STATUS))
        .withMessage("invalid requirement status"),
]);

export const validateEvaluationInput = withValidationErrors([
    body("status")
        .isIn(Object.values(EVALUATION_STATUS))
        .withMessage("invalid evaluation status"),
    body("remarks")
        .if(body("status").equals(EVALUATION_STATUS.NON_COMPLIANT))
        .trim()
        .notEmpty()
        .withMessage("remarks are required for non-compliant findings"),
]);

export const validateFeesInput = withValidationErrors([
    body("fees").isArray({ min: 1 }).withMessage("add at least one fee"),
    body("fees.*.description").trim().notEmpty().withMessage("fee description is required"),
    body("fees.*.amount")
        .isFloat({ min: 0 })
        .withMessage("fee amount must be a positive number")
        .toFloat(),
]);

export const validateDisciplineParam = (req, res, next) => {
    if (!DISCIPLINES.some(({ code }) => code === req.params.discipline)) {
        throw new BadRequestError(`unknown discipline ${req.params.discipline}`);
    }
    next();
};

// Loads the permit once so the handlers after it can read req.permit.
export const loadPermit = async (req, res, next) => {
    const permit = await BuildingPermit.findById(req.params.permitId);
    if (!permit) throw new NotFoundError(`No permit with id ${req.params.permitId}`);
    req.permit = permit;
    next();
};

// Guards edits to parts of the record that are only open at certain stages.
export const requireStatus =
    (...statuses) =>
    (req, res, next) => {
        if (!statuses.includes(req.permit.status)) {
            throw new BadRequestError(
                `not allowed while application is ${req.permit.status.replace(/_/g, " ")}`,
            );
        }
        next();
    };

export const EDITABLE_STATUSES = [
    PERMIT_STATUS.FILED,
    PERMIT_STATUS.UNDER_EVALUATION,
    PERMIT_STATUS.FOR_COMPLIANCE,
];
