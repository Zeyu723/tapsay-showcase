import "server-only";
import type { ChatMessage } from "./prompt";

/**
 * Thin adapter over any OpenAI-compatible /chat/completions endpoint.
 * Choosing a provider = setting AI_BASE_URL, AI_MODEL and AI_API_KEY.
 */

export type AiConfig = {
  apiKey: string;
  baseUrl: string;
  model: string;
  timeoutMs: number;
};

/** Null unless all three settings are present; the app then uses templates. */
export function readAiConfig(): AiConfig | null {
  const apiKey = process.env.AI_API_KEY?.trim();
  const baseUrl = process.env.AI_BASE_URL?.trim().replace(/\/+$/, "");
  const model = process.env.AI_MODEL?.trim();
  if (!apiKey || !baseUrl || !model) return null;
  return { apiKey, baseUrl, model, timeoutMs: Number(process.env.AI_TIMEOUT_MS) || 15000 };
}

export type CompletionResult = {
  text: string;
  model: string;
  inputTokens?: number;
  outputTokens?: number;
};

export class AiError extends Error {
  constructor(
    message: string,
    readonly kind: "timeout" | "upstream" | "empty",
    readonly status?: number,
  ) {
    super(message);
  }
}

export async function complete(
  config: AiConfig,
  messages: ChatMessage[],
  opts: { temperature: number; maxTokens: number },
): Promise<CompletionResult> {
  let res: Response;
  try {
    res = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages,
        temperature: opts.temperature,
        max_tokens: opts.maxTokens,
        stream: false,
      }),
      signal: AbortSignal.timeout(config.timeoutMs),
      cache: "no-store",
    });
  } catch (err) {
    const isTimeout = err instanceof DOMException && (err.name === "TimeoutError" || err.name === "AbortError");
    throw new AiError(isTimeout ? "AI request timed out" : "AI request failed", isTimeout ? "timeout" : "upstream");
  }

  if (!res.ok) {
    // Never log the body verbatim: it can echo the prompt, which contains customer text.
    throw new AiError(`AI upstream returned ${res.status}`, "upstream", res.status);
  }

  const data = (await res.json()) as {
    model?: string;
    choices?: { message?: { content?: string } }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new AiError("AI returned empty content", "empty");

  return {
    text,
    model: data.model ?? config.model,
    inputTokens: data.usage?.prompt_tokens,
    outputTokens: data.usage?.completion_tokens,
  };
}
