import OpenAI from "openai";

export const DEEPSEEK_BASE_URL =
  process.env.DEEPSEEK_BASE_URL?.trim() || "https://api.deepseek.com";
export const DEEPSEEK_MODEL =
  process.env.DEEPSEEK_MODEL?.trim() || "deepseek-flash";

export function hasServerDeepSeekKey(): boolean {
  return Boolean(process.env.DEEPSEEK_API_KEY?.trim());
}

/**
 * 仅使用服务端托管的 DEEPSEEK_API_KEY，不接受前端透传 Key。
 */
function getClient(timeoutMs = 45_000, maxRetries = 1): OpenAI | null {
  const apiKey = process.env.DEEPSEEK_API_KEY?.trim();
  if (!apiKey) return null;
  return new OpenAI({
    apiKey,
    baseURL: DEEPSEEK_BASE_URL,
    timeout: timeoutMs,
    maxRetries,
  });
}

export function safeParseJson<T>(raw: string): T | null {
  if (!raw) return null;
  let cleaned = raw.trim();
  // Strip markdown ```json ... ``` wrappers if any
  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    cleaned = fenced[1].trim();
  }
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

export interface DeepSeekJsonCallOptions {
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
  maxRetries?: number;
}

export async function callDeepSeekJson<T>({
  systemPrompt,
  userPrompt,
  maxTokens = 4096,
  temperature = 0.2,
  timeoutMs = 45_000,
  maxRetries = 1,
}: DeepSeekJsonCallOptions): Promise<T> {
  const client = getClient(timeoutMs, maxRetries);
  if (!client) {
    throw new Error("SERVER_KEY_MISSING");
  }

  // Note: deepseek-flash allocates reasoning_tokens inside max_tokens, so keep maxTokens generous.
  const completion = await client.chat.completions.create({
    model: DEEPSEEK_MODEL,
    response_format: { type: "json_object" },
    max_tokens: maxTokens,
    temperature,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  });

  const choice = completion.choices[0];
  const content = choice?.message?.content ?? "";
  const parsed = safeParseJson<T>(content);
  if (!parsed) {
    throw new Error(
      `INVALID_JSON_RESPONSE (finish=${choice?.finish_reason ?? "unknown"}, tokens=${completion.usage?.completion_tokens ?? "?"}): ${content.slice(0, 120) || "<empty>"}`
    );
  }
  return parsed;
}
