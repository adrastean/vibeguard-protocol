# AI/LLM API Security

Never call a metered AI provider from the browser with a private API key. Use a server-side proxy with authentication, bounded requests, and usage controls.

## Server-Side LLM Proxy (TypeScript, Node.js)

Example using the OpenAI chat completions endpoint and a server-selected compatible model. Adapt the request format and token limits to your chosen provider. Read the model and API key from validated server-only configuration.

```ts
type Guard = {
  // Atomically reserve the worst-case request cost against both user and global
  // budgets, including concurrent requests; reject if either budget is exceeded.
  reserve: (userId: string, maxInputBytes: number, maxOutputTokens: number) => Promise<boolean>;
};

export async function generateReply(input: unknown, userId: string, guard: Guard) {
  // userId must come from a verified server-side session, never the request body.
  if (!userId) throw new Error("Authentication required");
  if (typeof input !== "string" || Buffer.byteLength(input, "utf8") > 4_000) {
    throw new Error("Invalid input");
  }

  const key = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL;
  if (!key || !model) throw new Error("AI service unavailable");

  const maxOutputTokens = 256;
  // The guard must use trusted model pricing and include instructions/overhead.
  if (!await guard.reserve(userId, 4_000, maxOutputTokens)) {
    throw new Error("Usage limit reached");
  }

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: "Answer the user's question in plain text." },
        { role: "user", content: input },
      ],
      max_completion_tokens: maxOutputTokens,
    }),
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) throw new Error("AI service unavailable");
  const result = await response.json();
  const output = result?.choices?.[0]?.message?.content;
  if (typeof output !== "string" || output.length > 4_000) {
    throw new Error("Invalid AI response");
  }

  return output; // Render as text, not raw HTML or executable code.
}
```

## Before Deploying

- Authenticate the route, authorize access to the requested task, and apply request-body limits and rate limiting before parsing or dispatching.
- Implement the guard with a durable, atomic budget store using conservative worst-case input-token estimates (or a verified model tokenizer), output-token caps, trusted pricing, and per-user/global limits. Never rely on client counters. Reconcile reservations against trusted usage when known; conservatively retain uncertain charges after timeouts. Configure provider-side quotas or hard spending caps where supported.
- Never send secrets or unrelated private data to the model. Keep user inputs and retrieved content separate from trusted instructions; prompt boundaries alone are not an authorization mechanism.
- Do not execute model-generated HTML, SQL, shell commands, URLs, or tool calls without independent validation and authorization. Require human approval for consequential actions.
- Return sanitized errors, validate structured outputs against schemas, and avoid logging confidential prompts, outputs, or credentials.
