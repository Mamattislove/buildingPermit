import { Router } from "express";
import {
    getCurrentUser,
    getAllUsers,
    updateUser,
} from "../controllers/userController.js";
import {
    validateIdParam,
    validateUserUpdateInput,
} from "../middlewares/validationMiddleware.js";
import { authorizePermission } from "../middlewares/authMiddleware.js";
import { USER_ROLES } from "../utils/constants.js";

const router = Router();

router.route("/current-user").get(getCurrentUser);
router.route("/").get(authorizePermission(USER_ROLES.ADMIN), getAllUsers);
router
    .route("/:userId")
    .patch(
        authorizePermission(USER_ROLES.ADMIN),
        validateIdParam("userId"),
        validateUserUpdateInput,
        updateUser,
    );

export default router;
