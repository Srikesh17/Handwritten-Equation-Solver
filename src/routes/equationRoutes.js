import express from "express";
import multer from "multer";
import { CONFIG } from "../config/config.js";
import { cleanEquation } from "../utils/cleaner.js";
import { processImage, solveEquationStream } from "../services/gemini.js";

const router = express.Router();

// Multer Configuration
const storage = multer.memoryStorage();
const upload = multer({
    storage: storage,
    limits: { fileSize: CONFIG.MAX_FILE_SIZE },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed'), false);
        }
    }
});

/**
 * Process Image Endpoint
 */
router.post("/process-image", upload.single("image"), async (req, res) => {
    const startTime = Date.now();

    try {
        if (!req.file) {
            return res.status(400).json({
                error: "No image uploaded",
                timestamp: new Date().toISOString()
            });
        }

        console.log(`Processing image: ${req.file.originalname} (${req.file.size} bytes)`);

        const base64Image = req.file.buffer.toString("base64");

        const response = await processImage(base64Image, req.file.mimetype);

        if (!response.ok) {
            const errorData = await response.text();
            console.error("Gemini API error:", errorData);

            let errorMessage = response.statusText;
            try {
                const errorJson = JSON.parse(errorData);
                errorMessage = errorJson.error?.message || errorMessage;
            } catch (e) { }

            return res.status(response.status).json({
                error: `Gemini API Error`,
                details: errorMessage,
                statusCode: response.status,
                timestamp: new Date().toISOString()
            });
        }

        const data = await response.json();

        if (!data.candidates || !data.candidates[0]) {
            console.error("No candidates in response:", JSON.stringify(data));
            return res.status(500).json({
                error: "No response from Gemini",
                details: "The model did not return any candidates",
                timestamp: new Date().toISOString()
            });
        }

        const candidate = data.candidates[0];

        if (candidate.finishReason === "SAFETY") {
            return res.status(400).json({
                error: "Content blocked by safety filters",
                details: "The image may contain inappropriate content",
                timestamp: new Date().toISOString()
            });
        }

        if (!candidate.content || !candidate.content.parts ||
            !candidate.content.parts[0] || !candidate.content.parts[0].text) {
            console.error("Invalid response structure:", JSON.stringify(data));
            return res.status(500).json({
                error: "Invalid response format",
                details: "Could not extract text from response",
                timestamp: new Date().toISOString()
            });
        }

        let equation = candidate.content.parts[0].text.trim();

        // Clean LaTeX formatting if present
        equation = cleanEquation(equation);

        const processingTime = Date.now() - startTime;

        console.log(`✓ Image processed in ${processingTime}ms: "${equation}"`);

        const payload = {
            equation,
            processingTime,
            timestamp: new Date().toISOString()
        };
        console.log("Sending response payload:", JSON.stringify(payload));

        return res.json(payload);

    } catch (error) {
        const processingTime = Date.now() - startTime;
        console.error(`✗ Error after ${processingTime}ms:`, error);

        return res.status(500).json({
            error: "Internal server error",
            message: error.message,
            processingTime,
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * Solve Equation Endpoint
 */
router.get("/solve-equation", async (req, res) => {
    const startTime = Date.now();

    try {
        let equation = req.query.equation;

        if (!equation) {
            return res.status(400).json({
                error: "No equation provided",
                timestamp: new Date().toISOString()
            });
        }

        // Clean equation from LaTeX if present
        equation = cleanEquation(equation);

        console.log(`Solving equation: "${equation}"`);

        // Setup SSE headers
        res.setHeader("Content-Type", "text/event-stream");
        res.setHeader("Cache-Control", "no-cache");
        res.setHeader("Connection", "keep-alive");
        res.setHeader("X-Accel-Buffering", "no");

        const geminiResponse = await solveEquationStream(equation);

        if (!geminiResponse.ok) {
            const errorData = await geminiResponse.text();
            console.error("Gemini API error:", errorData);
            res.write(`data: Error: Could not connect to Gemini API. Please try again.\n\n`);
            res.write(`data: [DONE]\n\n`);
            return res.end();
        }

        const responseStream = geminiResponse.body;

        const clientClosed = new Promise((resolve) => {
            res.on('close', () => {
                console.log('Client disconnected');
                resolve();
                if (responseStream && !responseStream.destroyed) {
                    responseStream.destroy();
                }
            });
        });

        let buffer = "";
        let totalChunks = 0;
        let hasContent = false;
        let fullContent = "";

        responseStream.on('data', (chunk) => {
            if (res.closed) return;

            const chunkStr = chunk.toString();
            buffer += chunkStr;

            let lines = buffer.split('\n');
            buffer = lines.pop() || "";

            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    const eventData = line.slice(6).trim();

                    if (!eventData || eventData === '[DONE]') continue;

                    try {
                        const parsedData = JSON.parse(eventData);

                        if (parsedData.error) {
                            console.error("Stream error:", parsedData.error);
                            res.write(`data: ❌ Error: ${parsedData.error.message}\n\n`);
                            continue;
                        }

                        if (parsedData.candidates && parsedData.candidates[0]) {
                            const candidate = parsedData.candidates[0];

                            if (candidate.finishReason === "SAFETY") {
                                res.write(`data: ⚠️ Content blocked by safety filters\n\n`);
                                continue;
                            }

                            if (candidate.content &&
                                candidate.content.parts &&
                                candidate.content.parts[0] &&
                                candidate.content.parts[0].text) {

                                const text = candidate.content.parts[0].text;
                                fullContent += text;
                                res.write(`data: ${text}\n\n`);
                                totalChunks++;
                                hasContent = true;

                                // Log progress periodically
                                if (totalChunks % 10 === 0) {
                                    console.log(`  -> Streamed ${totalChunks} chunks (${fullContent.length} chars)`);
                                }
                            }
                        }
                    } catch (e) {
                        console.error("Error parsing stream:", e.message);
                    }
                }
            }
        });

        responseStream.on('end', () => {
            if (res.closed) return;

            if (buffer) {
                const lines = buffer.split('\n');
                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        const eventData = line.slice(6).trim();
                        if (eventData && eventData !== '[DONE]') {
                            try {
                                const parsedData = JSON.parse(eventData);
                                if (parsedData.candidates &&
                                    parsedData.candidates[0] &&
                                    parsedData.candidates[0].content &&
                                    parsedData.candidates[0].content.parts &&
                                    parsedData.candidates[0].content.parts[0] &&
                                    parsedData.candidates[0].content.parts[0].text) {

                                    const text = parsedData.candidates[0].content.parts[0].text;
                                    res.write(`data: ${text}\n\n`);
                                    totalChunks++;
                                    hasContent = true;
                                }
                            } catch (e) {
                                console.error("Error parsing final chunk:", e.message);
                            }
                        }
                    }
                }
            }

            const processingTime = Date.now() - startTime;

            if (!hasContent) {
                res.write(`data: Sorry, I couldn't generate a solution. Please try again.\n\n`);
            }

            console.log(`✓ Solved in ${processingTime}ms (${totalChunks} chunks)`);

            res.write(`data: [DONE]\n\n`);
            res.end();
        });

        responseStream.on('error', (error) => {
            console.error("Stream error:", error);
            if (!res.closed) {
                res.write(`data: Connection error. Please try again.\n\n`);
                res.write(`data: [DONE]\n\n`);
                res.end();
            }
        });

        await Promise.race([
            clientClosed,
            new Promise(resolve => responseStream.on('end', resolve))
        ]);

    } catch (error) {
        const processingTime = Date.now() - startTime;
        console.error(`✗ Error after ${processingTime}ms:`, error);

        if (!res.headersSent) {
            res.status(500).json({
                error: "Error solving equation",
                message: error.message,
                timestamp: new Date().toISOString()
            });
        } else if (!res.closed) {
            res.write(`data: Error: ${error.message}\n\n`);
            res.write(`data: [DONE]\n\n`);
            res.end();
        }
    }
});

export default router;
