import { generateMockQuestions } from "./mockQuestionProvider.js";

/**
 * MargdarshakAI Question Provider Adapter
 *
 * Integration boundary:
 * - If MARGDARSHAK_API_URL and MARGDARSHAK_API_KEY are configured in the future,
 *   this adapter can call the official documented MargdarshakAI endpoint.
 * - Currently, official MargdarshakAI API access is not configured, so this
 *   provider transparently falls back to representative mock questions without
 *   reverse-engineering private endpoints.
 */
export const generateMargdarshakQuestions = async (params) => {
    const apiUrl = process.env.MARGDARSHAK_API_URL;
    const apiKey = process.env.MARGDARSHAK_API_KEY;

    if (!apiUrl || !apiKey) {
        return {
            provider: "margdarshak-mock-fallback",
            isMockFallback: true,
            questions: generateMockQuestions(params),
        };
    }

    // Placeholder for official documented MargdarshakAI integration when credentials are provided
    return {
        provider: "margdarshak-mock-fallback",
        isMockFallback: true,
        questions: generateMockQuestions(params),
    };
};
