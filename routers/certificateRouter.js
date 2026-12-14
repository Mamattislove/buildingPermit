import { Router } from "express";
import {
    getAllCertificates,
    getCertificateStats,
    getCertificate,
    createCertificate,
    updateCertificate,
    deleteCertificate,
    updateCertificateFees,
    calculateCertificateFees,
    runCertificateAction,
} from "../controllers/certificateController.js";
import {
    validateCertificateInput,
    loadCertificate,
    CERT_EDITABLE_STATUSES,
} from "../middlewares/modelMiddlewares/certificateValidations.js";
import { validateFeesInput } from "../middlewares/modelMiddlewares/permitValidations.js";
import { validateIdParam } from "../middlewares/validationMiddleware.js";
import { authorizePermission } from "../middlewares/authMiddleware.js";
import { BadRequestError } from "../errors/customErrors.js";
import { CERT_STATUS, CERT_STATUS_LABELS, USER_ROLES } from "../utils/constants.js";

const R = USER_ROLES;
const router = Router();

const requireStatus =
    (...statuses) =>
    (req, res, next) => {
        if (!statuses.includes(req.certificate.status)) {
            throw new BadRequestError(
                `not allowed while request is ${CERT_STATUS_LABELS[req.certificate.status].toLowerCase()}`,
            );
        }
        next();
    };

router.get("/stats", getCertificateStats);

router
    .route("/")
    .get(getAllCertificates)
    .post(authorizePermission(R.ADMIN, R.RECEIVING), validateCertificateInput, createCertificate);

router.use("/:certificateId", validateIdParam("certificateId"), loadCertificate);

router
    .route("/:certificateId")
    .get(getCertificate)
    .patch(
        authorizePermission(R.ADMIN, R.RECEIVING),
        requireStatus(...CERT_EDITABLE_STATUSES),
        validateCertificateInput,
        updateCertificate,
    )
    .delete(authorizePermission(R.ADMIN), deleteCertificate);

router.put(
    "/:certificateId/fees",
    authorizePermission(R.ADMIN, R.ASSESSOR),
    requireStatus(CERT_STATUS.FOR_ASSESSMENT),
    validateFeesInput,
    updateCertificateFees,
);

router.post(
    "/:certificateId/fees/calculate",
    authorizePermission(R.ADMIN, R.ASSESSOR),
    requireStatus(CERT_STATUS.FOR_ASSESSMENT),
    calculateCertificateFees,
);

// Workflow transitions; role and status checks live in the controller.
router.post("/:certificateId/actions/:action", runCertificateAction);

export default router;
