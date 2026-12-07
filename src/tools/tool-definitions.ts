
import OpenAI from "openai";

export const toolDefinitions: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  // 1. JavaScript concept explanation
  {
    type: "function",
    function: {
      name: "explain_js_concept",
      description:
        "Look up a predefined explanation of a supported JavaScript or Node.js concept.",
      parameters: {
        type: "object",
        properties: {
          concept: {
            type: "string",
            enum: [
              "Promise.all",
              "async/await",
              "event loop",
              "middleware",
              "JWT",
              "TypeScript",
            ],
            description: "The concept to explain.",
          },
        },
        required: ["concept"],
        additionalProperties: false,
      },
    },
  },

  // 2. TypeScript code analysis
  {
    type: "function",
    function: {
      name: "analyze_typescript_code",
      description:
        "Analyze TypeScript syntax and transpilation diagnostics. This tool does not perform full semantic type checking.",
      parameters: {
        type: "object",
        properties: {
          code: {
            type: "string",
            description: "TypeScript source code to analyze.",
          },
        },
        required: ["code"],
        additionalProperties: false,
      },
    },
  },

  // 3. Node.js documentation search
  {
    type: "function",
    function: {
      name: "search_node_docs",
      description:
        "Search official Node.js documentation for a specific module and programming topic.",
      parameters: {
        type: "object",
        properties: {
          moduleName: {
            type: "string",
            enum: [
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
            ],
            description: "Node.js module to search.",
          },
          query: {
            type: "string",
            description: "Topic or API to search for.",
          },
        },
        required: ["moduleName", "query"],
        additionalProperties: false,
      },
    },
  },

  // 4. Calculator
  {
    type: "function",
    function: {
      name: "calculator",
      description:
        "Perform mathematical calculations including addition, subtraction, multiplication and division.",
      parameters: {
        type: "object",
        properties: {
          a: {
            type: "number",
            description: "First number.",
          },
          b: {
            type: "number",
            description: "Second number.",
          },
          operation: {
            type: "string",
            enum: ["add", "subtract", "multiply", "divide"],
            description: "Mathematical operation.",
          },
        },
        required: ["a", "b", "operation"],
        additionalProperties: false,
      },
    },
  },


  // 5. Save long-term memory
  {
    type: "function",
    function: {
      name: "save_memory",
      description:
        "Save useful, durable, non-sensitive information from the user's conversation for future reference. Save explicitly stated project details, technology choices, and stable preferences. Do not save temporary information, guesses, passwords, API keys, credentials, financial details, health information, or other sensitive personal information. Avoid saving duplicate memories.",
      parameters: {
        type: "object",
        properties: {
          content: {
            type: "string",
            description:
              "A concise, factual memory containing information explicitly provided by the user.",
          },
        },
        required: ["content"],
        additionalProperties: false,
      },
    },
  },

];
