
import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import { LogOut, Plus, Send, Trash2, Brain } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { useAuth } from "../../context/AuthContext";
import { createConversation, deleteConversation, editChatMessage, getConversationHistory, getConversations, sendChatMessage, type ChatMessage, type Conversation } from "../../services/chat.service";
import remarkGfm from "remark-gfm";
import { Link } from "react-router-dom";

export default function Chat() {
    const { user, logout } = useAuth();

    const [conversationId, setConversationId] = useState<string | null>(
        () => localStorage.getItem("activeConversationId")
    );
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const skipHistoryLoadIds = useRef(new Set<string>());
    const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
    const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
    const [editedMessage, setEditedMessage] = useState("");
    const abortControllerRef = useRef<AbortController | null>(null);

    useEffect(() => {
        if (!conversationId) return;

        if (skipHistoryLoadIds.current.has(conversationId)) {
            return;
        }

        let cancelled = false;

        const loadHistory = async () => {
            try {
                setLoading(true);

                const response = await getConversationHistory(conversationId);

                if (!cancelled) {
                    // setMessages([...response.messages].reverse());
                    setMessages(response.messages);
                }
            } catch {
                if (!cancelled) {
                    setError("Unable to load conversation history.");
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        loadHistory();

        return () => {
            cancelled = true;
        };
    }, [conversationId]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth",
        });
    }, [messages, loading]);

    useEffect(() => {
        let cancelled = false;

        const fetchConversations = async () => {
            try {
                const response = await getConversations();

                if (!cancelled) {
                    setConversations(response.conversations);
                }
            } catch (error) {
                if (!cancelled) {
                    console.error("Failed to load conversations:", error);
                }
            }
        };

        fetchConversations();

        return () => {
            cancelled = true;
        };
    }, []);

    const handleSelectConversation = (conversationId: string) => {
        setConversationId(conversationId);
        localStorage.setItem("activeConversationId", conversationId);
        setMessages([]);
        setError("");
    };

    const handleNewChat = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await createConversation();

            skipHistoryLoadIds.current.add(response.conversationId);

            setConversationId(response.conversationId);
            localStorage.setItem(
                "activeConversationId",
                response.conversationId
            );

            setMessages([]);
            setInput("");

            const listResponse = await getConversations();
            setConversations(listResponse.conversations);
        } catch {
            setError("Unable to create a new conversation.");
        } finally {
            setLoading(false);
        }
    };

    const handleSendMessage = async (e: SyntheticEvent<HTMLFormElement>) => {
        e.preventDefault();

        const message = input.trim();

        if (!message || loading) return;

        const controller = new AbortController();
        abortControllerRef.current = controller;

        setLoading(true);
        setError("");
        setInput("");

        let activeConversationId = conversationId;

        try {
            if (!activeConversationId) {
                const conversation = await createConversation();

                activeConversationId = conversation.conversationId;

                skipHistoryLoadIds.current.add(activeConversationId);

                setConversationId(activeConversationId);

                localStorage.setItem(
                    "activeConversationId",
                    activeConversationId
                );
            }

            const now = new Date().toISOString();

            const userMessage: ChatMessage = {
                id: crypto.randomUUID(),
                role: "user",
                content: message,
                createdAt: now,
                updatedAt: now,
            };

            setMessages((previous) => [...previous, userMessage]);

            const response = await sendChatMessage(
                {
                    message,
                    conversationId: activeConversationId,
                },
                controller.signal
            );

            if (controller.signal.aborted) return;

            const assistantMessage: ChatMessage = {
                id: crypto.randomUUID(),
                role: "assistant",
                content: response.reply,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            };

            setMessages((previous) => [...previous, assistantMessage]);

            skipHistoryLoadIds.current.delete(activeConversationId);

            const listResponse = await getConversations();
            setConversations(listResponse.conversations);

        } catch (error) {
            if (
                error instanceof Error &&
                error.name === "CanceledError"
            ) {
                console.log("AI response cancelled by user.");
                return;
            }

            console.error("Chat request failed:", error);
            setError("Unable to send message. Please try again.");
            setInput(message);

        } finally {
            if (abortControllerRef.current === controller) {
                abortControllerRef.current = null;
                setLoading(false);
            }
        }
    };

    const handleRegenerateResponse = async (assistantMessageId: string) => {
        if (loading || !conversationId) return;

        const assistantIndex = messages.findIndex(
            (message) => message.id === assistantMessageId
        );

        if (assistantIndex === -1) return;

        // Find the user question immediately before this answer.
        let userIndex = assistantIndex - 1;

        while (userIndex >= 0 && messages[userIndex].role !== "user") {
            userIndex--;
        }

        if (userIndex < 0) return;

        const userQuestion = messages[userIndex].content;

        setLoading(true);
        setError("");

        try {
            const response = await sendChatMessage({
                message: userQuestion,
                conversationId,
            });

            const regeneratedMessage: ChatMessage = {
                id: crypto.randomUUID(),
                role: "assistant",
                content: response.reply,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            };

            setMessages((previous) =>
                previous.map((message) =>
                    message.id === assistantMessageId
                        ? regeneratedMessage
                        : message
                )
            );
        } catch (error) {
            console.error("Regenerate failed:", error);
            setError("Unable to regenerate response. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const handleEditMessage = (messageId: string, content: string) => {
        setEditingMessageId(messageId);
        setEditedMessage(content);
    };

    const handleCancelEdit = () => {
        setEditingMessageId(null);
        setEditedMessage("");
    };

    const handleSaveEditedMessage = async (messageId: string, e: SyntheticEvent<HTMLFormElement>) => {
        e.preventDefault();

        const updatedContent = editedMessage.trim();

        if (!updatedContent || loading || !conversationId) return;

        setLoading(true);
        setError("");

        try {
            const response = await editChatMessage(
                conversationId,
                messageId,
                { message: updatedContent }
            );

            const now = new Date().toISOString();

            const updatedMessages = messages.map((item) =>
                item.id === messageId
                    ? {
                        ...item,
                        content: updatedContent,
                        updatedAt: now,
                    }
                    : item
            );

            const editedIndex = updatedMessages.findIndex(
                (item) => item.id === messageId
            );

            const finalMessages = [
                ...updatedMessages.slice(0, editedIndex + 1),
                response.assistantMessage,
            ];

            setMessages(finalMessages);

            setEditingMessageId(null);
            setEditedMessage("");

            // Refresh sidebar to reflect updated conversation title.
            const listResponse = await getConversations();
            setConversations(listResponse.conversations);

        } catch (error) {
            console.error("Edit and resend failed:", error);
            setError("Unable to update message. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteConversation = async (id: string) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this conversation?"
        );

        if (!confirmed) return;

        try {
            await deleteConversation(id);

            setConversations((previous) =>
                previous.filter((conversation) => conversation.id !== id)
            );

            if (conversationId === id) {
                setConversationId(null);
                setMessages([]);
                localStorage.removeItem("activeConversationId");
            }
        } catch (error) {
            console.error("Failed to delete conversation:", error);
            setError("Unable to delete conversation.");
        }
    };

    const handleCopyResponse = async (messageId: string, content: string) => {
        try {
            await navigator.clipboard.writeText(content);
            setCopiedMessageId(messageId);

            setTimeout(() => {
                setCopiedMessageId(null);
            }, 2000);
        } catch (error) {
            console.error("Failed to copy response:", error);
        }
    };

    const handleStopGenerating = () => {
        abortControllerRef.current?.abort();
        abortControllerRef.current = null;
        setLoading(false);
    };

    return (
        <div className="flex h-screen bg-slate-950 text-white">

            {/* Sidebar */}
            <aside className="flex w-72 shrink-0 flex-col border-r border-slate-800 bg-slate-900 p-4">

                <button
                    onClick={handleNewChat}
                    className="flex items-center gap-2 rounded-lg border border-slate-700 p-3 hover:bg-slate-800 disabled:opacity-50"
                >
                    <Plus size={18} />
                    New Chat
                </button>
                <Link
                    to="/memory"
                    className="mt-3 flex items-center gap-2 rounded-lg border border-slate-700 p-3 text-slate-300 transition hover:bg-slate-800 hover:text-white"
                >
                    <Brain size={18} />
                    Memory
                </Link>

                <div className="mt-6 flex-1 overflow-y-auto">
                    <h3 className="mb-3 text-xs font-semibold uppercase text-slate-500">
                        Recent Conversations
                    </h3>

                    {conversations.length === 0 && (
                        <p className="text-sm text-slate-500">
                            No conversations yet.
                        </p>
                    )}

                    <div className="space-y-2">
                        {conversations.map((conversation) => (
                            <div
                                key={conversation.id}
                                className={`group flex items-center gap-2 rounded-lg px-3 py-2 ${conversationId === conversation.id
                                    ? "bg-slate-700"
                                    : "hover:bg-slate-800"
                                    }`}
                            >
                                <button
                                    onClick={() =>
                                        handleSelectConversation(conversation.id)
                                    }
                                    className="min-w-0 flex-1 truncate text-left text-sm text-slate-300"
                                >
                                    {conversation.title}
                                </button>

                                <button
                                    onClick={() =>
                                        handleDeleteConversation(conversation.id)
                                    }
                                    title="Delete conversation"
                                    className="shrink-0 rounded p-1 text-slate-500 opacity-0 transition hover:bg-red-500/10 hover:text-red-400 group-hover:opacity-100"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="mt-auto border-t border-slate-800 pt-4">
                    <p className="mb-3 truncate text-sm text-slate-400">
                        {user?.email}
                    </p>

                    <button
                        onClick={logout}
                        className="flex w-full items-center gap-2 rounded-lg p-3 text-sm text-red-400 hover:bg-slate-800"
                    >
                        <LogOut size={18} />
                        Logout
                    </button>
                </div>
            </aside>

            {/* Main Chat */}
            <main className="flex min-w-0 flex-1 flex-col">

                <header className="border-b border-slate-800 p-5">
                    <h1 className="text-xl font-semibold">AI Agent</h1>
                    <p className="text-sm text-slate-400">
                        Your personal AI assistant
                    </p>
                </header>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-5">
                    {messages.length === 0 ? (
                        <div className="flex h-full items-center justify-center text-center">
                            <div>
                                <h2 className="text-3xl font-bold">
                                    How can I help you today?
                                </h2>
                                <p className="mt-3 text-slate-400">
                                    Start a conversation with your AI Agent.
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="mx-auto max-w-4xl space-y-6">
                            {messages.map((message) => (
                                <div
                                    key={message.id}
                                    className={`flex ${message.role === "user"
                                        ? "justify-end"
                                        : "justify-start"
                                        }`}
                                >
                                    <div
                                        className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-5 py-4 text-sm leading-7 ${message.role === "user"
                                            ? "bg-blue-600 text-white"
                                            : "border border-slate-800 bg-slate-900 text-slate-200"
                                            }`}
                                    >
                                        {message.role === "user" ? (
                                            editingMessageId === message.id ? (
                                                <form
                                                    onSubmit={(e) =>
                                                        handleSaveEditedMessage(message.id, e)
                                                    }
                                                    className="space-y-3"
                                                >
                                                    <textarea
                                                        value={editedMessage}
                                                        onChange={(e) =>
                                                            setEditedMessage(e.target.value)
                                                        }
                                                        rows={3}
                                                        className="w-full resize-y rounded-lg border border-blue-400 bg-blue-700 p-3 text-white outline-none focus:ring-2 focus:ring-blue-300"
                                                    />

                                                    <div className="flex justify-end gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={handleCancelEdit}
                                                            className="rounded-lg px-3 py-1.5 text-xs hover:bg-blue-700"
                                                        >
                                                            Cancel
                                                        </button>

                                                        <button
                                                            type="submit"
                                                            disabled={loading || !editedMessage.trim()}
                                                            className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-blue-600 disabled:opacity-50"
                                                        >
                                                            {loading ? "Sending..." : "Save & Resend"}
                                                        </button>
                                                    </div>
                                                </form>
                                            ) : (
                                                <>
                                                    <p className="whitespace-pre-wrap break-words">
                                                        {message.content}
                                                    </p>

                                                    <div className="mt-3 flex justify-end border-t border-blue-400/40 pt-2">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleEditMessage(
                                                                    message.id,
                                                                    message.content
                                                                )
                                                            }
                                                            disabled={loading}
                                                            className="rounded-lg px-3 py-1.5 text-xs text-blue-100 hover:bg-blue-700 disabled:opacity-50"
                                                        >
                                                            Edit
                                                        </button>
                                                    </div>
                                                </>
                                            )
                                        ) : (
                                            <>
                                                <div className="
                        max-w-none break-words
                        [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:mb-3
                        [&_h2]:text-xl [&_h2]:font-bold [&_h2]:mb-3
                        [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:mb-2
                        [&_p]:mb-4 [&_p]:leading-7
                        [&_strong]:font-bold
                        [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4
                        [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4
                        [&_li]:mb-2
                        [&_blockquote]:border-l-4
                        [&_blockquote]:border-blue-500
                        [&_blockquote]:pl-4 [&_blockquote]:italic
                        [&_pre]:overflow-x-auto [&_pre]:rounded-lg
                        [&_pre]:bg-slate-950 [&_pre]:p-4 [&_pre]:mb-4
                        [&_code]:rounded [&_code]:bg-slate-800
                        [&_code]:px-1 [&_code]:py-0.5
                        [&_table]:w-full [&_table]:border-collapse
                        [&_th]:border [&_th]:border-slate-600
                        [&_th]:bg-slate-800 [&_th]:p-2
                        [&_td]:border [&_td]:border-slate-600
                        [&_td]:p-2
                        [&_a]:text-blue-400 [&_a]:underline
                    ">
                                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                                        {message.content}
                                                    </ReactMarkdown>
                                                </div>

                                                <div className="mt-3 flex justify-end gap-2 border-t border-slate-700 pt-2">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleCopyResponse(
                                                                message.id,
                                                                message.content
                                                            )
                                                        }
                                                        disabled={loading}
                                                        className="rounded-lg px-3 py-1.5 text-xs text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-50"
                                                    >
                                                        {copiedMessageId === message.id
                                                            ? "Copied!"
                                                            : "Copy"}
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleRegenerateResponse(message.id)
                                                        }
                                                        disabled={loading}
                                                        className="rounded-lg px-3 py-1.5 text-xs text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-50"
                                                    >
                                                        ↻ Regenerate
                                                    </button>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>
                            ))}
                            <div ref={messagesEndRef} />

                            {loading && (
                                <div className="flex items-center gap-3">
                                    <p className="text-sm text-slate-400">
                                        AI Agent is thinking...
                                    </p>

                                    <button
                                        type="button"
                                        onClick={handleStopGenerating}
                                        className="rounded-lg border border-red-500/40 px-3 py-1.5 text-xs text-red-400 transition hover:bg-red-500/10"
                                    >
                                        Stop Generating
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {error && (
                    <p className="px-5 pb-2 text-center text-sm text-red-400">
                        {error}
                    </p>
                )}

                {/* Message Input */}
                <div className="mx-auto w-full max-w-4xl p-5">
                    <form
                        onSubmit={handleSendMessage}
                        className="flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-900 p-3"
                    >
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Message your AI Agent..."
                            disabled={loading}
                            className="flex-1 bg-transparent px-2 py-2 text-white outline-none placeholder:text-slate-500"
                        />

                        <button
                            type="submit"
                            disabled={loading || !input.trim()}
                            className="rounded-lg bg-blue-600 p-3 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                            aria-label="Send message"
                        >
                            <Send size={18} />
                        </button>
                    </form>
                </div>
            </main>
        </div>
    );
}
