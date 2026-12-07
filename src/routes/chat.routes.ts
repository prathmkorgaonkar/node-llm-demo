
import { Router } from "express";
import OpenAI from "openai";

import { AppDataSource } from "../config/data-source.js";
import { Conversation } from "../entities/conversation.entity.js";
import { Message } from "../entities/message.entity.js";
import { User } from "../entities/user.entity.js";
import { authenticateToken, type AuthenticatedRequest } from "../middleware/auth.middleware.js";

export function createChatRouter(llm: OpenAI): Router {
    const router = Router();

    // Protect every Chat API endpoint.
    router.use(authenticateToken);

    // Get authenticated user from database.
    async function getAuthenticatedUser(req: AuthenticatedRequest): Promise<User | null> {
        const userId = req.user?.id;

        if (!userId) {
            return null;
        }

        return AppDataSource.getRepository(User).findOneBy({
            id: userId,
        });
    }

    // POST /api/chat
    // Send a normal chat message
    router.post("/", async (req: AuthenticatedRequest, res) => {
        try {
            const user = await getAuthenticatedUser(req);

            if (!user) {
                res.status(401).json({
                    message: "Authenticated user not found.",
                });
                return;
            }

            if (typeof req.body !== "object" || req.body === null || Array.isArray(req.body)) {
                res.status(400).json({
                    message: "Invalid request body.",
                });
                return;
            }

            const { message, conversationId } = req.body;

            if (typeof message !== "string" || !message.trim() || message.length > 10000) {
                res.status(400).json({
                    message: "Provide a valid message (maximum 10,000 characters).",
                });
                return;
            }

            if (conversationId !== undefined && (typeof conversationId !== "string" || conversationId.length > 100)) {
                res.status(400).json({
                    message: "Invalid conversationId.",
                });
                return;
            }

            const conversationRepo = AppDataSource.getRepository(Conversation);

            const messageRepo = AppDataSource.getRepository(Message);

            let conversation: Conversation;

            if (conversationId) {
                const existing = await conversationRepo.findOne({
                    where: {
                        id: conversationId,
                        user: {
                            id: user.id,
                        },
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
                        user,
                    })
                );
            }

            const history = await messageRepo.find({
                where: {
                    conversation: {
                        id: conversation.id,
                    },
                },
                order: {
                    createdAt: "ASC",
                    id: "ASC",
                },
            });

            const completion =
                await llm.chat.completions.create({
                    model: process.env.LLM_MODEL!,
                    messages: [
                        {
                            role: "system",
                            content:
                                "You are a helpful software development assistant.",
                        },
                        ...history.map((item) => ({
                            role: item.role as "user" | "assistant",
                            content: item.content,
                        })),
                        {
                            role: "user",
                            content: message.trim(),
                        },
                    ],
                });

            const reply =
                completion.choices[0]?.message.content;

            if (typeof reply !== "string") {
                throw new Error(
                    "The model returned no text response."
                );
            }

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

            res.json({
                conversationId: conversation.id,
                reply,
                messageCount: history.length + 2,
                usage: completion.usage,
            });
        } catch (error) {
            console.error("LLM request failed:", error);

            res.status(502).json({
                message: "The AI service request failed.",
            });
        }
    });

    // POST /api/chat/new
    // Create a new conversation
    router.post("/new", async (req: AuthenticatedRequest, res) => {
        try {
            const user = await getAuthenticatedUser(req);

            if (!user) {
                res.status(401).json({
                    message: "Authenticated user not found.",
                });
                return;
            }

            const conversationRepo = AppDataSource.getRepository(Conversation);

            const conversation = await conversationRepo.save(
                conversationRepo.create({
                    title: "New Chat",
                    user,
                })
            );

            res.status(201).json({
                conversationId: conversation.id,
                message: "New conversation created.",
            });
        } catch (error) {
            console.error(
                "Conversation creation failed:",
                error
            );

            res.status(500).json({
                message: "Could not create conversation.",
            });
        }
    });

    // GET /api/chat/:conversationId/history
    // Retrieve conversation history
    router.get("/:conversationId/history", async (req: AuthenticatedRequest, res) => {
        try {
            const user = await getAuthenticatedUser(req);

            if (!user) {
                res.status(401).json({
                    message: "Authenticated user not found.",
                });
                return;
            }

            const conversationRepo = AppDataSource.getRepository(Conversation);

            const messageRepo = AppDataSource.getRepository(Message);

            const conversationId = req.params.conversationId;

            if (typeof conversationId !== "string" || !conversationId.trim()) {
                res.status(400).json({
                    message: "Invalid conversationId.",
                });
                return;
            }

            const conversation =
                await conversationRepo.findOne({
                    where: {
                        id: conversationId,
                        user: {
                            id: user.id,
                        },
                    },
                });

            if (!conversation) {
                res.status(404).json({
                    message: "Conversation not found.",
                });
                return;
            }

            const messages = await messageRepo.find({
                where: {
                    conversation: {
                        id: conversation.id,
                    },
                },
                order: {
                    createdAt: "ASC",
                    id: "ASC",
                },
            });

            res.json({
                conversationId: conversation.id,
                title: conversation.title,
                messages,
            });
        } catch (error) {
            console.error(
                "History retrieval failed:",
                error
            );

            res.status(500).json({
                message: "Could not retrieve conversation history.",
            });
        }
    }
    );

    return router;
}
