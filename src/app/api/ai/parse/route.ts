import { NextResponse } from "next/server";
import { callDeepSeekJson, DEEPSEEK_MODEL, hasServerDeepSeekKey } from "@/lib/deepseek";
import { runLocalAppendParse } from "@/lib/local-audit-fallback";
import {
  buildLocalProjectFromDraft,
  type CreateProjectDraftInput,
} from "@/lib/local-parse-fallback";
import { checkAndConsumeRateLimit, clampInputText } from "@/lib/rate-limit";
import type { GuardrailRule, Project, ProjectVersion } from "@/types/flowview";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

const APPEND_SYSTEM_PROMPT = `你是 FlowView 的增量物料解析引擎。用户为已有项目追加了一段新消息/聊天记录/反馈。
请提取：
1. newRules：新出现的红线禁忌（如“千万别提南渡桥”）。
2. newGaps：新发现的未确认缺口（如有）。
3. resolvedGapIds：传入的 gaps 中被本次新消息明确解决/确认的缺口 id 列表。
4. suggestedPatch：若新消息明确要求修改当前版本（如补入确认的配件单价、清理禁提词、或反馈打印最右列丢列需改 printOrientation:"landscape"），给出局部补丁。
必须仅返回合法 JSON 对象：
{
  "summary": "简明变更摘要",
  "newRules": [{ "label": "短名", "type": "custom_semantic", "description": "规则描述", "keywords": ["禁词"], "sourceRef": "追加物料" }],
  "newGaps": [{ "text": "缺口描述", "sourceRef": "追加物料" }],
  "resolvedGapIds": ["gap-id"],
  "suggestedPatch": { ...可选局部字段... },
  "suggestedPatchDescription": "建议修改说明"
}`;

const CREATE_SYSTEM_PROMPT = `你是 FlowView 的项目初始化解析引擎。根据项目名称、各受众版本配置（名称/角色/注意事项）以及导入的原始文本物料，为每个版本生成专业、克制、符合角色边界的交付文档初稿（docHeaderBrand, docTitle, docSubtitle, introText, sections, footerNote）以及项目全局缺口 gaps。
严禁编造原文中不存在的金额数字。必须仅返回合法 JSON 对象：
{
  "versions": [
    {
      "id": "与输入版本 id 保持一致",
      "docHeaderBrand": "页眉落款",
      "docTitle": "文档标题",
      "docSubtitle": "副标题",
      "introText": "导语",
      "sections": [{ "heading": "一、...", "body": "..." }],
      "footerNote": "页脚备注"
    }
  ],
  "gaps": [{ "text": "待确认缺口", "sourceRef": "导入物料" }]
}`;

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "请求 JSON 格式无效" }, { status: 400 });
  }

  const mode = body.mode === "append" ? "append" : "create";

  const rateLimit = checkAndConsumeRateLimit(req);
  if (!rateLimit.allowed) {
    if (mode === "append") {
      const project = body.project as Project;
      const activeVersion = body.activeVersion as ProjectVersion;
      const appendedText = clampInputText(String(body.appendedText ?? ""), 6000);
      const fallback = runLocalAppendParse(appendedText, project, activeVersion);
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
    const draft = body as unknown as CreateProjectDraftInput;
    const project = buildLocalProjectFromDraft(draft);
    return NextResponse.json(
      {
        engine: "local_fallback",
        model: DEEPSEEK_MODEL,
        rateLimited: true,
        error: rateLimit.reason,
        rateLimit,
        project,
      },
      { status: 429 }
    );
  }

  // ---- APPEND MODE ----
  if (mode === "append") {
    const project = body.project as Project;
    const activeVersion = body.activeVersion as ProjectVersion;
    const appendedText = clampInputText(String(body.appendedText ?? ""), 6000);
    if (!project || !activeVersion || !appendedText.trim()) {
      return NextResponse.json({ error: "缺少追加参数" }, { status: 400 });
    }

    if (!hasServerDeepSeekKey()) {
      return NextResponse.json({
        engine: "local_fallback",
        model: DEEPSEEK_MODEL,
        rateLimit,
        ...runLocalAppendParse(appendedText, project, activeVersion),
      });
    }

    try {
      const raw = await callDeepSeekJson<{
        summary?: string;
        newRules?: Array<{
          label?: string;
          type?: GuardrailRule["type"];
          description?: string;
          keywords?: string[];
          sourceRef?: string;
        }>;
        newGaps?: Array<{ text?: string; sourceRef?: string }>;
        resolvedGapIds?: string[];
        suggestedPatch?: Partial<ProjectVersion>;
        suggestedPatchDescription?: string;
      }>({
        systemPrompt: APPEND_SYSTEM_PROMPT,
        userPrompt: JSON.stringify(
          {
            appendedText,
            existingGaps: project.gaps,
            activeVersion: {
              id: activeVersion.id,
              name: activeVersion.name,
              role: activeVersion.role,
              docHeaderBrand: activeVersion.docHeaderBrand,
              introText: clampInputText(activeVersion.introText, 800),
              footerNote: clampInputText(activeVersion.footerNote, 500),
              printOrientation: activeVersion.printOrientation,
              quoteItems: activeVersion.quoteItems,
            },
          },
          null,
          2
        ),
        maxTokens: 3072,
        temperature: 0.2,
      });

      const newRules: GuardrailRule[] = (
        Array.isArray(raw.newRules) ? raw.newRules : []
      )
        .filter((r) => r.label && r.description)
        .map((r, idx) => ({
          id: `app-rule-${Date.now().toString(36)}-${idx}`,
          label: r.label!,
          type: r.type ?? "custom_semantic",
          enabled: true,
          description: r.description!,
          keywords: Array.isArray(r.keywords) ? r.keywords : undefined,
          sourceRef: r.sourceRef || "追加新内容解析",
        }));

      const newGaps = (Array.isArray(raw.newGaps) ? raw.newGaps : [])
        .filter((g) => g.text)
        .map((g) => ({ text: g.text!, sourceRef: g.sourceRef || "追加物料" }));

      return NextResponse.json({
        engine: "deepseek",
        model: DEEPSEEK_MODEL,
        rateLimit,
        summary: raw.summary || "DeepSeek 已完成增量解析。",
        newRules,
        newGaps,
        resolvedGapIds: Array.isArray(raw.resolvedGapIds)
          ? raw.resolvedGapIds
          : [],
        suggestedPatch: raw.suggestedPatch,
        suggestedPatchDescription: raw.suggestedPatchDescription,
      });
    } catch (error) {
      console.error("[/api/ai/parse append] DeepSeek failed:", error);
      return NextResponse.json({
        engine: "local_fallback",
        model: DEEPSEEK_MODEL,
        rateLimit,
        ...runLocalAppendParse(appendedText, project, activeVersion),
      });
    }
  }

  // ---- CREATE MODE ----
  const draft = body as unknown as CreateProjectDraftInput;
  if (!draft.name?.trim() || !Array.isArray(draft.versions) || draft.versions.length === 0) {
    return NextResponse.json({ error: "缺少项目名称或版本配置" }, { status: 400 });
  }

  const baseProject = buildLocalProjectFromDraft(draft);
  if (!hasServerDeepSeekKey()) {
    return NextResponse.json({
      engine: "local_fallback",
      model: DEEPSEEK_MODEL,
      rateLimit,
      project: baseProject,
    });
  }

  try {
    const raw = await callDeepSeekJson<{
      versions?: Array<{
        id?: string;
        docHeaderBrand?: string;
        docTitle?: string;
        docSubtitle?: string;
        introText?: string;
        sections?: Array<{ heading?: string; body?: string }>;
        footerNote?: string;
      }>;
      gaps?: Array<{ text?: string; sourceRef?: string }>;
    }>({
      systemPrompt: CREATE_SYSTEM_PROMPT,
      userPrompt: JSON.stringify(
        {
          projectName: draft.name,
          deadline: draft.deadline,
          rawText: clampInputText(draft.rawText, 6000),
          fileSummaries: (draft.fileMaterials ?? []).map((f) =>
            clampInputText(f.textSummary, 1500)
          ),
          versions: draft.versions.map((v) => ({
            id: v.id,
            name: v.name,
            role: v.role,
            tags: v.tags,
            notes: clampInputText(v.notes, 600),
          })),
        },
        null,
        2
      ),
      maxTokens: 4096,
      temperature: 0.25,
    });

    const aiVersions = Array.isArray(raw.versions) ? raw.versions : [];
    const mergedVersions = baseProject.versions.map((v) => {
      const match = aiVersions.find((av) => av.id === v.id);
      if (!match) return v;
      return {
        ...v,
        docHeaderBrand: match.docHeaderBrand || v.docHeaderBrand,
        docTitle: match.docTitle || v.docTitle,
        docSubtitle: match.docSubtitle || v.docSubtitle,
        introText: match.introText || v.introText,
        footerNote: match.footerNote || v.footerNote,
        sections:
          Array.isArray(match.sections) && match.sections.length > 0
            ? match.sections.map((s, idx) => ({
                id: `sec-ai-${Date.now().toString(36)}-${idx}`,
                heading: s.heading || `章节 ${idx + 1}`,
                body: s.body || "",
              }))
            : v.sections,
      };
    });

    const mergedGaps =
      Array.isArray(raw.gaps) && raw.gaps.length > 0
        ? raw.gaps
            .filter((g) => g.text)
            .map((g, idx) => ({
              id: `gap-ai-${Date.now().toString(36)}-${idx}`,
              text: g.text!,
              sourceRef: g.sourceRef || "DeepSeek 解析提取",
              resolved: false,
            }))
        : baseProject.gaps;

    const project: Project = {
      ...baseProject,
      versions: mergedVersions,
      gaps: mergedGaps,
      chatHistory: [
        {
          id: `msg-ai-${Date.now().toString(36)}`,
          role: "assistant",
          intent: "query",
          engine: "deepseek",
          content: `已通过 **DeepSeek Flash 实时推理** 完成「${baseProject.name}」建项解析，生成 **${mergedVersions.length} 个受众版本**、提取 **${mergedGaps.length} 项待补缺口**。可直接在右侧点击「重新语义审校」复检合规风险。`,
          timestamp: baseProject.updatedAt.slice(11),
        },
      ],
    };

    return NextResponse.json({
      engine: "deepseek",
      model: DEEPSEEK_MODEL,
      rateLimit,
      project,
    });
  } catch (error) {
    console.error("[/api/ai/parse create] DeepSeek failed:", error);
    return NextResponse.json({
      engine: "local_fallback",
      model: DEEPSEEK_MODEL,
      rateLimit,
      project: baseProject,
    });
  }
}
