
const concepts: Record<string, string> = {
    "promise.all": `
Promise.all() accepts an iterable of promises and resolves when all
promises fulfill. If any promise rejects, Promise.all() rejects.
It is useful for running independent asynchronous operations concurrently.

Example:
const [users, products] = await Promise.all([
    fetchUsers(),
    fetchProducts(),
]);
`,

    "async/await": `
async/await provides syntax for working with promises.
An async function returns a promise. Await pauses that function until
the awaited promise settles, allowing asynchronous code to read clearly.

Example:
async function getUsers() {
    const users = await fetchUsers();
    return users;
}
`,

    "event loop": `
The Node.js event loop coordinates JavaScript execution and asynchronous
callbacks. It allows Node.js to handle I/O without blocking the main
JavaScript thread while waiting for operations such as network requests.
`,

    "middleware": `
Express middleware functions can inspect or modify requests and responses,
end a request, or pass control to the next middleware using next().
They are commonly used for authentication, logging, and validation.
`,

    "jwt": `
JSON Web Tokens (JWTs) are signed tokens commonly used for authentication.
A server can verify a token's signature and expiry before accepting it.
A signed JWT is not necessarily encrypted, so do not put secrets in its payload.
`,

    "typescript": `
TypeScript adds static type checking to JavaScript. It helps detect many
type-related errors during development and compiles to JavaScript.
Types alone do not validate untrusted runtime input.
`,
};

export function explainJsConcept(concept: string): string {
    const normalized = concept.trim().toLowerCase();

    const explanation = concepts[normalized];

    if (!explanation) {
        return [
            `No predefined explanation exists for "${concept}".`,
            `Supported concepts: ${Object.keys(concepts).join(", ")}.`,
        ].join("\n");
    }

    return explanation.trim();
}
