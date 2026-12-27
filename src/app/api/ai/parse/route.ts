import { hasWideVideoIndex } from "@/lib/domain/video-index-defaults";
import { NextResponse } from "next/server";
import { callDeepSeekJson, DEEPSEEK_MODEL, hasServerDeepSeekKey } from "@/lib/ai/deepseek";
import { runLocalAppendParse, runLocalAudit } from "@/lib/ai/local-audit-fallback";
import {
  buildLocalProjectFromDraft,
  extractDraftFieldsLocally,
  type CreateProjectDraftInput,
} from "@/lib/ai/local-parse-fallback";
import { checkAndConsumeRateLimit, clampInputText } from "@/lib/ai/rate-limit";
import type {
  GuardrailRule,
  Project,
  ProjectVersion,
  VersionRippleAction,
} from "@/types/flowview";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

function sanitizeInternalIds(text: string, project: Project): string {
  let out = text;
  for (const gap of project.gaps) {
    if (!gap.id || !out.includes(gap.id)) continue;
    const shortLabel =
      gap.text.length > 14 ? `${gap.text.slice(0, 14)}…` : gap.text;
    const escaped = gap.id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(`\\s*[（(]\\s*${escaped}\\s*[）)]`, "g"), "");
    out = out.replace(new RegExp(escaped, "g"), `「${shortLabel}」`);
  }
  for (const ver of project.versions) {
    if (!ver.id || !out.includes(ver.id)) continue;
    const escaped = ver.id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(escaped, "g"), `「${ver.name}」`);
  }
  out = out.replace(/\s*[（(]\s*(?:gap|ver)-[a-z0-9-]+\s*[）)]/gi, "");
  return out.replace(/\b(?:gap|ver)-[a-z0-9-]+\b/gi, "对应事项").trim();
}

const APPEND_SYSTEM_PROMPT = `你是 FlowView 的跨视角增量物料分发引擎。用户为已有项目录入了一段新的补充信息/客户反馈/内部确认结果。
该项目下同时存在多个不同受众视角版本（如 client 业主白标版、partner 渠道报价版、internal 内部推进版）。
请严格遵守各版本的角色与信息隔离边界（例如：渠道报价/内部底价/成本绝不能写入 client 客户对外版；客户的禁提词红线应挂到对外版；待定报价补齐应写入 partner 版本的 quoteItems；内部底价或商机进展应写入 internal 版本的 internalDealBoard 或 sections），为每个版本规划联动分发动作（versionDispatches）。
除了页眉/导语/页脚/报价单/内部核价板外，**当新补充信息涉及业务进展、技术参数、范围调整、表内待填项或需新增章节时，请同步在 patch 中返回更新后的完整 sections 数组和/或 genericTable 对象，真正改写或扩写正文与表格**。
同时提取：
- resolvedGapIds：existingGaps 中被本次新信息明确解决的缺口 id 列表；
- newGaps：新出现的未决疑问缺口（如有）。
**可读性硬要求**：summary 与 changeSummary 均直接面向一线销售展示，严禁出现 gap-b-1、ver-b-client 等内部系统 ID，必须用自然中文名称描述对应事项或版本。

必须仅返回合法 JSON 对象：
{
  "summary": "跨视角分发总摘要",
  "resolvedGapIds": ["gap-id"],
  "newGaps": [{ "text": "新缺口描述", "sourceRef": "追加补充内容" }],
  "versionDispatches": [
    {
      "versionId": "必须与输入 versions 中的 id 完全一致",
      "impacted": true,
      "actionBadge": "4~7字短标签，如 修订正文与表格 / 新增红线拦截 / 补齐挂起报价槽 / 更新内部商机 / 版式防截断修复 / 敏感报价已隔离",
      "changeSummary": "一句话讲清对该版本的具体修改或隔离原因",
      "newRules": [
        { "label": "规则短名", "type": "custom_semantic", "description": "规则说明", "keywords": ["禁词"] }
      ],
      "patch": {
        "docHeaderBrand": "可选新页眉",
        "introText": "可选新导语",
        "footerNote": "可选新页脚",
        "sections": [{ "id": "保留原 id 或新 id", "heading": "章节标题", "body": "更新后的完整正文内容" }],
        "genericTable": { "id": "原表格 id", "title": "表标题", "columns": ["列1", "列2"], "rows": [["值1", "值2"]] },
        "printOrientation": "portrait 或 landscape（仅需改版式时传）",
        "quoteItems": "可选完整更新后的 quoteItems 数组（仅当该版本原本有 quoteItems 且需补入单价/配件时传）",
        "internalDealBoard": "可选完整更新后的 internalDealBoard 对象（仅当该版本原本有 internalDealBoard 且需更新核价/商机时传）"
      }
    }
  ]
}`;

const PREFILL_SYSTEM_PROMPT = `你是 FlowView 的新建项目智能归纳助手，适用于任何 B2B 行业。
请阅读用户输入的原始文本与已上传附件摘要，准确归纳出表单字段，帮助销售零门槛建项。
要求：
1. name：4~20字简洁准确的项目名称（严禁把整段聊天原句当标题，优先结合显式项目名、核心对象与附件文件名提炼）。
2. sceneTag：4~10字跨行业场景标签（如“软件与系统 · 直客交付”“设备与硬件 · 渠道报价”），无法判断则填空字符串。
3. deadline：原文明确提到的交付截止时间（如“本周五 17:00 前”），无则填空字符串。
4. versions：1~3 个受众版本数组。识别原文提及的具体收件人姓名（如“王总”“李主任”）并融入版本名；role 仅限 "client" | "partner" | "internal"；tags 为 2~4 个简短标签；notes 用 1~2 句自然中文提炼该版本真实的禁忌、抬头、脱敏或防越界要求。
5. 严格只返回合法 JSON 对象，不编造原文不存在的信息：
{
  "name": "项目名称",
  "sceneTag": "",
  "deadline": "",
  "versions": [
    { "name": "版本名称", "role": "client", "tags": ["白标脱敏", "禁报价"], "notes": "注意事项" }
  ]
}`;

const CREATE_SYSTEM_PROMPT = `你是 FlowView 的通用 B2B 项目初始化解析引擎（适用于任何行业：智能硬件、工程服务、工业软件、医疗器械、企业服务等）。
请严格贯彻三大核心原则：
1. 对外防泄密：client/partner 版本遵守各自注意事项与白标/报价隔离边界；
2. 对外防乱承诺：凡原始记录中标注“待核实/待评估/需排期/不确定/选配”的事项，严禁在对外稿中写死绝对承诺；
3. 对内防漏事：提取全局待确认缺口 gaps，并为 internal 版本生成核价/预期偏差 Diff 与隐藏延伸商机。

根据项目名称、各受众版本配置（名称/角色/注意事项）以及导入的原始文本物料，为每个版本生成专业、克制、符合角色边界的交付文档初稿。
严禁编造原文中不存在的金额数字（未知单价请设为 null 并填写 pendingNote）。必须仅返回合法 JSON 对象：
{
  "versions": [
    {
      "id": "与输入版本 id 保持一致",
      "docHeaderBrand": "页眉落款",
      "docTitle": "文档标题",
      "docSubtitle": "副标题",
      "introText": "导语",
      "sections": [{ "heading": "一、...", "body": "..." }],
      "footerNote": "页脚备注",
      "quoteHeader": "仅 partner 角色可选：锁定的合作单位抬头",
      "quoteItems": [{ "name": "仅 partner 角色可选：分项名", "spec": "规格说明", "qty": 1, "unitPrice": 100000, "pendingNote": "unitPrice 为 null 时填写待确认原因" }],
      "internalDealBoard": {
        "originalBaseline": "仅 internal 角色可选：原商机/预算基线",
        "revisedPlan": "最新诉求或纠偏计划",
        "pricingAskNote": "核价依据或待办提醒",
        "hiddenOpportunities": [{ "title": "潜在延伸商机标题", "estimatedValue": "预估规模", "evidence": "原文依据" }]
      }
    }
  ],
  "gaps": [{ "text": "待确认缺口（区分需追问商务/产研/客户）", "sourceRef": "导入物料来源" }]
}`;

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "请求 JSON 格式无效" }, { status: 400 });
  }

  const mode =
    body.mode === "append"
      ? "append"
      : body.mode === "prefill"
        ? "prefill"
        : "create";

  const rateLimit = checkAndConsumeRateLimit(req);
  if (!rateLimit.allowed) {
    if (mode === "prefill") {
      const rawText = clampInputText(String(body.rawText ?? ""), 6000);
      const fileMaterials = Array.isArray(body.fileMaterials)
        ? (body.fileMaterials as Array<{
            fileName: string;
            fileType: "excel" | "text";
            textSummary: string;
          }>)
        : [];
      const draft = extractDraftFieldsLocally(rawText, fileMaterials);
      return NextResponse.json(
        {
          engine: "local_fallback",
          model: DEEPSEEK_MODEL,
          rateLimited: true,
          error: rateLimit.reason,
          rateLimit,
          draft,
        },
        { status: 429 }
      );
    }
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

  // ---- PREFILL MODE (Smart Form Induction from Raw Input + Attachments) ----
  if (mode === "prefill") {
    const rawText = clampInputText(String(body.rawText ?? ""), 6000);
    const fileMaterials = Array.isArray(body.fileMaterials)
      ? (body.fileMaterials as Array<{
          fileName: string;
          fileType: "excel" | "text";
          textSummary: string;
        }>)
      : [];

    if (!rawText.trim() && fileMaterials.length === 0) {
      return NextResponse.json({ error: "缺少待归纳内容" }, { status: 400 });
    }

    const localDraft = extractDraftFieldsLocally(rawText, fileMaterials);

    if (!hasServerDeepSeekKey()) {
      return NextResponse.json({
        engine: "local_fallback",
        model: DEEPSEEK_MODEL,
        rateLimit,
        draft: localDraft,
      });
    }

    try {
      const raw = await callDeepSeekJson<{
        name?: string;
        sceneTag?: string;
        deadline?: string;
        versions?: Array<{
          name?: string;
          role?: string;
          tags?: unknown;
          notes?: string;
        }>;
      }>({
        systemPrompt: PREFILL_SYSTEM_PROMPT,
        userPrompt: JSON.stringify(
          {
            rawText,
            fileMaterials: fileMaterials.slice(0, 6).map((f) => ({
              fileName: f.fileName,
              fileType: f.fileType,
              textSummary: clampInputText(f.textSummary, 1000),
            })),
          },
          null,
          2
        ),
        maxTokens: 3072,
        temperature: 0.15,
      });

      const validRoles = new Set(["client", "partner", "internal"]);
      const cleanedVersions = (Array.isArray(raw.versions) ? raw.versions : [])
        .filter((v) => v && typeof v === "object")
        .slice(0, 4)
        .map((v, idx) => {
          const role = validRoles.has(String(v.role))
            ? (v.role as "client" | "partner" | "internal")
            : "client";
          const tags = Array.isArray(v.tags)
            ? v.tags
                .map((t) => String(t ?? "").trim())
                .filter(Boolean)
                .slice(0, 4)
            : [];
          return {
            id: `ver-ai-pre-${Date.now().toString(36)}-${idx}`,
            name:
              typeof v.name === "string" && v.name.trim()
                ? v.name.trim().slice(0, 28)
                : role === "partner"
                  ? "渠道 / 合作方报价版"
                  : role === "internal"
                    ? "内部推进与评估版"
                    : "客户 / 业主对外版",
            role,
            tags: tags.length > 0 ? tags : ["定制版本"],
            notes:
              typeof v.notes === "string" ? v.notes.trim().slice(0, 240) : "",
          };
        });

      const draft = {
        name:
          typeof raw.name === "string" && raw.name.trim()
            ? raw.name.trim().slice(0, 26)
            : localDraft.name,
        sceneTag:
          typeof raw.sceneTag === "string"
            ? raw.sceneTag.trim().slice(0, 18)
            : localDraft.sceneTag,
        deadline:
          typeof raw.deadline === "string"
            ? raw.deadline.trim().slice(0, 26)
            : localDraft.deadline,
        versions:
          cleanedVersions.length > 0 ? cleanedVersions : localDraft.versions,
      };

      return NextResponse.json({
        engine: "deepseek",
        model: DEEPSEEK_MODEL,
        rateLimit,
        draft,
      });
    } catch (error) {
      console.error("[/api/ai/parse] prefill failed, falling back:", error);
      return NextResponse.json({
        engine: "local_fallback",
        model: DEEPSEEK_MODEL,
        rateLimit,
        draft: localDraft,
      });
    }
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
                hasWideVideoIndex(v) ||
                Boolean(v.genericTable && v.genericTable.columns.length >= 6),
              sections: v.sections.slice(0, 6).map((s) => ({
                id: s.id,
                heading: s.heading,
                body: clampInputText(s.body, 600),
              })),
              genericTable: v.genericTable
                ? {
                    id: v.genericTable.id,
                    title: v.genericTable.title,
                    columns: v.genericTable.columns,
                    rows: v.genericTable.rows.slice(0, 12),
                  }
                : undefined,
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
            if (Array.isArray(p.sections) && p.sections.length > 0) {
              const validSections = p.sections
                .filter(
                  (s) =>
                    s &&
                    typeof s === "object" &&
                    typeof s.heading === "string" &&
                    s.heading.trim().length > 0 &&
                    typeof s.body === "string"
                )
                .map((s, sIdx) => ({
                  id:
                    typeof s.id === "string" && s.id.trim()
                      ? s.id.trim()
                      : `sec-app-${Date.now().toString(36)}-${vIdx}-${sIdx}`,
                  heading: s.heading.trim(),
                  body: s.body,
                }));
              if (validSections.length > 0) {
                cleanPatch.sections = validSections;
              }
            }
            if (
              p.genericTable &&
              typeof p.genericTable === "object" &&
              Array.isArray(p.genericTable.columns) &&
              p.genericTable.columns.length > 0 &&
              Array.isArray(p.genericTable.rows)
            ) {
              cleanPatch.genericTable = {
                id:
                  typeof p.genericTable.id === "string" && p.genericTable.id.trim()
                    ? p.genericTable.id.trim()
                    : ver.genericTable?.id || `tbl-app-${Date.now().toString(36)}`,
                title:
                  typeof p.genericTable.title === "string" && p.genericTable.title.trim()
                    ? p.genericTable.title.trim()
                    : ver.genericTable?.title || "更新后明细表",
                columns: p.genericTable.columns.map((c) => String(c ?? "")),
                rows: p.genericTable.rows
                  .filter((r) => Array.isArray(r))
                  .map((r) => r.map((cell) => String(cell ?? ""))),
              };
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
            changeSummary: sanitizeInternalIds(
              matched.changeSummary ||
                (impacted
                  ? "已按该受众角色边界生成更新项。"
                  : "经权限边界评估，无需修改此受众视角。"),
              project
            ),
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
        summary: sanitizeInternalIds(
          raw.summary || localBaseline.summary,
          project
        ),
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
        quoteHeader?: string;
        quoteItems?: Array<{
          name?: string;
          spec?: string;
          qty?: number;
          unitPrice?: number | null;
          pendingNote?: string;
        }>;
        internalDealBoard?: {
          originalBaseline?: string;
          revisedPlan?: string;
          pricingAskNote?: string;
          hiddenOpportunities?: Array<{
            title?: string;
            estimatedValue?: string;
            evidence?: string;
          }>;
        };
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

      const mergedQuoteItems =
        v.role === "partner" &&
        Array.isArray(match.quoteItems) &&
        match.quoteItems.length > 0
          ? match.quoteItems
              .filter((qi) => qi && typeof qi.name === "string" && qi.name.trim())
              .map((qi, qIdx) => ({
                id: `q-ai-${Date.now().toString(36)}-${qIdx}`,
                name: qi.name!.trim(),
                spec: typeof qi.spec === "string" ? qi.spec : "待补充规格",
                qty: typeof qi.qty === "number" && qi.qty > 0 ? qi.qty : 1,
                unitPrice:
                  typeof qi.unitPrice === "number" && Number.isFinite(qi.unitPrice)
                    ? qi.unitPrice
                    : null,
                pendingNote:
                  typeof qi.unitPrice === "number"
                    ? undefined
                    : qi.pendingNote || "⏳ 待确认单价后补入",
              }))
          : v.quoteItems;

      const mergedDealBoard =
        v.role === "internal" &&
        match.internalDealBoard &&
        typeof match.internalDealBoard === "object"
          ? {
              originalBaseline:
                match.internalDealBoard.originalBaseline ||
                v.internalDealBoard?.originalBaseline ||
                "待录入原商机或预算基线",
              revisedPlan:
                match.internalDealBoard.revisedPlan ||
                v.internalDealBoard?.revisedPlan ||
                "结合最新沟通拆分核定推进方案",
              pricingAskNote:
                match.internalDealBoard.pricingAskNote ||
                v.internalDealBoard?.pricingAskNote ||
                "请内部复核待确认项后再对外锁定",
              hiddenOpportunities: Array.isArray(
                match.internalDealBoard.hiddenOpportunities
              )
                ? match.internalDealBoard.hiddenOpportunities
                    .filter((o) => o && typeof o.title === "string" && o.title.trim())
                    .map((o, oIdx) => ({
                      id: `opp-ai-${Date.now().toString(36)}-${oIdx}`,
                      title: o.title!.trim(),
                      estimatedValue: o.estimatedValue || "待评估规模",
                      evidence: o.evidence || "源自导入沟通记录",
                      status: "pending" as const,
                    }))
                : v.internalDealBoard?.hiddenOpportunities ?? [],
            }
          : v.internalDealBoard;

      const nextVer: ProjectVersion = {
        ...v,
        docHeaderBrand: match.docHeaderBrand || v.docHeaderBrand,
        docTitle: match.docTitle || v.docTitle,
        docSubtitle: match.docSubtitle || v.docSubtitle,
        introText: match.introText || v.introText,
        footerNote: match.footerNote || v.footerNote,
        quoteHeader:
          v.role === "partner" && typeof match.quoteHeader === "string" && match.quoteHeader.trim()
            ? match.quoteHeader.trim()
            : v.quoteHeader,
        quoteItems: mergedQuoteItems,
        internalDealBoard: mergedDealBoard,
        sections:
          Array.isArray(match.sections) && match.sections.length > 0
            ? match.sections.map((s, idx) => ({
                id: `sec-ai-${Date.now().toString(36)}-${idx}`,
                heading: s.heading || `章节 ${idx + 1}`,
                body: s.body || "",
              }))
            : v.sections,
      };

      // First-pass deterministic pre-send audit so new projects immediately surface risks
      const auditResult = runLocalAudit(nextVer, baseProject.materials);
      return {
        ...nextVer,
        issues: auditResult.issues,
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
          content: `已为您整理好「${baseProject.name}」的原始记录，生成 **${mergedVersions.length} 个收件人版本**、提取 **${mergedGaps.length} 项待确认事项**。您可以在上方「发前纠错」查看首轮风险核查结果，或点击「重检」执行深度 AI 检查。`,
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
