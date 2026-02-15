import express from "express";
import cors from "cors";
import path from "path";
import multer from "multer"; // Needed for error handling check
import { CONFIG } from "./src/config/config.js";
import equationRoutes from "./src/routes/equationRoutes.js";

// Express App Setup
const app = express();

// Middleware
app.use(cors({
    origin: CONFIG.ALLOWED_ORIGINS,
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type']
}));

app.use(express.json());
app.use(express.static("public"));

// Routes
app.use("/", equationRoutes);

// Health Check
app.get("/health", (req, res) => {
    res.status(200).json({
        status: "ok",
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// Error Handling Middleware
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);

    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
                error: 'File too large',
                message: `Maximum file size is ${CONFIG.MAX_FILE_SIZE / 1024 / 1024}MB`,
                timestamp: new Date().toISOString()
            });
        }
    }

    res.status(500).json({
        error: 'Internal server error',
        message: err.message,
        timestamp: new Date().toISOString()
    });
});

// 404 Handler
app.use((req, res) => {
    res.status(404).json({
        error: 'Not found',
        path: req.path,
        timestamp: new Date().toISOString()
    });
});

// Start Server
app.listen(CONFIG.PORT, () => {
    console.log('='.repeat(50));
    console.log('Handwritten Equation Solver Server');
    console.log('='.repeat(50));
    console.log(`Server running on port ${CONFIG.PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`AI Model: Google ${CONFIG.GEMINI_MODEL}`);
    console.log(`API Version: v1`);
    console.log(`Max File Size: ${CONFIG.MAX_FILE_SIZE / 1024 / 1024}MB`);
    console.log('='.repeat(50));
    console.log('Server ready! Open http://localhost:' + CONFIG.PORT);
    console.log('='.repeat(50));
});

// Graceful Shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: closing HTTP server');
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('SIGINT signal received: closing HTTP server');
    process.exit(0);
});