
import api from "./api";

// Create conversation response
export interface ConversationResponse {
    conversationId: string;
    message: string;
}

// Send message request
export interface ChatPayload {
    message: string;
    conversationId?: string;
}

// Send message response
export interface ChatResponse {
    conversationId: string;
    reply: string;
    messageCount: number;
    usage: {
        prompt_tokens: number;
        completion_tokens: number;
        total_tokens: number;
        cost: number;
        is_byok: boolean;
    };
}

// Individual message
export interface ChatMessage {
    id: string;
    role: "user" | "assistant";
    content: string;
    createdAt: string;
    updatedAt: string;
}

// Conversation history response
export interface ConversationHistoryResponse {
    conversationId: string;
    title: string;
    messages: ChatMessage[];
}

export interface Conversation {
    id: string;
    title: string;
    createdAt: string;
}

export interface ConversationsResponse {
    conversations: Conversation[];
}

// Edit message request
export interface EditChatMessagePayload {
    message: string;
}

// Edit message response
export interface EditChatMessageResponse {
    conversationId: string;
    messageId: string;
    reply: string;
    assistantMessage: ChatMessage;
    message: string;
}

// Create new conversation
export const createConversation = async (): Promise<ConversationResponse> => {
    const response = await api.post<ConversationResponse>("/api/chat/new");
    return response.data;
};

// Send chat message with cancellation support
export const sendChatMessage = async (payload: ChatPayload, signal?: AbortSignal): Promise<ChatResponse> => {
    const response = await api.post<ChatResponse>(
        "/api/chat", payload, { signal });

    return response.data;
};

// Edit user message and regenerate AI response
export const editChatMessage = async (conversationId: string, messageId: string, payload: EditChatMessagePayload): Promise<EditChatMessageResponse> => {
    const response = await api.put<EditChatMessageResponse>(
        `/api/chat/${conversationId}/messages/${messageId}`,
        payload
    );

    return response.data;
};

// Get conversation history
export const getConversationHistory = async (conversationId: string): Promise<ConversationHistoryResponse> => {
    const response = await api.get<ConversationHistoryResponse>(
        `/api/chat/${conversationId}/history`
    );

    return response.data;
};

// Get all conversations for authenticated user
export const getConversations = async (): Promise<ConversationsResponse> => {
    const response = await api.get<ConversationsResponse>("/api/chat");
    return response.data;
};

// Delete conversation
export const deleteConversation = async (conversationId: string): Promise<{ message: string }> => {
    const response = await api.delete<{ message: string }>(
        `/api/chat/${conversationId}`
    );

    return response.data;
};
