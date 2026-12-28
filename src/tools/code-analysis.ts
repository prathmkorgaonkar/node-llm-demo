import * as ts from "typescript";

export function analyzeTypeScriptCode(code: string): string {
    if (!code.trim()) {
        return "Please provide TypeScript code to analyze.";
    }

    if (code.length > 20000) {
        return "Code exceeds the maximum allowed length of 20,000 characters.";
    }

    const fileName = ts.sys.resolvePath("input.ts");

    const normalizeFilePath = (value: string): string =>
        value.replace(/\\/g, "/").toLowerCase();

    const compilerOptions: ts.CompilerOptions = {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.ESNext,
        moduleResolution: ts.ModuleResolutionKind.Bundler,
        strict: true,
        skipLibCheck: true,
        noEmit: true,
    };

    const host = ts.createCompilerHost(compilerOptions);
    const originalGetSourceFile = host.getSourceFile.bind(host);

    host.getSourceFile = (requestedFileName, languageVersion, onError, shouldCreateNewSourceFile) => {
        if (normalizeFilePath(requestedFileName) === normalizeFilePath(fileName)) {
            return ts.createSourceFile(
                fileName,
                code,
                languageVersion,
                true
            );
        }

        return originalGetSourceFile(
            requestedFileName,
            languageVersion,
            onError,
            shouldCreateNewSourceFile
        );
    };

    const program = ts.createProgram({
        rootNames: [fileName],
        options: compilerOptions,
        host,
    });

    const diagnostics = ts.getPreEmitDiagnostics(program);

    if (diagnostics.length === 0) {
        return [
            "No TypeScript errors found.",
            "Syntax and semantic type checking completed successfully.",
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

            return `TS${diagnostic.code} at line ${position.line + 1
                }, column ${position.character + 1}: ${message}`;
        }

        return `TS${diagnostic.code}: ${message}`;
    });

    return [
        "TypeScript diagnostics found:",
        ...formattedDiagnostics,
    ].join("\n");
}
