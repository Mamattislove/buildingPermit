import { body } from "express-validator";
import { withValidationErrors } from "../validationMiddleware.js";
import { NotFoundError } from "../../errors/customErrors.js";
import Certificate from "../../models/Certificate.js";
import { CERT_STATUS, CERTIFICATE_TYPES, OCCUPANCY_GROUPS } from "../../utils/constants.js";

const optionalNumber = (field, label = field) =>
    body(field)
        .optional({ values: "falsy" })
        .isFloat({ min: 0 })
        .withMessage(`${label} must be a positive number`)
        .toFloat();

// Same rules for create and edit; the whole form is resubmitted.
export const validateCertificateInput = withValidationErrors([
    body("type").isIn(Object.keys(CERTIFICATE_TYPES)).withMessage("invalid certificate type"),
    body("buildingPermitNo").optional().trim(),
    body("owner.lastName").trim().notEmpty().withMessage("owner last name is required"),
    body("owner.firstName").trim().notEmpty().withMessage("owner first name is required"),
    body("owner.email").optional({ values: "falsy" }).isEmail().withMessage("invalid owner email"),
    body("location.barangay").trim().notEmpty().withMessage("barangay is required"),
    body("building.name").trim().notEmpty().withMessage("building / project name is required"),
    body("building.occupancyGroup")
        .optional({ values: "falsy" })
        .isIn(Object.keys(OCCUPANCY_GROUPS))
        .withMessage("invalid occupancy group"),
    optionalNumber("building.numberOfStoreys", "number of storeys"),
    optionalNumber("building.totalFloorArea", "floor area"),
    optionalNumber("electrical.connectedLoad", "connected load"),
    body("inspectionYear")
        .if(body("type").equals("annual"))
        .isInt({ min: 2000, max: 2100 })
        .withMessage("inspection year is required for annual inspection")
        .toInt(),
]);

// Loads the certificate once so the handlers after it can read req.certificate.
export const loadCertificate = async (req, res, next) => {
    const certificate = await Certificate.findById(req.params.certificateId);
    if (!certificate) throw new NotFoundError(`No certificate with id ${req.params.certificateId}`);
    req.certificate = certificate;
    next();
};

// Request details can be corrected until the inspection has passed.
export const CERT_EDITABLE_STATUSES = [CERT_STATUS.FOR_INSPECTION, CERT_STATUS.FOR_CORRECTION];
