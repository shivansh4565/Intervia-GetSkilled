import mongoose from "mongoose";

const evaluationSchema = new mongoose.Schema(
    {
        technicalAccuracy: { type: Number, default: 0 },
        depth: { type: Number, default: 0 },
        relevance: { type: Number, default: 0 },
        clarity: { type: Number, default: 0 },
        communication: { type: Number, default: 0 },
        overallScore: { type: Number, default: 0 },
        strengths: { type: [String], default: [] },
        weaknesses: { type: [String], default: [] },
        missingConcepts: { type: [String], default: [] },
        feedback: { type: String, default: "" },
        suggestedAnswer: { type: String, default: "" },
        reliability: {
            type: String,
            enum: ["reliable", "partial", "unreliable", "unavailable"],
            default: "reliable",
        },
        status: {
            type: String,
            enum: ["pending", "evaluated", "failed", "skipped"],
            default: "pending",
        },
        errorMessage: { type: String, default: "" },
    },
    { _id: false }
);

const questionSchema = new mongoose.Schema({
    question: {
        type: String,
        required: true,
    },
    category: { type: String, default: "Technical" },
    topic: { type: String, default: "General" },
    difficulty: { type: String, default: "Medium" },
    timeLimit: { type: Number, default: 120 },

    answer: { type: String, default: "" },
    transcript: { type: String, default: "" },
    answerStatus: {
        type: String,
        enum: ["unanswered", "answered", "skipped"],
        default: "unanswered",
    },
    skipped: { type: Boolean, default: false },
    submittedAt: { type: Date, default: null },
    timeTaken: { type: Number, default: 0 },

    evaluation: {
        type: evaluationSchema,
        default: () => ({}),
    },

    // Backward-compatible legacy fields
    feedback: { type: String, default: "" },
    score: { type: Number, default: 0 },
    confidence: { type: Number, default: 0 },
    communication: { type: Number, default: 0 },
    correctness: { type: Number, default: 0 },
});

const interviewSchema = new mongoose.Schema(
    {
        userId: {
            type: String,
            required: true,
            index: true,
        },

        role: {
            type: String,
            required: true,
        },

        experience: {
            type: String,
            default: "Fresher / 0-1 years",
        },

        skills: {
            type: [String],
            default: [],
        },

        difficulty: {
            type: String,
            enum: ["Easy", "Medium", "Hard"],
            default: "Medium",
        },

        interviewType: {
            type: String,
            enum: ["Technical", "HR", "Behavioral", "Mixed"],
            default: "Technical",
        },

        // Backward-compatible legacy field
        mode: {
            type: String,
            enum: ["HR", "Technical", "Behavioral", "Mixed"],
            default: "Technical",
        },

        company: {
            type: String,
            default: "",
        },

        jobDescription: {
            type: String,
            default: "",
        },

        resumeText: {
            type: String,
            default: "",
        },

        questionCount: {
            type: Number,
            default: 5,
        },

        questionProvider: {
            type: String,
            default: "gemini",
        },

        questions: [questionSchema],

        currentQuestionIndex: {
            type: Number,
            default: 0,
        },

        sessionStatus: {
            type: String,
            enum: ["setup", "in_progress", "completed", "abandoned"],
            default: "in_progress",
        },

        // Backward-compatible legacy field
        status: {
            type: String,
            enum: ["incompleted", "completed"],
            default: "incompleted",
        },

        startedAt: {
            type: Date,
            default: Date.now,
        },

        completedAt: {
            type: Date,
            default: null,
        },

        duration: {
            type: Number,
            default: 0,
        },

        finalScore: {
            type: Number,
            default: 0,
        },

        report: {
            type: mongoose.Schema.Types.Mixed,
            default: null,
        },
    },
    { timestamps: true }
);

const Interview = mongoose.model("Interview", interviewSchema);

export default Interview;
