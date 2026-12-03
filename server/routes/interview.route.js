import express from "express";
import isAuth from "../middlewares/isAuth.js";
import { upload } from "../middlewares/multer.js";
import {
    analyzeResume,
    evaluateAnswer,
    finishInterview,
    generateQuestion,
    getActiveInterview,
    getInterviewById,
    getInterviewReport,
    getMyInterviews,
    skipQuestion,
    submitAnswer,
} from "../controllers/interview.controller.js";

const interviewRouter = express.Router();

interviewRouter.post("/resume", isAuth, upload.single("resume"), analyzeResume);
interviewRouter.post("/generate-questions", isAuth, generateQuestion);
interviewRouter.post("/create", isAuth, generateQuestion);
interviewRouter.get("/active", isAuth, getActiveInterview);
interviewRouter.get("/get-interview", isAuth, getMyInterviews);
interviewRouter.get("/report/:id", isAuth, getInterviewReport);
interviewRouter.post("/submit-answer", isAuth, submitAnswer);
interviewRouter.post("/evaluate-answer", isAuth, evaluateAnswer);
interviewRouter.post("/skip-question", isAuth, skipQuestion);
interviewRouter.post("/finish", isAuth, finishInterview);
interviewRouter.get("/:id", isAuth, getInterviewById);

export default interviewRouter;
