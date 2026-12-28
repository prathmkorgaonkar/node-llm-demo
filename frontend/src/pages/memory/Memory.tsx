
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Brain, Plus, Search, Pencil, Trash2, Save, X, } from "lucide-react";
import { getMemories, saveMemory, updateMemory, deleteMemory, searchMemories, type Memory as MemoryItem } from "../../services/memory.service";

function Memory() {
    const navigate = useNavigate();

    const [memories, setMemories] = useState<MemoryItem[]>([]);
    const [conversationId] = useState(() => localStorage.getItem("activeConversationId"));

    const [content, setContent] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [editingMemoryId, setEditingMemoryId] = useState<string | null>(null);
    const [editContent, setEditContent] = useState("");

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadMemories = async () => {
        if (!conversationId) return;

        try {
            setError("");

            const response = await getMemories(conversationId);

            setMemories(response.data);
        } catch (error) {
            console.error("Memory loading failed:", error);
            setError("Unable to load memories.");
        }
    };

    useEffect(() => {
        if (!conversationId) return;

        let cancelled = false;

        const fetchMemories = async () => {
            try {
                const response = await getMemories(conversationId);

                if (!cancelled) {
                    setMemories(response.data);
                }
            } catch (error) {
                if (!cancelled) {
                    console.error("Memory loading failed:", error);
                    setError("Unable to load memories.");
                }
            }
        };

        void fetchMemories();

        return () => {
            cancelled = true;
        };
    }, [conversationId]);

    const handleSaveMemory = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!conversationId || !content.trim() || saving) return;

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            await saveMemory(conversationId, {
                content: content.trim(),
            });

            setContent("");
            setSuccess("Memory saved successfully.");

            await loadMemories();
        } catch (error) {
            console.error("Memory saving failed:", error);
            setError("Unable to save memory.");
        } finally {
            setSaving(false);
        }
    };

    const handleSearch = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!conversationId) return;

        if (!searchQuery.trim()) {
            await loadMemories();
            return;
        }

        try {
            setLoading(true);
            setError("");

            const response = await searchMemories(
                conversationId,
                searchQuery.trim()
            );

            setMemories(response.data);
        } catch (error) {
            console.error("Memory search failed:", error);
            setError("Unable to search memories.");
        } finally {
            setLoading(false);
        }
    };

    const handleEditMemory = (memory: MemoryItem) => {
        setEditingMemoryId(memory.id);
        setEditContent(memory.content);
        setError("");
        setSuccess("");
    };

    const handleUpdateMemory = async (
        e: FormEvent<HTMLFormElement>,
        memoryId: string
    ) => {
        e.preventDefault();

        if (!conversationId || !editContent.trim() || saving) return;

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            await updateMemory(conversationId, memoryId, {
                content: editContent.trim(),
            });

            setEditingMemoryId(null);
            setEditContent("");
            setSuccess("Memory updated successfully.");

            await loadMemories();
        } catch (error) {
            console.error("Memory update failed:", error);
            setError("Unable to update memory.");
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteMemory = async (memoryId: string) => {
        if (!conversationId || saving) return;

        const confirmed = window.confirm(
            "Are you sure you want to delete this memory?"
        );

        if (!confirmed) return;

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            await deleteMemory(conversationId, memoryId);

            setMemories((previous) =>
                previous.filter((memory) => memory.id !== memoryId)
            );

            setSuccess("Memory deleted successfully.");
        } catch (error) {
            console.error("Memory deletion failed:", error);
            setError("Unable to delete memory.");
        } finally {
            setSaving(false);
        }
    };

    if (!conversationId) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-950 p-5 text-white">
                <div className="max-w-md text-center">
                    <Brain size={48} className="mx-auto mb-4 text-blue-400" />

                    <h2 className="text-2xl font-semibold">
                        No Active Conversation
                    </h2>

                    <p className="mt-3 text-slate-400">
                        Start or select a conversation before managing its memories.
                    </p>

                    <button
                        onClick={() => navigate("/chat")}
                        className="mt-6 rounded-lg bg-blue-600 px-5 py-3 hover:bg-blue-700"
                    >
                        Go to Chat
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-950 text-white">
            <header className="border-b border-slate-800 px-6 py-5">
                <div className="mx-auto flex max-w-5xl items-center gap-4">
                    <button
                        onClick={() => navigate("/chat")}
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
                        aria-label="Back to chat"
                    >
                        <ArrowLeft size={20} />
                    </button>

                    <Brain size={28} className="text-blue-400" />

                    <div>
                        <h1 className="text-xl font-semibold">
                            Memory Management
                        </h1>
                        <p className="text-sm text-slate-400">
                            Manage memories saved in this conversation.
                        </p>
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-5xl space-y-6 p-6">
                {error && (
                    <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                        {error}
                    </p>
                )}

                {success && (
                    <p className="rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-400">
                        {success}
                    </p>
                )}

                {/* Add Memory */}
                <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                    <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
                        <Plus size={20} className="text-blue-400" />
                        Add New Memory
                    </h2>

                    <form onSubmit={handleSaveMemory} className="space-y-3">
                        <textarea
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            placeholder="Enter important information to remember..."
                            maxLength={2000}
                            rows={3}
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm text-white outline-none focus:border-blue-500"
                        />

                        <div className="flex items-center justify-between">
                            <span className="text-xs text-slate-500">
                                {content.length}/2000 characters
                            </span>

                            <button
                                type="submit"
                                disabled={saving || !content.trim()}
                                className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
                            >
                                <Save size={16} />
                                {saving ? "Saving..." : "Save Memory"}
                            </button>
                        </div>
                    </form>
                </section>

                {/* Search */}
                <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                    <h2 className="mb-4 text-lg font-semibold">
                        Saved Memories
                    </h2>

                    <form onSubmit={handleSearch} className="flex gap-2">
                        <div className="flex flex-1 items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-3">
                            <Search size={18} className="text-slate-500" />

                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) =>
                                    setSearchQuery(e.target.value)
                                }
                                placeholder="Search memories..."
                                className="w-full bg-transparent py-3 text-sm outline-none"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="rounded-lg bg-slate-700 px-4 text-sm hover:bg-slate-600 disabled:opacity-50"
                        >
                            Search
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setSearchQuery("");
                                void loadMemories();
                            }}
                            className="rounded-lg border border-slate-700 px-3 text-sm hover:bg-slate-800"
                        >
                            Clear
                        </button>
                    </form>

                    <div className="mt-5 space-y-3">
                        {loading ? (
                            <p className="py-6 text-center text-sm text-slate-400">
                                Loading memories...
                            </p>
                        ) : memories.length === 0 ? (
                            <p className="py-8 text-center text-sm text-slate-500">
                                No memories found.
                            </p>
                        ) : (
                            memories.map((memory) => (
                                <div
                                    key={memory.id}
                                    className="rounded-lg border border-slate-800 bg-slate-950 p-4"
                                >
                                    {editingMemoryId === memory.id ? (
                                        <form
                                            onSubmit={(e) =>
                                                handleUpdateMemory(e, memory.id)
                                            }
                                            className="space-y-3"
                                        >
                                            <textarea
                                                value={editContent}
                                                onChange={(e) =>
                                                    setEditContent(e.target.value)
                                                }
                                                maxLength={2000}
                                                rows={3}
                                                className="w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-sm outline-none focus:border-blue-500"
                                            />

                                            <div className="flex justify-end gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setEditingMemoryId(null);
                                                        setEditContent("");
                                                    }}
                                                    className="flex items-center gap-1 rounded-lg px-3 py-2 text-xs text-slate-400 hover:bg-slate-800"
                                                >
                                                    <X size={14} />
                                                    Cancel
                                                </button>

                                                <button
                                                    type="submit"
                                                    disabled={saving || !editContent.trim()}
                                                    className="flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-xs hover:bg-blue-700 disabled:opacity-50"
                                                >
                                                    <Save size={14} />
                                                    Save Changes
                                                </button>
                                            </div>
                                        </form>
                                    ) : (
                                        <>
                                            <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-200">
                                                {memory.content}
                                            </p>

                                            {/* Memory Source Badge */}
                                            <div className="mt-3">
                                                <span
                                                    className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${memory.source === "automatic"
                                                            ? "bg-green-500/10 text-green-400"
                                                            : "bg-blue-500/10 text-blue-400"
                                                        }`}
                                                >
                                                    {memory.source === "automatic" ? "Automatic" : "Manual"}
                                                </span>
                                            </div>

                                            <div className="mt-3 flex justify-between border-t border-slate-800 pt-3">
                                                <span className="text-xs text-slate-500">
                                                    {new Date(
                                                        memory.createdAt
                                                    ).toLocaleString()}
                                                </span>

                                                <div className="flex gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleEditMemory(memory)
                                                        }
                                                        disabled={saving}
                                                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-blue-400 disabled:opacity-50"
                                                        title="Edit memory"
                                                    >
                                                        <Pencil size={16} />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleDeleteMemory(memory.id)
                                                        }
                                                        disabled={saving}
                                                        className="rounded-lg p-2 text-slate-400 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
                                                        title="Delete memory"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                </section>
            </main>
        </div>
    );
}

export default Memory;
