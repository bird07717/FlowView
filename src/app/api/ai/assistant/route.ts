import { NextResponse } from "next/server";
import { callDeepSeekJson, DEEPSEEK_MODEL, hasServerDeepSeekKey } from "@/lib/deepseek";
import { runLocalAssistant } from "@/lib/local-audit-fallback";
import { checkAndConsumeRateLimit, clampInputText } from "@/lib/rate-limit";
import type { GuardrailRule, Project, ProjectVersion } from "@/types/flowview";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

interface RawAssistantResponse {
  intent?: "edit" | "query";
  reply?: string;
  appliedSummary?: string;
  patchedVersion?: Partial<ProjectVersion>;
  addedRules?: Array<{
    label?: string;
    type?: GuardrailRule["type"];
    description?: string;
    keywords?: string[];
    sourceRef?: string;
  }>;
  citations?: Array<{ title?: string; quote?: string }>;
}

const ASSISTANT_SYSTEM_PROMPT = `你是 FlowView 交付工作台的 AI 副驾助手，同时支持两种意图（可一句话同时完成改稿与加规则），必须返回合法 JSON 对象。

意图判断：
1. intent = "edit"：用户要求改写、润色、脱敏、删价格、改口吻、新增禁提规则、切换 A4 横向、把配件/金额补入报价单等。
   - 在 patchedVersion 中**仅返回需要修改的字段**（可选字段：docHeaderBrand, docTitle, docSubtitle, introText, footerNote, printOrientation, sections, quoteItems, wechatReplyDraft）。
   - 若用户提出新的禁提词或约束，同时在 addedRules 返回新增规则对象。
   - appliedSummary 用一句话概括改动点。
2. intent = "query"：用户向项目原始物料提问（如“去年照片有什么问题”“6.8万包差旅吗”“配件几点提的”）。
   - 严格基于传入的 materials 事实作答，**严禁编造物料中不存在的数据**；若未提及，明确回答“现有物料中尚未确认，属于待补缺口”。
   - citations 返回引用的物料标题与精确原话摘录。

必须返回如下 JSON 结构：
{
  "intent": "edit" | "query",
  "reply": "给用户的中文回复说明",
  "appliedSummary": "仅 edit 时填写，简短修改摘要",
  "patchedVersion": { ...仅需要更新的字段... },
  "addedRules": [
    { "label": "规则短名", "type": "custom_semantic", "description": "规则描述", "keywords": ["禁词"], "sourceRef": "用户指令新增" }
  ],
  "citations": [
    { "title": "物料标题", "quote": "原话摘录" }
  ]
}`;

export async function POST(req: Request) {
  let body: { message?: string; project?: Project; version?: ProjectVersion };
  try {
    body = (await req.json()) as {
      message?: string;
      project?: Project;
      version?: ProjectVersion;
    };
  } catch {
    return NextResponse.json({ error: "请求 JSON 格式无效" }, { status: 400 });
  }

  const message = clampInputText(body.message?.trim(), 2000);
  const project = body.project;
  const version = body.version;
  if (!message || !project || !version) {
    return NextResponse.json({ error: "缺少必要参数" }, { status: 400 });
  }

  const rateLimit = checkAndConsumeRateLimit(req);
  if (!rateLimit.allowed) {
    const fallback = runLocalAssistant(message, project, version);
    return NextResponse.json(
      {
        engine: "local_fallback",
        model: DEEPSEEK_MODEL,
        rateLimited: true,
        error: rateLimit.reason,
        rateLimit,
        ...fallback,
      },
      { status: 429 }
    );
  }

  if (!hasServerDeepSeekKey()) {
    const fallback = runLocalAssistant(message, project, version);
    return NextResponse.json({
      engine: "local_fallback",
      model: DEEPSEEK_MODEL,
      rateLimit,
      ...fallback,
    });
  }

  const userPrompt = JSON.stringify(
    {
      userMessage: message,
      activeVersion: {
        name: version.name,
        role: version.role,
        notes: clampInputText(version.notes, 600),
        docHeaderBrand: version.docHeaderBrand,
        docTitle: version.docTitle,
        docSubtitle: version.docSubtitle,
        introText: clampInputText(version.introText, 1200),
        sections: version.sections.map((s) => ({
          id: s.id,
          heading: s.heading,
          body: clampInputText(s.body, 1200),
        })),
        quoteItems: version.quoteItems,
        footerNote: clampInputText(version.footerNote, 600),
        printOrientation: version.printOrientation,
        activeRules: version.rules.filter((r) => r.enabled).map((r) => r.label),
      },
      materials: project.materials.slice(0, 8).map((m) => ({
        title: m.title,
        timestamp: m.timestamp,
        content: clampInputText(m.content, 1000),
      })),
    },
    null,
    2
  );

  try {
    const raw = await callDeepSeekJson<RawAssistantResponse>({
      systemPrompt: ASSISTANT_SYSTEM_PROMPT,
      userPrompt,
      maxTokens: 4096,
      temperature: 0.25,
    });

    const addedRules: GuardrailRule[] = (
      Array.isArray(raw.addedRules) ? raw.addedRules : []
    )
      .filter((r) => r.label && r.description)
      .map((r, idx) => ({
        id: `ai-rule-${Date.now().toString(36)}-${idx}`,
        label: r.label!,
        type: r.type ?? "custom_semantic",
        enabled: true,
        description: r.description!,
        keywords: Array.isArray(r.keywords) ? r.keywords : undefined,
        sourceRef: r.sourceRef || "助手对话指令新增",
      }));

    const citations = (Array.isArray(raw.citations) ? raw.citations : [])
      .filter((c) => c.title && c.quote)
      .map((c) => ({ title: c.title!, quote: c.quote! }));

    return NextResponse.json({
      engine: "deepseek",
      model: DEEPSEEK_MODEL,
      rateLimit,
      intent: raw.intent === "edit" ? "edit" : "query",
      reply: raw.reply || "已完成处理。",
      appliedSummary: raw.appliedSummary,
      patchedVersion: raw.patchedVersion,
      addedRules,
      citations,
    });
  } catch (error) {
    console.error("[/api/ai/assistant] DeepSeek failed, falling back:", error);
    const fallback = runLocalAssistant(message, project, version);
    return NextResponse.json({
      engine: "local_fallback",
      model: DEEPSEEK_MODEL,
      rateLimit,
      warning: "DeepSeek 推理异常，已自动切入本地兜底助手。",
      ...fallback,
    });
  }
}
