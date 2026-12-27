import { NextResponse } from "next/server";
import {
  DEEPSEEK_BASE_URL,
  DEEPSEEK_MODEL,
  hasServerDeepSeekKey,
} from "@/lib/ai/deepseek";
import { peekRateLimitStatus } from "@/lib/ai/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const rateLimit = peekRateLimitStatus(req);
  return NextResponse.json({
    hasServerKey: hasServerDeepSeekKey(),
    model: DEEPSEEK_MODEL,
    baseUrl: DEEPSEEK_BASE_URL,
    rateLimit,
  });
}
