import { Router } from "express";
import rateLimit from "express-rate-limit";
import { trackPermit } from "../controllers/permitController.js";

const router = Router();

// Public endpoint - limit guessing of application numbers.
const trackLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 60,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { msg: "too many requests, try again later" },
});

router.get("/:applicationNo", trackLimiter, trackPermit);

export default router;
