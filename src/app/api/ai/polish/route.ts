import { NextResponse } from "next/server";
import {
  buildBlockRewritePromptConfig,
  buildHubQueryPromptConfig,
  buildMessageCraftPromptConfig,
} from "@/lib/ai/ai-prompt-router";
import {
  callDeepSeekJson,
  DEEPSEEK_MODEL,
  hasServerDeepSeekKey,
} from "@/lib/ai/deepseek";
import {
  runLocalAdaptVersion,
  runLocalBlockRewrite,
  runLocalHubQuery,
  runLocalMessageCraft,
  type AdaptVersionResult,
  type BlockRewritePreset,
  type BlockRewriteResult,
  type HubCommand,
  type HubQueryResult,
  type MessageCraftResult,
  type PolishTask,
} from "@/lib/ai/local-polish-fallback";
import { checkAndConsumeRateLimit, clampInputText } from "@/lib/ai/rate-limit";
import type {
  AudienceRole,
  GuardrailRule,
  Project,
  ProjectGap,
  ProjectVersion,
  StickyNote,
} from "@/types/flowview";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

const ADAPT_VERSION_SYSTEM_PROMPT = `你是 FlowView 的受众视角派生改写引擎。用户基于已有项目版本，新增了一个面向新收件人角色（client 客户对外 / partner 渠道合作方 / internal 内部推进）的交付版本。
请严格依据新版本的 targetRole 与 targetNotes 规则边界，对照原始物料重构文档字段：
- 若 targetRole 为 "client"：彻底去除内部底价、成本核算、原厂公司名或禁止露出的词，并收紧未核实的绝对承诺；
- 若 targetRole 为 "partner"：调整为面向合作方/渠道对齐的专供口径；
- 若 targetRole 为 "internal"：提炼为对内实话实说的推进要点与核价关注点。

必须返回合法 JSON 对象：
{
  "docHeaderBrand": "适配新角色的页眉落款",
  "docTitle": "文档标题",
  "docSubtitle": "副标题（体现新视角）",
  "introText": "重构后的导语说明",
  "sections": [{ "id": "尽量沿用原章节id", "heading": "章节标题", "body": "改写后的正文内容" }],
  "footerNote": "重构后的页脚备注"
}`;

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "请求 JSON 格式无效" }, { status: 400 });
  }

  const task = body.task as PolishTask;
  if (
    task !== "hub_query" &&
    task !== "block_rewrite" &&
    task !== "message_craft" &&
    task !== "adapt_version"
  ) {
    return NextResponse.json({ error: "未知的微辅助任务类型" }, { status: 400 });
  }

  // Helper to compute deterministic local fallback for any task
  const computeLocalFallback = ():
    | HubQueryResult
    | BlockRewriteResult
    | MessageCraftResult
    | AdaptVersionResult => {
    if (task === "hub_query") {
      return runLocalHubQuery({
        query: clampInputText(String(body.query ?? ""), 1500),
        command: (body.command as HubCommand) ?? "auto",
        projects: Array.isArray(body.projects) ? (body.projects as Project[]) : [],
        selectedProjectIds: Array.isArray(body.selectedProjectIds)
          ? (body.selectedProjectIds as string[])
          : [],
        stickyNotes: Array.isArray(body.stickyNotes)
          ? (body.stickyNotes as StickyNote[])
          : [],
      });
    }
    if (task === "block_rewrite") {
      return runLocalBlockRewrite({
        blockId: String(body.blockId ?? ""),
        blockLabel: String(body.blockLabel ?? ""),
        text: clampInputText(String(body.text ?? ""), 4000),
        preset: (body.preset as BlockRewritePreset) ?? "soften",
        instruction: clampInputText(String(body.instruction ?? ""), 600),
        versionRole: (body.versionRole as AudienceRole) ?? "client",
        enabledRules: Array.isArray(body.enabledRules)
          ? (body.enabledRules as GuardrailRule[])
          : [],
      });
    }
    if (task === "message_craft") {
      return runLocalMessageCraft({
        kind: body.kind === "followup" ? "followup" : "companion",
        tone: body.tone === "polite" ? "polite" : "concise",
        project: body.project as Project,
        version: body.version as ProjectVersion | undefined,
        gap: body.gap as ProjectGap | undefined,
      });
    }
    return runLocalAdaptVersion({
      sourceVersion: body.sourceVersion as ProjectVersion,
      projectName: String(body.projectName ?? ""),
      targetName: String(body.targetName ?? "新受众版本"),
      targetRole: (body.targetRole as AudienceRole) ?? "client",
      targetNotes: clampInputText(String(body.targetNotes ?? ""), 800),
    });
  };

  // Validate minimum task inputs
  if (task === "block_rewrite" && !String(body.text ?? "").trim()) {
    return NextResponse.json({ error: "缺少待改写文本" }, { status: 400 });
  }
  if (task === "message_craft" && !body.project) {
    return NextResponse.json({ error: "缺少项目信息" }, { status: 400 });
  }
  if (task === "adapt_version" && !body.sourceVersion) {
    return NextResponse.json({ error: "缺少源版本信息" }, { status: 400 });
  }

  const rateLimit = checkAndConsumeRateLimit(req);
  if (!rateLimit.allowed) {
    const fallback = computeLocalFallback();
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
    const fallback = computeLocalFallback();
    return NextResponse.json({
      engine: "local_fallback",
      model: DEEPSEEK_MODEL,
      rateLimit,
      ...fallback,
    });
  }

  try {
    if (task === "hub_query") {
      const projects = Array.isArray(body.projects)
        ? (body.projects as Project[])
        : [];
      const selectedIds = Array.isArray(body.selectedProjectIds)
        ? (body.selectedProjectIds as string[])
        : [];
      const stickyNotes = Array.isArray(body.stickyNotes)
        ? (body.stickyNotes as StickyNote[])
        : [];
      const validIds = new Set(projects.map((p) => p.id));

      const promptConfig = buildHubQueryPromptConfig({
        query: String(body.query ?? ""),
        command: (body.command as HubCommand) ?? "auto",
        projects,
        selectedProjectIds: selectedIds,
        stickyNotes,
      });

      const raw = await callDeepSeekJson<Partial<HubQueryResult>>({
        systemPrompt: promptConfig.systemPrompt,
        userPrompt: promptConfig.userPrompt,
        maxTokens: promptConfig.maxTokens,
        temperature: promptConfig.temperature,
        timeoutMs: 13_000,
        maxRetries: 0,
      });

      const localBackup = computeLocalFallback() as HubQueryResult;
      const cleanCitations = (Array.isArray(raw.citations) ? raw.citations : [])
        .filter((c) => c && c.title && c.quote)
        .slice(0, 5)
        .map((c) => ({
          projectId:
            c.projectId && validIds.has(c.projectId) ? c.projectId : undefined,
          projectName: c.projectName,
          title: c.title,
          quote: c.quote,
        }));

      const cleanActions = (
        Array.isArray(raw.suggestedActions) ? raw.suggestedActions : []
      )
        .filter(
          (a) =>
            a &&
            a.label &&
            a.projectId &&
            validIds.has(a.projectId) &&
            (a.type === "open_workspace" ||
              a.type === "open_append" ||
              a.type === "open_chat")
        )
        .slice(0, 3);

      return NextResponse.json({
        engine: "deepseek",
        model: DEEPSEEK_MODEL,
        routeLabel: promptConfig.routeLabel,
        rateLimit,
        answer:
          typeof raw.answer === "string" && raw.answer.trim()
            ? raw.answer.trim()
            : localBackup.answer,
        citations:
          cleanCitations.length > 0 ? cleanCitations : localBackup.citations,
        suggestedActions:
          cleanActions.length > 0
            ? cleanActions
            : localBackup.suggestedActions,
      });
    }

    if (task === "block_rewrite") {
      const promptConfig = buildBlockRewritePromptConfig({
        blockId: String(body.blockId ?? ""),
        blockLabel: String(body.blockLabel ?? ""),
        text: String(body.text ?? ""),
        preset: (body.preset as BlockRewritePreset) ?? "soften",
        instruction: String(body.instruction ?? ""),
        versionName: String(body.versionName ?? ""),
        versionRole: (body.versionRole as AudienceRole) ?? "client",
        enabledRules: Array.isArray(body.enabledRules)
          ? (body.enabledRules as GuardrailRule[])
          : [],
        materialsSummary: String(body.materialsSummary ?? ""),
      });

      const raw = await callDeepSeekJson<Partial<BlockRewriteResult>>({
        systemPrompt: promptConfig.systemPrompt,
        userPrompt: promptConfig.userPrompt,
        maxTokens: promptConfig.maxTokens,
        temperature: promptConfig.temperature,
      });

      const localBackup = computeLocalFallback() as BlockRewriteResult;
      return NextResponse.json({
        engine: "deepseek",
        model: DEEPSEEK_MODEL,
        routeLabel: promptConfig.routeLabel,
        rateLimit,
        rewrittenText:
          typeof raw.rewrittenText === "string" && raw.rewrittenText.trim()
            ? raw.rewrittenText.trim()
            : localBackup.rewrittenText,
        summary:
          typeof raw.summary === "string" && raw.summary.trim()
            ? raw.summary.trim()
            : localBackup.summary,
      });
    }

    if (task === "message_craft") {
      const project = body.project as Project;
      const version = body.version as ProjectVersion | undefined;
      const gap = body.gap as ProjectGap | undefined;

      const promptConfig = buildMessageCraftPromptConfig({
        kind: body.kind === "followup" ? "followup" : "companion",
        tone: body.tone === "polite" ? "polite" : "concise",
        project,
        version,
        gap,
      });

      const raw = await callDeepSeekJson<Partial<MessageCraftResult>>({
        systemPrompt: promptConfig.systemPrompt,
        userPrompt: promptConfig.userPrompt,
        maxTokens: promptConfig.maxTokens,
        temperature: promptConfig.temperature,
      });

      const localBackup = computeLocalFallback() as MessageCraftResult;
      return NextResponse.json({
        engine: "deepseek",
        model: DEEPSEEK_MODEL,
        routeLabel: promptConfig.routeLabel,
        rateLimit,
        message:
          typeof raw.message === "string" && raw.message.trim()
            ? raw.message.trim()
            : localBackup.message,
      });
    }

    // task === "adapt_version"
    const sourceVersion = body.sourceVersion as ProjectVersion;
    const targetName = String(body.targetName ?? "新受众版本");
    const targetRole = (body.targetRole as AudienceRole) ?? "client";
    const targetNotes = clampInputText(String(body.targetNotes ?? ""), 800);
    const materials = Array.isArray(body.materials) ? body.materials : [];

    const raw = await callDeepSeekJson<Partial<AdaptVersionResult>>({
      systemPrompt: ADAPT_VERSION_SYSTEM_PROMPT,
      userPrompt: JSON.stringify(
        {
          projectName: body.projectName,
          targetName,
          targetRole,
          targetNotes,
          sourceVersion: {
            name: sourceVersion.name,
            role: sourceVersion.role,
            docHeaderBrand: sourceVersion.docHeaderBrand,
            docTitle: sourceVersion.docTitle,
            docSubtitle: sourceVersion.docSubtitle,
            introText: clampInputText(sourceVersion.introText, 1000),
            sections: sourceVersion.sections.map((s) => ({
              id: s.id,
              heading: s.heading,
              body: clampInputText(s.body, 1000),
            })),
            footerNote: clampInputText(sourceVersion.footerNote, 500),
          },
          materialsSummary: materials.slice(0, 4).map((m) => ({
            title: (m as { title?: string }).title,
            content: clampInputText(
              String((m as { content?: string }).content ?? ""),
              500
            ),
          })),
        },
        null,
        2
      ),
      maxTokens: 3072,
      temperature: 0.25,
    });

    const localBackup = computeLocalFallback() as AdaptVersionResult;
    const cleanSections =
      Array.isArray(raw.sections) && raw.sections.length > 0
        ? raw.sections
            .filter(
              (s) =>
                s &&
                typeof s.heading === "string" &&
                typeof s.body === "string"
            )
            .map((s, idx) => ({
              id:
                typeof s.id === "string" && s.id.trim()
                  ? s.id.trim()
                  : localBackup.sections[idx]?.id ||
                    `sec-adapt-${Date.now().toString(36)}-${idx}`,
              heading: s.heading,
              body: s.body,
            }))
        : localBackup.sections;

    return NextResponse.json({
      engine: "deepseek",
      model: DEEPSEEK_MODEL,
      rateLimit,
      docHeaderBrand:
        typeof raw.docHeaderBrand === "string" && raw.docHeaderBrand.trim()
          ? raw.docHeaderBrand.trim()
          : localBackup.docHeaderBrand,
      docTitle:
        typeof raw.docTitle === "string" && raw.docTitle.trim()
          ? raw.docTitle.trim()
          : localBackup.docTitle,
      docSubtitle:
        typeof raw.docSubtitle === "string" && raw.docSubtitle.trim()
          ? raw.docSubtitle.trim()
          : localBackup.docSubtitle,
      introText:
        typeof raw.introText === "string" && raw.introText.trim()
          ? raw.introText.trim()
          : localBackup.introText,
      sections: cleanSections.length > 0 ? cleanSections : localBackup.sections,
      footerNote:
        typeof raw.footerNote === "string"
          ? raw.footerNote
          : localBackup.footerNote,
    });
  } catch (error) {
    console.error(`[/api/ai/polish:${task}] DeepSeek failed, falling back:`, error);
    const fallback = computeLocalFallback();
    return NextResponse.json({
      engine: "local_fallback",
      model: DEEPSEEK_MODEL,
      rateLimit,
      ...fallback,
    });
  }
}
