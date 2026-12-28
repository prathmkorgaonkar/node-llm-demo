import { explainJsConcept } from "./js-concepts.js";
import { analyzeTypeScriptCode } from "./code-analysis.js";
import { searchNodeDocs } from "./node-docs.js";
import { calculate } from "./calculator.js";
import { saveMemory } from "../services/memory.service.js";

// Supported JavaScript concepts
const allowedConcepts: readonly string[] = [
    "Promise.all",
    "async/await",
    "event loop",
    "middleware",
    "JWT",
    "TypeScript",
];

// Supported Node.js modules
const allowedModules: readonly string[] = [
    "fs",
    "path",
    "http",
    "https",
    "crypto",
    "events",
    "stream",
    "url",
    "os",
    "process",
    "buffer",
    "util",
    "timers",
    "worker_threads",
    "child_process",
];

// Safely parse tool arguments
function parseArguments(argumentsJson: string): Record<string, unknown> | null {
    try {
        if (typeof argumentsJson !== "string" || !argumentsJson.trim() || argumentsJson.length > 25000) {
            return null;
        }

        const parsed: unknown = JSON.parse(argumentsJson);

        if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
            return null;
        }

        return parsed as Record<string, unknown>;
    } catch {
        return null;
    }
}

function hasOnlyKeys(args: Record<string, unknown>, allowedKeys: readonly string[]): boolean {
    return Object.keys(args).every((key) => allowedKeys.includes(key));
}

// Execute the requested tool
export async function executeTool(toolName: string, argumentsJson: string, conversationId?: string): Promise<string> {
    const args = parseArguments(argumentsJson);

    if (!args) {
        return "Error: Invalid tool arguments.";
    }

    try {
        switch (toolName) {
            // 1. Explain JavaScript concepts
            case "explain_js_concept": {
                if (!hasOnlyKeys(args, ["concept"])) {
                    return "Error: Unexpected tool arguments.";
                }
                const concept = args.concept;

                if (typeof concept !== "string" || !allowedConcepts.includes(concept)) {
                    return "Error: Invalid JavaScript concept.";
                }

                return explainJsConcept(concept);
            }

            // 2. Analyze TypeScript code
            case "analyze_typescript_code": {
                if (!hasOnlyKeys(args, ["code"])) {
                    return "Error: Unexpected tool arguments.";
                }
                const code = args.code;

                if (typeof code !== "string" || !code.trim() || code.length > 20000) {
                    return "Error: Provide valid TypeScript code up to 20,000 characters.";
                }

                return analyzeTypeScriptCode(code);
            }

            // 3. Search official Node.js documentation
            case "search_node_docs": {
                if (!hasOnlyKeys(args, ["moduleName", "query"])) {
                    return "Error: Unexpected tool arguments.";
                }
                const moduleName = args.moduleName;
                const query = args.query;

                if (typeof moduleName !== "string" || !allowedModules.includes(moduleName)) {
                    return "Error: Unsupported Node.js module.";
                }

                if (typeof query !== "string" || !query.trim() || query.length > 500) {
                    return "Error: Invalid documentation search query.";
                }

                return await searchNodeDocs(moduleName, query);
            }

            // 4. Perform calculations
            case "calculator": {
                if (!hasOnlyKeys(args, ["a", "b", "operation"])) {
                    return "Error: Unexpected tool arguments.";
                }
                return calculate(args);
            }

            // 5. Save long-term memory
            case "save_memory": {
                if (!hasOnlyKeys(args, ["content"])) {
                    return "Error: Unexpected tool arguments.";
                }
                if (!conversationId) {
                    return "Error: Conversation ID is required to save memory.";
                }

                const content = args.content;

                if (
                    typeof content !== "string" ||
                    !content.trim() ||
                    content.length > 2000
                ) {
                    return "Error: Memory content must be between 1 and 2000 characters.";
                }

                const memory = await saveMemory(
                    conversationId,
                    content.trim()
                );

                return JSON.stringify({
                    success: true,
                    memoryId: memory.id,
                    content: memory.content,
                });
            }

            // Unknown tool
            default:
                return `Error: Unknown tool "${toolName}".`;
        }
    } catch (error: unknown) {
        console.error(`Tool execution failed: ${toolName}`, error);

        if (error instanceof Error) {
            return `Error: ${error.message}`;
        }

        return "Error: An unexpected tool execution error occurred.";
    }
}
