import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const hasServerKey = Boolean(process.env.DEEPSEEK_API_KEY?.trim());
  return NextResponse.json({
    hasServerKey,
    model: "deepseek-chat",
    baseUrl: "https://api.deepseek.com",
  });
}
