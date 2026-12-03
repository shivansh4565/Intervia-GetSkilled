import dotenv from "dotenv";
dotenv.config();
import express from "express";
import connectDb from "./config/connectDb.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import authRouter from "./routes/auth.route.js";
import userRouter from "./routes/user.route.js";
import interviewRouter from "./routes/interview.route.js";
import feedbackRoute from "./routes/feedback.route.js";
import paymentRouter from "./routes/payment.route.js";

const app = express();
const PORT = process.env.PORT || 3000;
connectDb();

const allowedOrigins = (
    process.env.CORS_ORIGINS ||
    "http://localhost:5173,http://localhost:3000,https://intervia-client.onrender.com"
)
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());
app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin || allowedOrigins.includes(origin)) {
                return callback(null, true);
            }
            return callback(new Error(`CORS policy blocked origin: ${origin}`));
        },
        credentials: true,
    })
);

app.get("/health", (req, res) => {
    res.status(200).json({
        status: "ok",
        service: "intervia-api",
        timestamp: new Date().toISOString(),
    });
});

app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);
app.use("/api/interview", interviewRouter);
app.use("/api/payment", paymentRouter);
app.use("/api/feedback", feedbackRoute);

app.use((err, req, res, next) => {
    console.error("Unhandled server error:", err.message);
    res.status(err.status || 500).json({
        message: err.message || "Internal server error",
    });
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
