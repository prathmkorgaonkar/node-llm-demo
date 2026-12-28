
import assert from "node:assert/strict";
import OpenAI from "openai";

import { runAgent } from "./services/agent.service.js";

async function testParallelTools() {
    let completionCount = 0;

    const mockLlm = {
        chat: {
            completions: {
                create: async () => {
                    completionCount++;

                    // First response: request two independent tools.
                    if (completionCount === 1) {
                        return {
                            choices: [
                                {
                                    message: {
                                        role: "assistant",
                                        content: null,
                                        tool_calls: [
                                            {
                                                id: "call_calculator",
                                                type: "function",
                                                function: {
                                                    name: "calculator",
                                                    arguments: JSON.stringify({
                                                        a: 125,
                                                        b: 8,
                                                        operation: "multiply",
                                                    }),
                                                },
                                            },
                                            {
                                                id: "call_explanation",
                                                type: "function",
                                                function: {
                                                    name: "explain_js_concept",
                                                    arguments: JSON.stringify({
                                                        concept: "event loop",
                                                    }),
                                                },
                                            },
                                        ],
                                    },
                                },
                            ],
                        };
                    }

                    // Second response: final answer.
                    return {
                        choices: [
                            {
                                message: {
                                    role: "assistant",
                                    content: "Both tools executed successfully.",
                                    tool_calls: null,
                                },
                            },
                        ],
                    };
                },
            },
        },
    } as unknown as OpenAI;

    const result = await runAgent(
        mockLlm,
        "Calculate 125 multiplied by 8 and explain the event loop.",
        []
    );

    assert.equal(completionCount, 2);

    assert.equal(result.toolExecutions.length, 2);

    assert.equal(result.toolExecutions[0]?.tool, "calculator");
    assert.equal(result.toolExecutions[0]?.result, "1000");

    assert.equal(
        result.toolExecutions[1]?.tool,
        "explain_js_concept"
    );

    assert.ok(result.toolExecutions[1]?.result.length > 0);

    assert.equal(result.toolExecutions[0]?.cached, false);
    assert.equal(result.toolExecutions[1]?.cached, false);

    assert.equal(
        result.reply,
        "Both tools executed successfully."
    );

    console.log("PASS: Both tools executed successfully.");
    console.log("PASS: Calculator returned 1000.");
    console.log("PASS: Event loop explanation returned.");
    console.log("PASS: Tool execution order preserved.");
    console.log("PASS: No OpenRouter API request was made.");
}

testParallelTools().catch((error: unknown) => {
    console.error("TEST FAILED:", error);
    process.exitCode = 1;
});
