import dotenv from "dotenv";

dotenv.config();

export const CONFIG = {
    PORT: process.env.PORT || 3000,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    GEMINI_API_URL: "https://generativelanguage.googleapis.com/v1",
    GEMINI_MODEL: "gemini-2.5-flash",
    GEMINI_VISION_MODEL: "gemini-2.5-flash",
    MAX_FILE_SIZE: 10 * 1024 * 1024,
    ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS?.split(',') || '*'
};

if (!CONFIG.GEMINI_API_KEY) {
    console.error('Error: GEMINI_API_KEY is not set in environment variables');
    process.exit(1);
}
