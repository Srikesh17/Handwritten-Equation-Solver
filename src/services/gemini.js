import fetch from "node-fetch";
import { CONFIG } from "../config/config.js";

const createPayload = (prompt, imageData = null) => {
    const parts = [];

    if (imageData) {
        parts.push({
            inline_data: {
                mime_type: imageData.mimeType,
                data: imageData.base64
            }
        });
    }

    parts.push({ text: prompt });

    return {
        contents: [{
            parts: parts
        }],
        generationConfig: {
            temperature: 0.2,
            topK: 20,
            topP: 0.8,
            maxOutputTokens: 8192,
        },
        safetySettings: [
            {
                category: "HARM_CATEGORY_DANGEROUS_CONTENT",
                threshold: "BLOCK_ONLY_HIGH"
            }
        ]
    };
};

export const processImage = async (base64Image, mimeType) => {
    const prompt = "Extract the mathematical equation from this image and return it in LaTeX format. Use proper LaTeX notation: \\frac{}{} for fractions, \\sqrt{} for roots, ^ for exponents, \\int for integrals, \\sin, \\cos for trig functions, Greek letters like \\pi, \\theta, etc. Return ONLY the equation in LaTeX format without $ delimiters.";

    const payload = createPayload(prompt, {
        base64: base64Image,
        mimeType: mimeType
    });

    const url = `${CONFIG.GEMINI_API_URL}/models/${CONFIG.GEMINI_VISION_MODEL}:generateContent?key=${CONFIG.GEMINI_API_KEY}`;

    console.log(`Calling Gemini API: ${CONFIG.GEMINI_VISION_MODEL}`);

    return fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
    });
};

export const solveEquationStream = async (equation) => {
    const prompt = `Solve this mathematical equation step by step with clear explanations:\n\n${equation}\n\nProvide detailed steps showing your work.\n\nIMPORTANT FORMATTING RULES:\n1. Use standard LaTeX notation for ALL mathematical expressions.\n2. Wrap inline math with single $ (e.g., $x^2$).\n3. Wrap block math/equations with double $$ (e.g., $$ \\int x dx $$).\n4. Use '!' for factorial (e.g., $i!$) instead of 'fact(i)'.\n5. Use '\\sqrt{}' for square root (e.g., $\\sqrt{x}$) instead of 'sqrt(x)'.\n6. Format your response with clear spacing between steps.`;

    const payload = createPayload(prompt);

    const url = `${CONFIG.GEMINI_API_URL}/models/${CONFIG.GEMINI_MODEL}:streamGenerateContent?alt=sse&key=${CONFIG.GEMINI_API_KEY}`;

    console.log(`Streaming from: ${CONFIG.GEMINI_MODEL}`);

    return fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
    });
};
