import OpenAI from "openai";
import { saveMemory } from "./memory.service.js";

export async function extractAndSaveMemories(llm: OpenAI, conversationId: string, userMessage: string): Promise<void> {
    try {
        const completion = await llm.chat.completions.create({
            model: process.env.LLM_MODEL!,
            messages: [
                {
                    role: "system",
                    content: `
                            You are a memory extraction assistant.

                            Identify useful, reusable information from the user's message.

                            Extract information such as:
                            - Long-term technical preferences.
                            - Ongoing project details.
                            - Professional skills and technology preferences.
                            - Persistent requirements.

                            Rules:
                            1. Combine related facts into one concise memory.
                            2. Prefer complete, independently understandable memories.
                            3. Do not create multiple memories containing overlapping information.
                            4. Extract only information explicitly stated by the user.
                            5. Ignore ordinary questions and temporary requests.
                            6. Never extract passwords, API keys, tokens or credentials.
                            7. Never extract sensitive personal, health, financial or private information.
                            8. Maximum 2 memories per message.
                            9. If nothing is useful for future conversations, return an empty array.

                            Return only valid JSON:

                            {
                            "memories": [
                                "A concise reusable fact"
                            ]
                            }
                        `
                },
                {
                    role: "user",
                    content: userMessage,
                },
            ],
            response_format: {
                type: "json_object",
            },
            max_tokens: 300,
        });

        const responseContent =
            completion.choices[0]?.message.content;

        if (!responseContent) {
            return;
        }

        const parsedResponse = JSON.parse(responseContent);

        if (!Array.isArray(parsedResponse.memories)) {
            return;
        }

        const memories = parsedResponse.memories
            .filter(
                (item: unknown): item is string =>
                    typeof item === "string" &&
                    item.trim().length > 0 &&
                    item.length <= 2000
            )
            .slice(0, 3);

        for (const content of memories) {
            await saveMemory(conversationId, content, "automatic");
        }

    } catch (error) {
        // Memory extraction must never interrupt normal chat.
        console.error("Automatic memory extraction failed:", error);
    }
}
