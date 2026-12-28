import api from "./api";

// Memory entity
export interface Memory {
    id: string;
    content: string;
    source: "manual" | "automatic";
    createdAt: string;
    updatedAt: string;
}

// Save memory request
export interface SaveMemoryPayload {
    content: string;
}

// Memory API response
export interface MemoryResponse {
    success: boolean;
    message?: string;
    data: Memory;
}

// Get and search memories response
export interface MemoriesResponse {
    success: boolean;
    count: number;
    data: Memory[];
}

// Save a memory
export const saveMemory = async (conversationId: string, payload: SaveMemoryPayload): Promise<MemoryResponse> => {
    const response = await api.post<MemoryResponse>(
        `/api/memory/${conversationId}`, payload);

    return response.data;
};

// Get all memories for a conversation
export const getMemories = async (conversationId: string): Promise<MemoriesResponse> => {
    const response = await api.get<MemoriesResponse>(
        `/api/memory/${conversationId}`);

    return response.data;
};

// Update an existing memory
export const updateMemory = async (conversationId: string, memoryId: string, payload: SaveMemoryPayload): Promise<MemoryResponse> => {
    const response = await api.put<MemoryResponse>(
        `/api/memory/${conversationId}/${memoryId}`, payload);

    return response.data;
};

// Delete a memory
export const deleteMemory = async (conversationId: string, memoryId: string): Promise<{ success: boolean; message: string }> => {
    const response = await api.delete(
        `/api/memory/${conversationId}/${memoryId}`);

    return response.data;
};

// Search memories
export const searchMemories = async (conversationId: string, query: string): Promise<MemoriesResponse> => {
    const response = await api.get<MemoriesResponse>(
        `/api/memory/${conversationId}/search`,
        { params: { q: query }, }
    );

    return response.data;
};
