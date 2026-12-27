import { NextResponse } from "next/server";
import { callDeepSeekJson, DEEPSEEK_MODEL, hasServerDeepSeekKey } from "@/lib/ai/deepseek";
import { runLocalAssistant } from "@/lib/ai/local-audit-fallback";
import { checkAndConsumeRateLimit, clampInputText } from "@/lib/ai/rate-limit";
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
2. intent = "query"：用户向项目原始资料、截止时间（deadline）或待确认事项（openGaps）提问（如“周一要交什么”“去年照片有什么问题”“6.8万包差旅吗”“配件几点提的”）。
   - 严格基于传入的 projectMeta（含 deadline 与 openGaps）、materials 与 activeVersion 事实作答，**严禁编造资料中不存在的数据**；若未提及，才回答“现有物料中尚未确认，属于待补缺口”。
   - citations 返回引用的资料/待办标题与精确原话摘录。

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

function sanitizeAssistantPatch(
  rawPatch: unknown,
  existing: ProjectVersion
): Partial<ProjectVersion> | undefined {
  if (!rawPatch || typeof rawPatch !== "object") return undefined;
  const p = rawPatch as Record<string, unknown>;
  const clean: Partial<ProjectVersion> = {};

  const strFields = [
    "docHeaderBrand",
    "docTitle",
    "docSubtitle",
    "introText",
    "footerNote",
    "wechatReplyDraft",
  ] as const;

  for (const field of strFields) {
    if (typeof p[field] === "string") {
      clean[field] = p[field] as string;
    }
  }

  if (p.printOrientation === "portrait" || p.printOrientation === "landscape") {
    clean.printOrientation = p.printOrientation;
  }

  if (Array.isArray(p.sections)) {
    const validSections = p.sections
      .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === "object"))
      .map((s, idx) => {
        const heading = typeof s.heading === "string" ? s.heading : "";
        const body = typeof s.body === "string" ? s.body : "";
        const rawId = typeof s.id === "string" ? s.id.trim() : "";
        const fallbackId =
          existing.sections[idx]?.id ||
          `sec-ai-${Date.now().toString(36)}-${idx}`;
        return {
          id: rawId || fallbackId,
          heading: heading || existing.sections[idx]?.heading || `补充说明 ${idx + 1}`,
          body,
        };
      })
      .filter((s) => s.heading.trim().length > 0 || s.body.trim().length > 0);

    if (validSections.length > 0) {
      clean.sections = validSections;
    }
  }

  if (Array.isArray(p.quoteItems)) {
    const validItems = p.quoteItems
      .filter((q): q is Record<string, unknown> => Boolean(q && typeof q === "object"))
      .map((q, idx) => {
        const rawQty = Number(q.qty);
        const qty =
          Number.isFinite(rawQty) && rawQty > 0 ? Math.floor(rawQty) : 1;
        const unitPrice =
          q.unitPrice === null
            ? null
            : typeof q.unitPrice === "number" &&
                Number.isFinite(q.unitPrice) &&
                q.unitPrice >= 0
              ? q.unitPrice
              : 0;
        const rawId = typeof q.id === "string" ? q.id.trim() : "";
        return {
          id:
            rawId ||
            existing.quoteItems?.[idx]?.id ||
            `q-ai-${Date.now().toString(36)}-${idx}`,
          name: typeof q.name === "string" && q.name.trim() ? q.name.trim() : "未命名项",
          spec: typeof q.spec === "string" ? q.spec : "",
          qty,
          unitPrice,
          pendingNote:
            typeof q.pendingNote === "string" && q.pendingNote.trim()
              ? q.pendingNote.trim()
              : undefined,
        };
      });

    if (validItems.length > 0) {
      clean.quoteItems = validItems;
    }
  }

  if (p.genericTable && typeof p.genericTable === "object") {
    const t = p.genericTable as Record<string, unknown>;
    const columns = Array.isArray(t.columns)
      ? t.columns.map((c) => String(c ?? "").trim()).filter(Boolean)
      : [];
    if (columns.length > 0 && Array.isArray(t.rows)) {
      const rows = t.rows
        .filter((r): r is unknown[] => Array.isArray(r))
        .map((r) => columns.map((_, idx) => String(r[idx] ?? "")));
      clean.genericTable = {
        id:
          (typeof t.id === "string" && t.id.trim()) ||
          existing.genericTable?.id ||
          `tbl-ai-${Date.now().toString(36)}`,
        title:
          (typeof t.title === "string" && t.title.trim()) ||
          existing.genericTable?.title ||
          "明细表格",
        columns,
        rows,
      };
    }
  }

  return Object.keys(clean).length > 0 ? clean : undefined;
}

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

  const isLikelyEdit =
    /(改成|修改|润色|脱敏|去掉|删掉|清除|剥离|加上|加进|加入|补入|新增规则|切换横向|横向排版|别提|禁提)/.test(
      message
    );

  const dynamicFocusHint = isLikelyEdit
    ? "本次用户输入偏向【改稿与规则更新】：请优先精确输出 patchedVersion（仅改必要字段）与 addedRules，遵守受众权限边界。"
    : "本次用户输入偏向【资料溯源、排期截止或待办提问】：请优先检索 projectMeta（deadline/openGaps）与 materials 原文作答，务必给出准确出处引用。";

  const userPrompt = JSON.stringify(
    {
      focusHint: dynamicFocusHint,
      userMessage: message,
      projectMeta: {
        code: project.code,
        name: project.name,
        deadline: project.deadline,
        openGaps: project.gaps
          .filter((g) => !g.resolved)
          .map((g) => ({ text: g.text, sourceRef: g.sourceRef })),
      },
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

    const cleanPatch = sanitizeAssistantPatch(raw.patchedVersion, version);

    return NextResponse.json({
      engine: "deepseek",
      model: DEEPSEEK_MODEL,
      rateLimit,
      intent: raw.intent === "edit" ? "edit" : "query",
      reply: raw.reply || "已完成处理。",
      appliedSummary: raw.appliedSummary,
      patchedVersion: cleanPatch,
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
