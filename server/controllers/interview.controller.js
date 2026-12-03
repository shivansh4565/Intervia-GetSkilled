import fs from "fs";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import { askAiJson } from "../utils/askAi.js";
import User from "../models/user.model.js";
import Interview from "../models/interview.model.js";
import { generateInterviewQuestions } from "../services/questionProvider/index.js";

const clampScore = (val) => {
    const num = Number(val);
    if (Number.isNaN(num)) return 0;
    return Math.max(0, Math.min(10, Number(num.toFixed(1))));
};

const computeWeightedOverallScore = (scores) => {
    const weighted =
        scores.technicalAccuracy * 0.3 +
        scores.depth * 0.25 +
        scores.relevance * 0.2 +
        scores.clarity * 0.15 +
        scores.communication * 0.1;
    // Scale 0-10 to 0-100
    return Math.round(weighted * 10);
};

const validateEvaluationPayload = (parsed) => {
    if (!parsed || typeof parsed !== "object" || !parsed.scores) {
        throw new Error("Invalid evaluation structure from AI");
    }

    const scores = {
        technicalAccuracy: clampScore(parsed.scores.technicalAccuracy),
        depth: clampScore(parsed.scores.depth),
        relevance: clampScore(parsed.scores.relevance),
        clarity: clampScore(parsed.scores.clarity),
        communication: clampScore(parsed.scores.communication),
    };

    const overallScore = computeWeightedOverallScore(scores);

    return {
        scores,
        overallScore,
        strengths: Array.isArray(parsed.strengths) ? parsed.strengths.map(String) : [],
        weaknesses: Array.isArray(parsed.weaknesses) ? parsed.weaknesses.map(String) : [],
        missingConcepts: Array.isArray(parsed.missingConcepts) ? parsed.missingConcepts.map(String) : [],
        feedback: typeof parsed.feedback === "string" ? parsed.feedback : "",
        suggestedAnswer: typeof parsed.suggestedAnswer === "string" ? parsed.suggestedAnswer : "",
        reliability: ["reliable", "partial", "unreliable"].includes(parsed.reliability)
            ? parsed.reliability
            : "reliable",
    };
};

const evaluateWithGemini = async ({ question, answer, role, difficulty, skills }) => {
    const messages = [
        {
            role: "system",
            content: `You are a senior technical interviewer evaluating a candidate's spoken/written answer.
Evaluate the actual technical meaning, accuracy, depth, and clarity—not just answer length or keywords.
Accept alternative technically valid explanations.
If the answer is too vague, off-topic, or cannot be reliably evaluated, set reliability to "partial" or "unreliable" and explain why.

Scoring rubric (each 0 to 10):
- technicalAccuracy (30% weight)
- depth (25% weight)
- relevance (20% weight)
- clarity (15% weight)
- communication (10% weight)

Return STRICT JSON ONLY matching this exact schema:
{
  "scores": {
    "technicalAccuracy": 0,
    "depth": 0,
    "relevance": 0,
    "clarity": 0,
    "communication": 0
  },
  "overallScore": 0,
  "strengths": ["string"],
  "weaknesses": ["string"],
  "missingConcepts": ["string"],
  "feedback": "string",
  "suggestedAnswer": "string",
  "reliability": "reliable"
}`,
        },
        {
            role: "user",
            content: `Role: ${role || "Software Engineer"}
Difficulty: ${difficulty || "Medium"}
Skills context: ${Array.isArray(skills) && skills.length ? skills.join(", ") : "General"}
Question: ${question}
Candidate Answer: ${answer}`,
        },
    ];

    return await askAiJson(messages, validateEvaluationPayload);
};

const buildReportPayload = (interview) => {
    const questions = interview.questions || [];
    const answeredQuestions = questions.filter((q) => !q.skipped && q.answerStatus === "answered");
    const evaluatedQuestions = answeredQuestions.filter((q) => q.evaluation?.status === "evaluated");
    const skippedQuestions = questions.filter((q) => q.skipped || q.answerStatus === "skipped");
    const failedEvaluations = answeredQuestions.filter((q) => q.evaluation?.status === "failed");

    const avg = (getter) => {
        if (evaluatedQuestions.length === 0) return 0;
        const sum = evaluatedQuestions.reduce((acc, q) => acc + (getter(q) || 0), 0);
        return Number((sum / evaluatedQuestions.length).toFixed(1));
    };

    const technicalAccuracy = avg((q) => q.evaluation?.technicalAccuracy);
    const depth = avg((q) => q.evaluation?.depth);
    const relevance = avg((q) => q.evaluation?.relevance);
    const clarity = avg((q) => q.evaluation?.clarity);
    const communication = avg((q) => q.evaluation?.communication);

    const overallScoreOutOf100 =
        evaluatedQuestions.length > 0
            ? Math.round(
                  evaluatedQuestions.reduce((acc, q) => acc + (q.evaluation?.overallScore || 0), 0) /
                      evaluatedQuestions.length
              )
            : 0;

    // Aggregate strengths, weaknesses, missingConcepts
    const strengthsSet = new Set();
    const weaknessesSet = new Set();
    const missingSet = new Set();

    evaluatedQuestions.forEach((q) => {
        (q.evaluation?.strengths || []).forEach((s) => strengthsSet.add(s));
        (q.evaluation?.weaknesses || []).forEach((w) => weaknessesSet.add(w));
        (q.evaluation?.missingConcepts || []).forEach((m) => missingSet.add(m));
    });

    const recommendations = [];
    if (technicalAccuracy < 6) recommendations.push("Review core technical fundamentals and edge cases for your target role.");
    if (depth < 6) recommendations.push("Include concrete architecture details, trade-offs, and real-world examples in your answers.");
    if (clarity < 6 || communication < 6) recommendations.push("Structure responses using a clear framework (e.g., Context -> Approach -> Trade-offs).");
    if (skippedQuestions.length > 0) recommendations.push(`Revisit the ${skippedQuestions.length} skipped question(s) and practice answering them aloud.`);
    if (recommendations.length === 0 && evaluatedQuestions.length > 0) {
        recommendations.push("Strong performance! Practice timed hard-level system design and behavioral scenarios to stay sharp.");
    }

    return {
        interviewId: interview._id,
        role: interview.role,
        experience: interview.experience,
        skills: interview.skills || [],
        difficulty: interview.difficulty || "Medium",
        interviewType: interview.interviewType || interview.mode || "Technical",
        company: interview.company || "",
        sessionStatus: interview.sessionStatus,
        startedAt: interview.startedAt,
        completedAt: interview.completedAt,
        duration: interview.duration || 0,
        finalScore: overallScoreOutOf100,
        metrics: {
            technicalAccuracy,
            depth,
            relevance,
            clarity,
            communication,
        },
        summary: {
            totalQuestions: questions.length,
            answeredCount: answeredQuestions.length,
            evaluatedCount: evaluatedQuestions.length,
            skippedCount: skippedQuestions.length,
            failedEvaluationCount: failedEvaluations.length,
            strengths: Array.from(strengthsSet).slice(0, 8),
            weaknesses: Array.from(weaknessesSet).slice(0, 8),
            missingConcepts: Array.from(missingSet).slice(0, 10),
            recommendations,
        },
        questionWiseScore: questions.map((q, idx) => ({
            index: idx,
            question: q.question,
            category: q.category || interview.interviewType || "Technical",
            topic: q.topic || "General",
            difficulty: q.difficulty || interview.difficulty || "Medium",
            answer: q.answer || "",
            transcript: q.transcript || q.answer || "",
            answerStatus: q.answerStatus || (q.skipped ? "skipped" : q.answer ? "answered" : "unanswered"),
            skipped: Boolean(q.skipped),
            submittedAt: q.submittedAt,
            score: q.evaluation?.overallScore ?? (q.score ? Math.round(q.score * 10) : 0),
            feedback: q.evaluation?.feedback || q.feedback || "",
            evaluation: q.evaluation || {
                status: q.skipped ? "skipped" : q.answer ? "evaluated" : "pending",
                overallScore: q.score ? Math.round(q.score * 10) : 0,
                feedback: q.feedback || "",
                technicalAccuracy: q.correctness || 0,
                communication: q.communication || 0,
                depth: q.confidence || 0,
                relevance: q.correctness || 0,
                clarity: q.communication || 0,
            },
        })),
    };
};

export const analyzeResume = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "Resume PDF file is required" });
        }

        const filepath = req.file.path;
        const fileBuffer = await fs.promises.readFile(filepath);
        const uint8Array = new Uint8Array(fileBuffer);
        const pdf = await pdfjsLib.getDocument({ data: uint8Array }).promise;

        let resumeText = "";
        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
            const page = await pdf.getPage(pageNum);
            const content = await page.getTextContent();
            const pageText = content.items.map((item) => item.str).join(" ");
            resumeText += pageText + "\n";
        }

        resumeText = resumeText.replace(/\s+/g, " ").trim();

        const messages = [
            {
                role: "system",
                content: `Extract structured data from the resume.
Return STRICT JSON:
{
  "role": "string",
  "experience": "string",
  "projects": ["project1", "project2"],
  "skills": ["skill1", "skill2"]
}`,
            },
            {
                role: "user",
                content: resumeText.slice(0, 6000),
            },
        ];

        const parsed = await askAiJson(messages);

        if (fs.existsSync(filepath)) {
            fs.unlinkSync(filepath);
        }

        return res.json({
            role: parsed.role || "",
            experience: parsed.experience || "",
            projects: Array.isArray(parsed.projects) ? parsed.projects : [],
            skills: Array.isArray(parsed.skills) ? parsed.skills : [],
            resumeText,
        });
    } catch (error) {
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }
        console.error("analyzeResume error:", error);
        return res.status(500).json({
            message: error.message || "Failed to analyze resume",
        });
    }
};

export const generateQuestion = async (req, res) => {
    try {
        const {
            role,
            experience = "Fresher / 0-1 years",
            skills = [],
            difficulty = "Medium",
            interviewType,
            mode,
            questionCount = 5,
            company = "",
            jobDescription = "",
            resumeText = "",
            projects = [],
            questionProvider = "gemini",
        } = req.body;

        const cleanRole = role?.trim();
        const resolvedType = (interviewType || mode || "Technical").trim();
        const resolvedCount = Math.max(1, Math.min(15, Number(questionCount) || 5));

        if (!cleanRole) {
            return res.status(400).json({ message: "Target role is required" });
        }

        if (!req.userId) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        let user = await User.findOne({
            $or: [{ firebaseUid: req.userId }, { email: req.email }],
        });

        if (!user) {
            user = await User.create({
                firebaseUid: req.userId,
                email: req.email,
                name: req.name || "User",
                credits: 200,
            });
        } else if (!user.firebaseUid) {
            user.firebaseUid = req.userId;
            await user.save();
        }

        if (user.credits < 50) {
            return res.status(400).json({
                message: "Minimum 50 Credits are required !!",
            });
        }

        const { provider, questions } = await generateInterviewQuestions({
            provider: questionProvider,
            role: cleanRole,
            experience,
            skills,
            difficulty,
            interviewType: resolvedType,
            questionCount: resolvedCount,
            company,
            jobDescription,
            resumeText,
            projects,
        });

        user.credits -= 50;
        await user.save();

        const interview = await Interview.create({
            userId: req.userId,
            role: cleanRole,
            experience,
            skills: Array.isArray(skills) ? skills : [],
            difficulty,
            interviewType: resolvedType,
            mode: resolvedType,
            company,
            jobDescription,
            resumeText,
            questionCount: questions.length,
            questionProvider: provider,
            questions,
            currentQuestionIndex: 0,
            sessionStatus: "in_progress",
            status: "incompleted",
            startedAt: new Date(),
        });

        return res.status(201).json({
            interviewId: interview._id,
            interview,
            questions: interview.questions,
            credits: user.credits,
            userName: user.name,
        });
    } catch (error) {
        console.error("generateQuestion error:", error);
        return res.status(500).json({
            message: error.message || "Failed to generate interview questions",
        });
    }
};

export const getActiveInterview = async (req, res) => {
    try {
        const interview = await Interview.findOne({
            userId: req.userId,
            $or: [{ sessionStatus: "in_progress" }, { status: "incompleted" }],
        }).sort({ updatedAt: -1 });

        if (!interview) {
            return res.status(200).json({ activeInterview: null });
        }

        return res.status(200).json({ activeInterview: interview });
    } catch (error) {
        return res.status(500).json({ message: "Failed to fetch active interview" });
    }
};

export const getInterviewById = async (req, res) => {
    try {
        const interview = await Interview.findOne({
            _id: req.params.id,
            userId: req.userId,
        });

        if (!interview) {
            return res.status(404).json({ message: "Interview not found" });
        }

        return res.status(200).json({ interview });
    } catch (error) {
        return res.status(500).json({ message: "Failed to fetch interview" });
    }
};

export const submitAnswer = async (req, res) => {
    try {
        const { interviewId, questionIndex, answer, transcript, timeTaken = 0 } = req.body;

        const interview = await Interview.findOne({
            _id: interviewId,
            userId: req.userId,
        });

        if (!interview) {
            return res.status(404).json({ message: "Interview not found" });
        }

        const question = interview.questions[questionIndex];
        if (!question) {
            return res.status(400).json({ message: "Invalid question index" });
        }

        // Prevent duplicate submission if already evaluated
        if (question.answerStatus === "answered" && question.evaluation?.status === "evaluated") {
            return res.status(409).json({
                message: "This question has already been submitted and evaluated.",
                updatedQuestion: question,
            });
        }

        const finalAnswer = (answer ?? transcript ?? "").trim();
        if (!finalAnswer) {
            return res.status(400).json({ message: "Answer cannot be empty. Use skip if you want to skip this question." });
        }

        // Persist candidate's answer immediately before AI evaluation
        question.answer = finalAnswer;
        question.transcript = (transcript ?? finalAnswer).trim();
        question.answerStatus = "answered";
        question.skipped = false;
        question.submittedAt = new Date();
        question.timeTaken = Number(timeTaken) || 0;
        question.evaluation = {
            ...(question.evaluation?.toObject ? question.evaluation.toObject() : question.evaluation),
            status: "pending",
            errorMessage: "",
        };

        await interview.save();

        try {
            const evalResult = await evaluateWithGemini({
                question: question.question,
                answer: finalAnswer,
                role: interview.role,
                difficulty: question.difficulty || interview.difficulty,
                skills: interview.skills,
            });

            question.evaluation = {
                technicalAccuracy: evalResult.scores.technicalAccuracy,
                depth: evalResult.scores.depth,
                relevance: evalResult.scores.relevance,
                clarity: evalResult.scores.clarity,
                communication: evalResult.scores.communication,
                overallScore: evalResult.overallScore,
                strengths: evalResult.strengths,
                weaknesses: evalResult.weaknesses,
                missingConcepts: evalResult.missingConcepts,
                feedback: evalResult.feedback,
                suggestedAnswer: evalResult.suggestedAnswer,
                reliability: evalResult.reliability,
                status: "evaluated",
                errorMessage: "",
            };

            // Backward-compatible fields
            question.score = Number((evalResult.overallScore / 10).toFixed(1));
            question.feedback = evalResult.feedback;
            question.correctness = evalResult.scores.technicalAccuracy;
            question.communication = evalResult.scores.communication;
            question.confidence = evalResult.scores.depth;

            if (questionIndex + 1 < interview.questions.length) {
                interview.currentQuestionIndex = Math.max(interview.currentQuestionIndex, questionIndex + 1);
            }

            await interview.save();

            return res.status(200).json({
                feedback: question.evaluation.feedback,
                questionScore: question.evaluation.overallScore,
                evaluation: question.evaluation,
                updatedQuestion: question,
                currentQuestionIndex: interview.currentQuestionIndex,
            });
        } catch (aiError) {
            console.error("Gemini evaluation failed:", aiError.message);

            question.evaluation = {
                ...(question.evaluation?.toObject ? question.evaluation.toObject() : question.evaluation),
                status: "failed",
                reliability: "unavailable",
                errorMessage: aiError.message || "AI evaluation service unavailable",
            };
            await interview.save();

            return res.status(502).json({
                message: "Your answer was saved, but AI evaluation failed. You can retry evaluation or continue.",
                evaluationFailed: true,
                error: aiError.message,
                updatedQuestion: question,
            });
        }
    } catch (error) {
        console.error("submitAnswer error:", error);
        return res.status(500).json({ message: "Failed to submit answer" });
    }
};

export const evaluateAnswer = async (req, res) => {
    try {
        const { interviewId, questionIndex } = req.body;

        const interview = await Interview.findOne({
            _id: interviewId,
            userId: req.userId,
        });

        if (!interview) {
            return res.status(404).json({ message: "Interview not found" });
        }

        const question = interview.questions[questionIndex];
        if (!question) {
            return res.status(400).json({ message: "Invalid question index" });
        }

        if (!question.answer || !question.answer.trim()) {
            return res.status(400).json({ message: "No saved answer to evaluate" });
        }

        const evalResult = await evaluateWithGemini({
            question: question.question,
            answer: question.answer,
            role: interview.role,
            difficulty: question.difficulty || interview.difficulty,
            skills: interview.skills,
        });

        question.evaluation = {
            technicalAccuracy: evalResult.scores.technicalAccuracy,
            depth: evalResult.scores.depth,
            relevance: evalResult.scores.relevance,
            clarity: evalResult.scores.clarity,
            communication: evalResult.scores.communication,
            overallScore: evalResult.overallScore,
            strengths: evalResult.strengths,
            weaknesses: evalResult.weaknesses,
            missingConcepts: evalResult.missingConcepts,
            feedback: evalResult.feedback,
            suggestedAnswer: evalResult.suggestedAnswer,
            reliability: evalResult.reliability,
            status: "evaluated",
            errorMessage: "",
        };

        question.score = Number((evalResult.overallScore / 10).toFixed(1));
        question.feedback = evalResult.feedback;
        question.correctness = evalResult.scores.technicalAccuracy;
        question.communication = evalResult.scores.communication;
        question.confidence = evalResult.scores.depth;

        await interview.save();

        return res.status(200).json({
            evaluation: question.evaluation,
            updatedQuestion: question,
        });
    } catch (error) {
        console.error("evaluateAnswer retry error:", error.message);
        return res.status(502).json({
            message: "AI evaluation retry failed",
            error: error.message,
        });
    }
};

export const skipQuestion = async (req, res) => {
    try {
        const { interviewId, questionIndex } = req.body;

        const interview = await Interview.findOne({
            _id: interviewId,
            userId: req.userId,
        });

        if (!interview) {
            return res.status(404).json({ message: "Interview not found" });
        }

        const question = interview.questions[questionIndex];
        if (!question) {
            return res.status(400).json({ message: "Invalid question index" });
        }

        question.skipped = true;
        question.answerStatus = "skipped";
        question.evaluation = {
            ...(question.evaluation?.toObject ? question.evaluation.toObject() : question.evaluation),
            status: "skipped",
            reliability: "unavailable",
            feedback: "Question skipped by candidate.",
        };

        if (questionIndex + 1 < interview.questions.length) {
            interview.currentQuestionIndex = Math.max(interview.currentQuestionIndex, questionIndex + 1);
        }

        await interview.save();

        return res.status(200).json({
            message: "Question skipped",
            currentQuestionIndex: interview.currentQuestionIndex,
            updatedQuestion: question,
        });
    } catch (error) {
        return res.status(500).json({ message: "Failed to skip question" });
    }
};

export const finishInterview = async (req, res) => {
    try {
        const { interviewId } = req.body;

        const interview = await Interview.findOne({
            _id: interviewId,
            userId: req.userId,
        });

        if (!interview) {
            return res.status(404).json({ message: "Interview not found" });
        }

        interview.sessionStatus = "completed";
        interview.status = "completed";
        interview.completedAt = interview.completedAt || new Date();
        if (interview.startedAt) {
            interview.duration = Math.max(
                0,
                Math.round((interview.completedAt.getTime() - new Date(interview.startedAt).getTime()) / 1000)
            );
        }

        const reportPayload = buildReportPayload(interview);
        interview.finalScore = reportPayload.finalScore;
        interview.report = reportPayload;

        await interview.save();

        return res.status(200).json(reportPayload);
    } catch (error) {
        console.error("finishInterview error:", error);
        return res.status(500).json({ message: `Failed to finish interview: ${error.message}` });
    }
};

export const getMyInterviews = async (req, res) => {
    try {
        const interviews = await Interview.find({ userId: req.userId })
            .sort({ createdAt: -1 })
            .select("role experience skills difficulty interviewType mode company finalScore sessionStatus status createdAt startedAt completedAt questionCount");

        return res.status(200).json(interviews);
    } catch (error) {
        return res.status(500).json({
            message: `Failed to fetch interview history: ${error.message}`,
        });
    }
};

export const getInterviewReport = async (req, res) => {
    try {
        const interview = await Interview.findOne({
            _id: req.params.id,
            userId: req.userId,
        });

        if (!interview) {
            return res.status(404).json({ message: "Interview not found" });
        }

        const reportPayload = buildReportPayload(interview);
        return res.status(200).json(reportPayload);
    } catch (error) {
        console.error("getInterviewReport error:", error.message);
        return res.status(500).json({
            message: "Failed to get interview report",
            error: error.message,
        });
    }
};
