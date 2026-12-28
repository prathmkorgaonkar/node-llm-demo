
import { Router } from "express";

import { AppDataSource } from "../config/data-source.js";
import { Conversation } from "../entities/conversation.entity.js";
import { authenticateToken, type AuthenticatedRequest } from "../middleware/auth.middleware.js";

import { saveMemory, getMemories, deleteMemory, updateMemory, searchMemories, } from "../services/memory.service.js";

const router = Router();

// Protect all Memory APIs.
router.use(authenticateToken);

// Verify that the conversation belongs to the authenticated user.
async function getOwnedConversation(req: AuthenticatedRequest): Promise<Conversation | null> {
    const conversationId = req.params.conversationId;
    const userId = req.user?.id;

    if (typeof conversationId !== "string" || typeof userId !== "string") {
        return null;
    }

    return AppDataSource.getRepository(Conversation).findOne({
        where: {
            id: conversationId,
            user: {
                id: userId,
            },
        },
    });
}

// POST: Save memory
router.post("/:conversationId", async (req: AuthenticatedRequest, res) => {
    try {
        const conversation = await getOwnedConversation(req);

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found.",
            });
        }

        const content = req.body?.content;

        if (typeof content !== "string" || !content.trim()) {
            return res.status(400).json({
                success: false,
                message: "Valid memory content is required.",
            });
        }

        const memory = await saveMemory(conversation.id, content);

        return res.status(201).json({
            success: true,
            message: "Memory saved successfully.",
            data: memory,
        });
    } catch (error: unknown) {
        console.error("Save memory error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to save memory.",
        });
    }
});

// GET: Retrieve memories
router.get("/:conversationId", async (req: AuthenticatedRequest, res) => {
    try {
        const conversation = await getOwnedConversation(req);

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found.",
            });
        }

        const memories = await getMemories(conversation.id);

        return res.status(200).json({
            success: true,
            count: memories.length,
            data: memories,
        });
    } catch (error: unknown) {
        console.error("Get memories error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve memories.",
        });
    }
});

// PUT: Update an existing memory
router.put("/:conversationId/:memoryId", async (req: AuthenticatedRequest, res) => {
    try {
        const conversation = await getOwnedConversation(req);

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found.",
            });
        }

        const memoryId = req.params.memoryId;
        const content = req.body?.content;

        if (typeof memoryId !== "string") {
            return res.status(400).json({
                success: false,
                message: "Invalid memoryId.",
            });
        }

        if (typeof content !== "string" || !content.trim() || content.length > 2000) {
            return res.status(400).json({
                success: false,
                message: "Memory content must be between 1 and 2000 characters.",
            });
        }

        const memory = await updateMemory(
            memoryId,
            conversation.id,
            content
        );

        if (!memory) {
            return res.status(404).json({
                success: false,
                message: "Memory not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Memory updated successfully.",
            data: memory,
        });
    } catch (error: unknown) {
        console.error("Memory update failed:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update memory.",
        });
    }
}
);

// DELETE: Delete memory
router.delete("/:conversationId/:memoryId", async (req: AuthenticatedRequest, res) => {
    try {
        const conversation = await getOwnedConversation(req);

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found.",
            });
        }

        const memoryId = req.params.memoryId;

        if (typeof memoryId !== "string") {
            return res.status(400).json({
                success: false,
                message: "Invalid memoryId.",
            });
        }

        const deleted = await deleteMemory(
            memoryId,
            conversation.id
        );

        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: "Memory not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Memory deleted successfully.",
        });
    } catch (error: unknown) {
        console.error("Delete memory error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete memory.",
        });
    }
}
);

// GET: Search memories
router.get("/:conversationId/search", async (req: AuthenticatedRequest, res) => {
    try {
        const conversation = await getOwnedConversation(req);

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found.",
            });
        }

        const query = req.query.q;

        if (typeof query !== "string" || !query.trim() || query.length > 500) {
            return res.status(400).json({
                success: false,
                message: "A valid search query is required (maximum 500 characters).",
            });
        }

        const memories = await searchMemories(
            conversation.id,
            query
        );

        return res.status(200).json({
            success: true,
            count: memories.length,
            data: memories,
        });
    } catch (error: unknown) {
        console.error("Memory search failed:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to search memories.",
        });
    }
}
);

export default router;
