import { askAiJson } from "../../utils/askAi.js";
import { generateMockQuestions } from "./mockQuestionProvider.js";
import { generateMargdarshakQuestions } from "./margdarshakProvider.js";

const validateQuestionsArray = (parsed, expectedCount, defaultDifficulty, defaultType) => {
    const list = Array.isArray(parsed) ? parsed : parsed?.questions;
    if (!Array.isArray(list) || list.length === 0) {
        throw new Error("AI did not return a valid questions array");
    }

    return list.slice(0, expectedCount).map((item, idx) => {
        const questionText = typeof item === "string" ? item : item?.question;
        if (!questionText || !String(questionText).trim()) {
            throw new Error(`Question ${idx + 1} is empty`);
        }

        return {
            question: String(questionText).trim(),
            category: item?.category || defaultType || "Technical",
            topic: item?.topic || "General",
            difficulty: item?.difficulty || defaultDifficulty || "Medium",
            timeLimit: Number(item?.timeLimit) || (defaultDifficulty === "Hard" ? 150 : defaultDifficulty === "Easy" ? 90 : 120),
        };
    });
};

export const generateInterviewQuestions = async ({
    provider = "gemini",
    role,
    experience,
    skills = [],
    difficulty = "Medium",
    interviewType = "Technical",
    questionCount = 5,
    company = "",
    jobDescription = "",
    resumeText = "",
    projects = [],
}) => {
    const count = Math.max(1, Math.min(15, Number(questionCount) || 5));

    if (provider === "mock") {
        return {
            provider: "mock",
            questions: generateMockQuestions({
                role,
                skills,
                difficulty,
                interviewType,
                questionCount: count,
                company,
                jobDescription,
                resumeText,
            }),
        };
    }

    if (provider === "margdarshak") {
        return await generateMargdarshakQuestions({
            role,
            skills,
            difficulty,
            interviewType,
            questionCount: count,
            company,
            jobDescription,
            resumeText,
        });
    }

    // Default: Gemini provider
    const skillsText = Array.isArray(skills) && skills.length > 0 ? skills.join(", ") : "General";
    const projectsText = Array.isArray(projects) && projects.length > 0 ? projects.join(", ") : "None provided";

    const messages = [
        {
            role: "system",
            content: `You are an expert technical and behavioral interviewer.
Generate exactly ${count} interview questions tailored to the candidate's configuration.

Return STRICT JSON ONLY as an array of objects with this exact schema:
[
  {
    "question": "string",
    "category": "Technical | HR | Behavioral",
    "topic": "string",
    "difficulty": "Easy | Medium | Hard",
    "timeLimit": number (seconds, e.g. 90, 120, or 150)
  }
]`,
        },
        {
            role: "user",
            content: `Configuration:
- Target Role: ${role}
- Experience Level: ${experience || "Not specified"}
- Interview Type: ${interviewType}
- Difficulty: ${difficulty}
- Question Count: ${count}
- Selected Skills: ${skillsText}
- Target Company: ${company || "Not specified"}
- Job Description: ${jobDescription ? jobDescription.slice(0, 1200) : "Not specified"}
- Resume Summary / Projects: ${projectsText}
- Resume Text Excerpt: ${resumeText ? resumeText.slice(0, 1500) : "Not provided"}

Generate ${count} diverse, realistic, spoken-interview-friendly questions.`,
        },
    ];

    const questions = await askAiJson(messages, (parsed) =>
        validateQuestionsArray(parsed, count, difficulty, interviewType)
    );

    return {
        provider: "gemini",
        questions,
    };
};
