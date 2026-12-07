
import * as ts from "typescript";

export function analyzeTypeScriptCode(code: string): string {
    if (!code.trim()) {
        return "Please provide TypeScript code to analyze.";
    }

    if (code.length > 20000) {
        return "Code exceeds the maximum allowed length of 20,000 characters.";
    }

    const result = ts.transpileModule(code, {
        compilerOptions: {
            target: ts.ScriptTarget.ES2022,
            module: ts.ModuleKind.ESNext,
            strict: true,
            skipLibCheck: true,
        },
        fileName: "input.ts",
        reportDiagnostics: true,
    });

    const diagnostics = result.diagnostics ?? [];

    if (diagnostics.length === 0) {
        return [
            "No TypeScript transpilation diagnostics found.",
            "The code was successfully transpiled.",
            "Note: This is not a full TypeScript type check.",
            "It does not verify external imports or runtime behavior.",
        ].join("\n");
    }

    const formattedDiagnostics = diagnostics.map((diagnostic) => {
        const message = ts.flattenDiagnosticMessageText(
            diagnostic.messageText,
            "\n"
        );

        if (diagnostic.file && diagnostic.start !== undefined) {
            const position =
                diagnostic.file.getLineAndCharacterOfPosition(
                    diagnostic.start
                );

            return `TS${diagnostic.code} at line ${
                position.line + 1
            }, column ${position.character + 1}: ${message}`;
        }

        return `TS${diagnostic.code}: ${message}`;
    });

    return [
        "TypeScript diagnostics found:",
        ...formattedDiagnostics,
    ].join("\n");
}
