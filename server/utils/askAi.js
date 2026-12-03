import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
});

const DEFAULT_TIMEOUT_MS = 25000;
const MAX_RETRIES = 2;

const withTimeout = (promise, ms) => {
    let timer;
    const timeoutPromise = new Promise((_, reject) => {
        timer = setTimeout(() => {
            reject(new Error(`Gemini API request timed out after ${ms}ms`));
        }, ms);
    });
    return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const askAi = async (messages, options = {}) => {
    const {
        model = "gemini-2.5-flash",
        timeoutMs = DEFAULT_TIMEOUT_MS,
        retries = MAX_RETRIES,
        responseMimeType,
    } = options;

    if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY is not configured on the server");
    }

    const prompt = Array.isArray(messages)
        ? messages.map((m) => m.content).join("\n")
        : String(messages);

    let lastError;

    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            const config = {};
            if (responseMimeType) {
                config.responseMimeType = responseMimeType;
            }

            const response = await withTimeout(
                ai.models.generateContent({
                    model,
                    contents: prompt,
                    ...(Object.keys(config).length > 0 ? { config } : {}),
                }),
                timeoutMs
            );

            const text = response?.text;
            if (!text || !text.trim()) {
                throw new Error("Empty AI response received");
            }

            return text;
        } catch (error) {
            lastError = error;
            console.error(`Gemini attempt ${attempt + 1} failed:`, error.message);

            if (attempt < retries) {
                await sleep(600 * (attempt + 1));
            }
        }
    }

    throw new Error(lastError?.message || "AI request failed after retries");
};

export const extractJsonFromText = (rawText) => {
    if (!rawText || typeof rawText !== "string") {
        throw new Error("AI response is empty or not a string");
    }

    const cleaned = rawText
        .replace(/```json\s*/gi, "")
        .replace(/```\s*/g, "")
        .trim();

    try {
        return JSON.parse(cleaned);
    } catch {
        const firstBrace = cleaned.indexOf("{");
        const lastBrace = cleaned.lastIndexOf("}");
        const firstBracket = cleaned.indexOf("[");
        const lastBracket = cleaned.lastIndexOf("]");

        if (firstBracket !== -1 && lastBracket > firstBracket && (firstBrace === -1 || firstBracket < firstBrace)) {
            return JSON.parse(cleaned.slice(firstBracket, lastBracket + 1));
        }

        if (firstBrace !== -1 && lastBrace > firstBrace) {
            return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
        }

        throw new Error("Failed to parse valid JSON from AI response");
    }
};

export const askAiJson = async (messages, validator, options = {}) => {
    const raw = await askAi(messages, {
        ...options,
        responseMimeType: "application/json",
    });

    const parsed = extractJsonFromText(raw);

    if (typeof validator === "function") {
        return validator(parsed);
    }

    return parsed;
};

export default askAi;
