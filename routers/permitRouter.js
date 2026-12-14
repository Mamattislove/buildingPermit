import { Router } from "express";
import {
    getOptions,
    getStats,
    getAllPermits,
    getPermit,
    createPermit,
    updatePermit,
    deletePermit,
    updateRequirements,
    updateEvaluation,
    updateFees,
    runAction,
} from "../controllers/permitController.js";
import {
    validatePermitInput,
    validateRequirementsInput,
    validateEvaluationInput,
    validateFeesInput,
    validateDisciplineParam,
    loadPermit,
    requireStatus,
    EDITABLE_STATUSES,
} from "../middlewares/modelMiddlewares/permitValidations.js";
import { validateIdParam } from "../middlewares/validationMiddleware.js";
import { authorizePermission } from "../middlewares/authMiddleware.js";
import { PERMIT_STATUS, USER_ROLES } from "../utils/constants.js";

const R = USER_ROLES;
const router = Router();

router.get("/options", getOptions);
router.get("/stats", getStats);

router
    .route("/")
    .get(getAllPermits)
    .post(authorizePermission(R.ADMIN, R.RECEIVING), validatePermitInput, createPermit);

router.use("/:permitId", validateIdParam("permitId"), loadPermit);

router
    .route("/:permitId")
    .get(getPermit)
    .patch(
        authorizePermission(R.ADMIN, R.RECEIVING),
        requireStatus(...EDITABLE_STATUSES),
        validatePermitInput,
        updatePermit,
    )
    .delete(authorizePermission(R.ADMIN), deletePermit);

router.put(
    "/:permitId/requirements",
    authorizePermission(R.ADMIN, R.RECEIVING),
    requireStatus(...EDITABLE_STATUSES),
    validateRequirementsInput,
    updateRequirements,
);

router.patch(
    "/:permitId/evaluations/:discipline",
    authorizePermission(R.ADMIN, R.EVALUATOR, R.BUILDING_OFFICIAL),
    requireStatus(PERMIT_STATUS.UNDER_EVALUATION),
    validateDisciplineParam,
    validateEvaluationInput,
    updateEvaluation,
);

router.put(
    "/:permitId/fees",
    authorizePermission(R.ADMIN, R.ASSESSOR),
    requireStatus(PERMIT_STATUS.FOR_ASSESSMENT),
    validateFeesInput,
    updateFees,
);

// Workflow transitions; role and status checks live in the controller.
router.post("/:permitId/actions/:action", runAction);

export default router;
