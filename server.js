import { dirname } from "path";
import { fileURLToPath } from "url";
import path from "path";
import express from "express";
import * as dotenv from "dotenv";

const __dirname = dirname(fileURLToPath(import.meta.url));
import mongoose from "mongoose";
import "express-async-errors";
import cookieParser from "cookie-parser";
import morgan from "morgan";

import errorHandlerMiddleware from "./middlewares/errorHandlerMiddleware.js";
import { authenticateUser } from "./middlewares/authMiddleware.js";

import authRouter from "./routers/authRouter.js";
import userRouter from "./routers/userRouter.js";
import permitRouter from "./routers/permitRouter.js";
import trackRouter from "./routers/trackRouter.js";
import certificateRouter from "./routers/certificateRouter.js";

dotenv.config();
const app = express();

if (process.env.NODE_ENV === "development") {
    app.use(morgan("dev"));
}

app.use(express.json());
app.use(cookieParser());

app.get("/api/v1/test", (req, res) => {
    res.json({ msg: "test routes" });
});

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/users", authenticateUser, userRouter);
app.use("/api/v1/permits", authenticateUser, permitRouter);
// CFEI and Certificate of Annual Inspection
app.use("/api/v1/certificates", authenticateUser, certificateRouter);
// Public status tracking for applicants
app.use("/api/v1/track", trackRouter);

// Unknown API paths get a JSON 404 instead of falling through to the SPA.
app.use("/api/*", (req, res) => {
    res.status(404).json({ msg: "route not found" });
});

// Serve React build in production
app.use(express.static(path.resolve(__dirname, "client/dist")));

// SPA fallback - must come after all /api routes
app.get("*", (req, res) => {
    res.sendFile(path.resolve(__dirname, "client/dist", "index.html"));
});

app.use(errorHandlerMiddleware);

const PORT = process.env.PORT || 5100;
try {
    await mongoose.connect(process.env.MONGO_URL);
    app.listen(PORT, () => {
        console.log(`Listening on PORT: ${PORT}`);
    });
} catch (error) {
    console.log(error);
    process.exit(1);
}
