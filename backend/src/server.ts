// CI/CD deployment verification

import express from "express";
import OpenAI from "openai";
import "dotenv/config";
import cors from "cors";

import { AppDataSource } from "./config/data-source.js";
import { createChatRouter } from "./routes/chat.routes.js";
import { createAgentRouter } from "./routes/agent.routes.js";
import memoryRouter from "./routes/memory.routes.js";
import authRouter from "./routes/auth.routes.js";

import helmet from "helmet";
import { rateLimit } from "express-rate-limit";

// Initialize Express
const app = express();
// Security HTTP headers
app.use(helmet());

app.use(
    cors({
        origin: process.env.FRONTEND_URL,
    })
);

// Middleware
app.use(express.json({ limit: "1mb" }));

// General API rate limiter
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        message: "Too many requests. Please try again later.",
    },
});

// Stricter rate limiter for authentication
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        message: "Too many authentication attempts. Please try again later.",
    },
});

// Environment variables
const apiKey = process.env.OPENROUTER_API_KEY;
const model = process.env.LLM_MODEL;

if (!apiKey || !model) {
    throw new Error("Missing LLM environment variables.");
}

// Initialize OpenRouter client
const llm = new OpenAI({
    apiKey: process.env.OPENROUTER_API_KEY,
    baseURL: "https://openrouter.ai/api/v1",
    timeout: 120000,
    maxRetries: 0,
});

// Apply general rate limiting to API routes
app.use("/api", apiLimiter);

// Register API routes
app.use("/api/auth", authLimiter, authRouter);
app.use("/api/chat", createChatRouter(llm));
app.use("/api/agent", createAgentRouter(llm));
app.use("/api/memory", memoryRouter);

// Health check
app.get("/health", (_req, res) => {
    res.status(200).json({
        status: "OK",
        message: "LLM Agent API is running.",
    });
});

// Server configuration
const PORT = Number(process.env.PORT ?? 3000);

// Start application
async function startServer(): Promise<void> {
    await AppDataSource.initialize();

    console.log("PostgreSQL connected successfully.");

    app.listen(PORT, () => {
        console.log(`LLM Agent API running on http://localhost:${PORT}`);
    });
}

startServer().catch((error: unknown) => {
    console.error("Application startup failed:", error);
    process.exitCode = 1;
});