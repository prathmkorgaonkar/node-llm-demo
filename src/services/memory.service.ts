
import { AppDataSource } from "../config/data-source.js";
import { Memory } from "../entities/memory.entity.js";
import { Conversation } from "../entities/conversation.entity.js";

const memoryRepository = AppDataSource.getRepository(Memory);
const conversationRepository = AppDataSource.getRepository(Conversation);

// Save a new memory
export async function saveMemory(conversationId: string, content: string): Promise<Memory> {
    const cleanedContent = content.trim();

    if (!cleanedContent) {
        throw new Error("Memory content cannot be empty.");
    }

    const conversation = await conversationRepository.findOne({
        where: { id: conversationId },
    });

    if (!conversation) {
        throw new Error("Conversation not found.");
    }

    // Normalize content to check for duplicates
    const normalizedContent = cleanedContent
        .replace(/\s+/g, " ")
        .toLowerCase();

    // Retrieve existing memories for this conversation
    const existingMemories = await memoryRepository.find({
        where: { conversation: { id: conversationId }, },
    });

    // Check whether this memory already exists
    const duplicate = existingMemories.find(
        (memory) =>
            memory.content
                .replace(/\s+/g, " ")
                .trim()
                .toLowerCase() === normalizedContent
    );

    if (duplicate) {
        return duplicate;
    }

    // Save new memory
    const memory = memoryRepository.create({
        content: cleanedContent,
        conversation,
    });

    return await memoryRepository.save(memory);
}

// Retrieve all memories for a conversation
export async function getMemories(conversationId: string): Promise<Memory[]> {
    return await memoryRepository.find({
        where: {
            conversation: { id: conversationId },
        },
        order: {
            createdAt: "ASC",
        },
    });
}

// Delete a memory
export async function deleteMemory(memoryId: string, conversationId: string): Promise<boolean> {
    const result = await memoryRepository.delete({
        id: memoryId,
        conversation: { id: conversationId },
    });

    return (result.affected ?? 0) > 0;
}

// Update an existing memory
export async function updateMemory(memoryId: string, conversationId: string, content: string): Promise<Memory | null> {
    const cleanedContent = content.trim();

    if (!cleanedContent) {
        throw new Error("Memory content cannot be empty.");
    }

    if (cleanedContent.length > 2000) {
        throw new Error("Memory content cannot exceed 2000 characters.");
    }

    const memory = await memoryRepository.findOne({
        where: {
            id: memoryId,
            conversation: { id: conversationId },
        },
    });

    if (!memory) {
        return null;
    }

    memory.content = cleanedContent;

    return await memoryRepository.save(memory);
}

// Search memories using keywords
export async function searchMemories(conversationId: string, query: string): Promise<Memory[]> {
    const cleanedQuery = query.trim();

    if (!cleanedQuery) {
        return [];
    }

    const keywords = [
        ...new Set(
            cleanedQuery
                .toLowerCase()
                .split(/\s+/)
                .filter((word) => word.length > 2)
        ),
    ];

    if (keywords.length === 0) {
        return [];
    }

    const queryBuilder = memoryRepository
        .createQueryBuilder("memory")
        .innerJoin("memory.conversation", "conversation")
        .where("conversation.id = :conversationId", {
            conversationId,
        });

    const conditions = keywords.map(
        (keyword, index) => {
            queryBuilder.setParameter(`keyword${index}`, `%${keyword}%`);

            return `LOWER(memory.content) LIKE :keyword${index}`;
        }
    );

    queryBuilder.andWhere(
        `(${conditions.join(" OR ")})`
    );

    return await queryBuilder
        .orderBy("memory.createdAt", "DESC")
        .limit(10)
        .getMany();
}