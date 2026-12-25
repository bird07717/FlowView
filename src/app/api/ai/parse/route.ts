import { NextResponse } from "next/server";
import { callDeepSeekJson, DEEPSEEK_MODEL, hasServerDeepSeekKey } from "@/lib/deepseek";
import { runLocalAppendParse } from "@/lib/local-audit-fallback";
import {
  buildLocalProjectFromDraft,
  type CreateProjectDraftInput,
} from "@/lib/local-parse-fallback";
import { checkAndConsumeRateLimit, clampInputText } from "@/lib/rate-limit";
import type {
  GuardrailRule,
  Project,
  ProjectVersion,
  VersionRippleAction,
} from "@/types/flowview";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

const APPEND_SYSTEM_PROMPT = `你是 FlowView 的跨视角增量物料分发引擎。用户为已有项目录入了一段新的补充信息/客户反馈/内部确认结果。
该项目下同时存在多个不同受众视角版本（如 client 业主白标版、partner 渠道报价版、internal 内部推进版）。
请严格遵守各版本的角色与信息隔离边界（例如：渠道报价/内部底价绝不能写入业主白标版；业主的禁提词红线应挂到业主版；待定报价补齐应写入渠道报价版的 quoteItems；内部底价或商机进展应写入内部版的 internalDealBoard 或 sections），为每个版本规划联动分发动作（versionDispatches）。
同时提取：
- resolvedGapIds：existingGaps 中被本次新信息明确解决的缺口 id 列表；
- newGaps：新出现的未决疑问缺口（如有）。

必须仅返回合法 JSON 对象：
{
  "summary": "跨视角分发总摘要",
  "resolvedGapIds": ["gap-id"],
  "newGaps": [{ "text": "新缺口描述", "sourceRef": "追加补充内容" }],
  "versionDispatches": [
    {
      "versionId": "必须与输入 versions 中的 id 完全一致",
      "impacted": true,
      "actionBadge": "4~7字短标签，如 新增红线拦截 / 补齐挂起报价槽 / 更新内部商机 / 版式防截断修复 / 敏感报价已隔离",
      "changeSummary": "一句话讲清对该版本的具体修改或隔离原因",
      "newRules": [
        { "label": "规则短名", "type": "custom_semantic", "description": "规则说明", "keywords": ["禁词"] }
      ],
      "patch": {
        "docHeaderBrand": "可选新页眉",
        "introText": "可选新导语",
        "footerNote": "可选新页脚",
        "printOrientation": "portrait 或 landscape（仅需改版式时传）",
        "quoteItems": "可选完整更新后的 quoteItems 数组（仅当该版本原本有 quoteItems 且需补入单价/配件时传）",
        "internalDealBoard": "可选完整更新后的 internalDealBoard 对象（仅当该版本原本有 internalDealBoard 且需更新核价/商机时传）"
      }
    }
  ]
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
      const appendedText = clampInputText(String(body.appendedText ?? ""), 6000);
      const fallback = runLocalAppendParse(appendedText, project);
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

  // ---- APPEND MODE (Cross-View Multi-Version Ripple) ----
  if (mode === "append") {
    const project = body.project as Project;
    const appendedText = clampInputText(String(body.appendedText ?? ""), 6000);
    if (!project || !Array.isArray(project.versions) || !appendedText.trim()) {
      return NextResponse.json({ error: "缺少追加参数" }, { status: 400 });
    }

    const localBaseline = runLocalAppendParse(appendedText, project);

    if (!hasServerDeepSeekKey()) {
      return NextResponse.json({
        engine: "local_fallback",
        model: DEEPSEEK_MODEL,
        rateLimit,
        ...localBaseline,
      });
    }

    try {
      const raw = await callDeepSeekJson<{
        summary?: string;
        newGaps?: Array<{ text?: string; sourceRef?: string }>;
        resolvedGapIds?: string[];
        versionDispatches?: Array<{
          versionId?: string;
          impacted?: boolean;
          actionBadge?: string;
          changeSummary?: string;
          newRules?: Array<{
            label?: string;
            type?: GuardrailRule["type"];
            description?: string;
            keywords?: string[];
            sourceRef?: string;
          }>;
          patch?: Partial<ProjectVersion>;
        }>;
      }>({
        systemPrompt: APPEND_SYSTEM_PROMPT,
        userPrompt: JSON.stringify(
          {
            appendedText,
            existingGaps: project.gaps,
            versions: project.versions.map((v) => ({
              id: v.id,
              name: v.name,
              role: v.role,
              notes: clampInputText(v.notes, 300),
              docHeaderBrand: v.docHeaderBrand,
              introText: clampInputText(v.introText, 500),
              footerNote: clampInputText(v.footerNote, 350),
              printOrientation: v.printOrientation,
              hasWideTable:
                Boolean(v.inspectionRows?.length) ||
                Boolean(v.genericTable && v.genericTable.columns.length >= 6),
              quoteItems: v.quoteItems,
              internalDealBoard: v.internalDealBoard,
            })),
          },
          null,
          2
        ),
        maxTokens: 4096,
        temperature: 0.2,
      });

      const rawDispatches = Array.isArray(raw.versionDispatches)
        ? raw.versionDispatches
        : [];

      const versionDispatches: VersionRippleAction[] = project.versions.map(
        (ver, vIdx) => {
          const matched = rawDispatches.find((d) => d.versionId === ver.id);
          const fallbackDispatch = localBaseline.versionDispatches.find(
            (d) => d.versionId === ver.id
          );

          if (!matched) {
            return (
              fallbackDispatch ?? {
                versionId: ver.id,
                versionName: ver.name,
                role: ver.role,
                impacted: false,
                actionBadge: "保持隔离不变",
                changeSummary: "经权限边界评估，当前视角无需变更。",
                newRules: [],
              }
            );
          }

          const newRules: GuardrailRule[] = (
            Array.isArray(matched.newRules) ? matched.newRules : []
          )
            .filter((r) => r.label && r.description)
            .map((r, rIdx) => ({
              id: `app-rule-${Date.now().toString(36)}-${vIdx}-${rIdx}`,
              label: r.label!,
              type: r.type ?? "custom_semantic",
              enabled: true,
              description: r.description!,
              keywords: Array.isArray(r.keywords) ? r.keywords : undefined,
              sourceRef: r.sourceRef || "追加补充内容",
            }));

          // Sanitize patch fields so AI cannot accidentally wipe arrays/tables with invalid shapes
          const cleanPatch: Partial<ProjectVersion> = {};
          if (matched.patch && typeof matched.patch === "object") {
            const p = matched.patch;
            if (typeof p.docHeaderBrand === "string" && p.docHeaderBrand.trim()) {
              cleanPatch.docHeaderBrand = p.docHeaderBrand.trim();
            }
            if (typeof p.introText === "string" && p.introText.trim()) {
              cleanPatch.introText = p.introText.trim();
            }
            if (typeof p.footerNote === "string" && p.footerNote.trim()) {
              cleanPatch.footerNote = p.footerNote.trim();
            }
            if (
              p.printOrientation === "landscape" ||
              p.printOrientation === "portrait"
            ) {
              cleanPatch.printOrientation = p.printOrientation;
              if (p.printOrientation === "landscape") {
                cleanPatch.issues = ver.issues.map((i) =>
                  i.category === "layout_overflow"
                    ? { ...i, resolved: true }
                    : i
                );
              }
            }
            if (
              ver.quoteItems &&
              Array.isArray(p.quoteItems) &&
              p.quoteItems.length > 0
            ) {
              cleanPatch.quoteItems = p.quoteItems;
            }
            if (
              ver.internalDealBoard &&
              p.internalDealBoard &&
              typeof p.internalDealBoard === "object"
            ) {
              cleanPatch.internalDealBoard = {
                ...ver.internalDealBoard,
                ...p.internalDealBoard,
                hiddenOpportunities: Array.isArray(
                  p.internalDealBoard.hiddenOpportunities
                )
                  ? p.internalDealBoard.hiddenOpportunities
                  : ver.internalDealBoard.hiddenOpportunities,
              };
            }
          }

          const hasChanges =
            newRules.length > 0 || Object.keys(cleanPatch).length > 0;
          const impacted = Boolean(matched.impacted && hasChanges) || hasChanges;

          return {
            versionId: ver.id,
            versionName: ver.name,
            role: ver.role,
            impacted,
            actionBadge:
              matched.actionBadge ||
              (impacted ? "同步联动更新" : "保持隔离不变"),
            changeSummary:
              matched.changeSummary ||
              (impacted
                ? "已按该受众角色边界生成更新项。"
                : "经权限边界评估，无需修改此受众视角。"),
            newRules,
            patch: Object.keys(cleanPatch).length > 0 ? cleanPatch : undefined,
          };
        }
      );

      const newGaps = (Array.isArray(raw.newGaps) ? raw.newGaps : [])
        .filter((g) => g.text)
        .map((g) => ({
          text: g.text!,
          sourceRef: g.sourceRef || "追加补充内容",
        }));

      const resolvedGapIds = Array.from(
        new Set([
          ...(Array.isArray(raw.resolvedGapIds) ? raw.resolvedGapIds : []),
          ...localBaseline.resolvedGapIds,
        ])
      );

      return NextResponse.json({
        engine: "deepseek",
        model: DEEPSEEK_MODEL,
        rateLimit,
        summary: raw.summary || localBaseline.summary,
        newGaps,
        resolvedGapIds,
        versionDispatches,
      });
    } catch (error) {
      console.error("[/api/ai/parse append] DeepSeek failed:", error);
      return NextResponse.json({
        engine: "local_fallback",
        model: DEEPSEEK_MODEL,
        rateLimit,
        ...localBaseline,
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
