
import { Router } from "express";
import OpenAI from "openai";

import { AppDataSource } from "../config/data-source.js";
import { Conversation } from "../entities/conversation.entity.js";
import { Message } from "../entities/message.entity.js";
import { runAgent } from "../services/agent.service.js";
import { authenticateToken, type AuthenticatedRequest } from "../middleware/auth.middleware.js";
import { User } from "../entities/user.entity.js";

export function createAgentRouter(llm: OpenAI): Router {
    const router = Router();

    // POST /api/agent
    // Execute AI agent with available tools
    router.post("/", authenticateToken, async (req: AuthenticatedRequest, res) => {
        try {
            const userId = req.user?.id;

            if (!userId) {
                res.status(401).json({ message: "Authentication required." });
                return;
            }

            const userRepo = AppDataSource.getRepository(User);

            const authenticatedUser = await userRepo.findOneBy({
                id: userId,
            });

            if (!authenticatedUser) {
                res.status(401).json({
                    message: "User account not found.",
                });
                return;
            }
            // Validate request body
            if (typeof req.body !== "object" || req.body === null || Array.isArray(req.body)) {
                res.status(400).json({
                    message: "Invalid request body.",
                });
                return;
            }

            const { message, conversationId } = req.body;

            // Validate message
            if (typeof message !== "string" || !message.trim() || message.length > 10000) {
                res.status(400).json({
                    message: "Provide a valid message.",
                });
                return;
            }

            // Validate conversation ID
            if (conversationId !== undefined) {
                const uuidRegex =
                    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

                if (typeof conversationId !== "string" || !uuidRegex.test(conversationId)) {
                    res.status(400).json({
                        message: "Invalid conversationId. A valid UUID is required.",
                        code: "INVALID_CONVERSATION_ID",
                    });
                    return;
                }
            }

            const conversationRepo =
                AppDataSource.getRepository(Conversation);

            const messageRepo =
                AppDataSource.getRepository(Message);

            let conversation: Conversation;

            // Find existing conversation or create a new one
            if (conversationId) {
                const existing = await conversationRepo.findOne({
                    where: {
                        id: conversationId,
                        user: { id: userId },
                    },
                });

                if (!existing) {
                    res.status(404).json({
                        message: "Conversation not found.",
                    });
                    return;
                }

                conversation = existing;
            } else {
                conversation = await conversationRepo.save(
                    conversationRepo.create({
                        title: message.trim().slice(0, 200),
                        user: authenticatedUser
                    })
                );
            }

            // Retrieve previous conversation history
            const history = await messageRepo.find({
                where: {
                    conversation: {
                        id: conversation.id,
                    },
                },
                order: {
                    createdAt: "DESC",
                    id: "DESC",
                },
                take: 20,
            });

            history.reverse();

            // Execute AI agent
            const { reply, toolExecutions } = await runAgent(
                llm,
                message.trim(),
                history.map((item) => ({
                    role: item.role,
                    content: item.content,
                })),
                conversation.id
            );

            // Save user message and assistant response
            await messageRepo.save([
                messageRepo.create({
                    role: "user",
                    content: message.trim(),
                    conversation,
                }),
                messageRepo.create({
                    role: "assistant",
                    content: reply,
                    conversation,
                }),
            ]);

            // Return response
            res.json({
                conversationId: conversation.id,
                reply,
                toolExecutions,
            });

        } catch (error: unknown) {
            console.error("AI agent request failed:", error);

            // Handle request timeout
            if (error instanceof OpenAI.APIConnectionTimeoutError) {
                res.status(504).json({
                    message: "The AI provider request timed out. Please try again.",
                    code: "LLM_TIMEOUT",
                });
                return;
            }

            // Handle network and connection errors
            if (error instanceof OpenAI.APIConnectionError) {
                res.status(502).json({
                    message: "Unable to connect to the AI provider. Please try again later.",
                    code: "LLM_CONNECTION_ERROR",
                });
                return;
            }

            // Handle OpenRouter / OpenAI API errors
            if (error instanceof OpenAI.APIError) {
                const status = error.status;

                if (status === 401) {
                    res.status(502).json({
                        message: "AI provider authentication failed. Please check the server configuration.",
                        code: "LLM_AUTH_ERROR",
                    });
                    return;
                }

                if (status === 402) {
                    res.status(402).json({
                        message: "AI provider credits are insufficient. Please check your account balance.",
                        code: "LLM_INSUFFICIENT_CREDITS",
                    });
                    return;
                }

                if (status === 429) {
                    res.status(429).json({
                        message: "AI model rate limit or usage quota reached. Please try again later.",
                        code: "LLM_RATE_LIMIT",
                    });
                    return;
                }

                if (status === 404) {
                    res.status(502).json({
                        message: "The configured AI model is unavailable.",
                        code: "LLM_MODEL_UNAVAILABLE",
                    });
                    return;
                }

                if (status === 408) {
                    res.status(504).json({
                        message: "The AI provider request timed out. Please try again.",
                        code: "LLM_TIMEOUT",
                    });
                    return;
                }

                if (status !== undefined && status >= 500) {
                    res.status(502).json({
                        message: "The AI provider is temporarily unavailable.",
                        code: "LLM_PROVIDER_ERROR",
                    });
                    return;
                }
            }

            // Handle unexpected errors
            res.status(500).json({
                message: "An unexpected error occurred while processing the AI agent request.",
                code: "AGENT_INTERNAL_ERROR",
            });
        }
    });

    return router;
}
