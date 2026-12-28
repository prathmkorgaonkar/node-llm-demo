
const ALLOWED_MODULES = [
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
] as const;

type NodeModule = (typeof ALLOWED_MODULES)[number];

interface DocEntry {
    name?: string;
    textRaw?: string;
    displayName?: string;
    desc?: string;
    modules?: DocEntry[];
    methods?: DocEntry[];
    classes?: DocEntry[];
    properties?: DocEntry[];
    functions?: DocEntry[];
    [key: string]: unknown;
}


function htmlToText(html: string): string {
    return html
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
        .replace(/<pre[^>]*>/gi, "\n\n")
        .replace(/<\/pre>/gi, "\n\n")
        .replace(/<code[^>]*>/gi, "`")
        .replace(/<\/code>/gi, "`")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/p>|<\/li>|<\/h[1-6]>/gi, "\n")
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&#39;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/[ \t]+/g, " ")
        .replace(/\n\s+/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}

function collectEntries(value: unknown, results: DocEntry[] = []): DocEntry[] {
    if (Array.isArray(value)) {
        for (const item of value) {
            collectEntries(item, results);
        }
        return results;
    }

    if (typeof value !== "object" || value === null) {
        return results;
    }

    const entry = value as DocEntry;

    if (entry.desc && typeof entry.desc === "string") {
        results.push(entry);
    }

    for (const [key, child] of Object.entries(entry)) {
        if (key === "modules" || key === "methods" || key === "classes" || key === "properties" || key === "functions") {
            collectEntries(child, results);
        }
    }

    return results;
}

export async function searchNodeDocs(moduleName: string, query: string): Promise<string> {
    const normalizedModule = moduleName
        .trim()
        .toLowerCase()
        .replace(/^node:/, "")
        .replace(/^fs\/promises$/, "fs");

    if (!ALLOWED_MODULES.includes(normalizedModule as NodeModule)) {
        return "Unsupported Node.js module. Choose a supported module.";
    }

    if (!query.trim() || query.length > 300) {
        return "Please provide a valid documentation search query.";
    }

    const module = normalizedModule as NodeModule;

    const url = `https://nodejs.org/api/${module}.json`;

    try {
        const response = await fetch(url, {
            signal: AbortSignal.timeout(10000),
        });

        if (!response.ok) {
            return `Node.js documentation request failed: ${response.status}`;
        }

        const documentation: unknown = await response.json();

        const entries = collectEntries(documentation);

        const keywords = query
            .toLowerCase()
            .split(/[^a-z0-9]+/)
            .filter((word) => word.length > 2);

        const matches = entries
            .map((entry) => {
                const title = String(
                    entry.textRaw ??
                    entry.displayName ??
                    entry.name ??
                    "Documentation"
                );

                const description = htmlToText(entry.desc ?? "");

                const normalizedTitle = title.toLowerCase();
                const normalizedDescription = description.toLowerCase();

                const score = keywords.reduce((total, word) => {
                    if (normalizedTitle === word) {
                        return total + 10;
                    }

                    if (normalizedTitle.includes(word)) {
                        return total + 5;
                    }

                    if (normalizedDescription.includes(word)) {
                        return total + 1;
                    }

                    return total;
                }, 0);

                return { title, description, score };
            })
            .filter((entry) => entry.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 5);

        if (matches.length === 0) {
            return `No matching documentation found for "${query}".`;
        }

        const result = matches
            .map((item, index) =>
                `${index + 1}. ${item.title}\n${item.description.slice(0, 1800)}`
            )
            .join("\n\n");

        return [
            `Official Node.js documentation: ${url}`,
            `Module: ${module}`,
            `Search: ${query}`,
            "",
            result,
        ].join("\n");
    } catch (error) {
        console.error("Node docs search failed:", error);

        return "Unable to retrieve official Node.js documentation. Please try again.";
    }
}
