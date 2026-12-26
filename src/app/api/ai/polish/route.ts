import { NextResponse } from "next/server";
import {
  callDeepSeekJson,
  DEEPSEEK_MODEL,
  hasServerDeepSeekKey,
} from "@/lib/deepseek";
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
} from "@/lib/local-polish-fallback";
import { checkAndConsumeRateLimit, clampInputText } from "@/lib/rate-limit";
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

const HUB_QUERY_SYSTEM_PROMPT = `你是 FlowView 销售项目工作台的「全局项目助手」，负责结合多个项目的原始资料、版本文稿、时间线死线、待办缺口与首页随手记便签回答用户提问。
要求：
1. 严格基于传入的客观事实作答，**严禁编造原文中不存在的数字、价格、排期或客户承诺**；如果某信息缺失，明确提示“现有资料未明确提及，属于待确认事项”。
2. 回答简洁、有条理，方便一线销售 5 秒看懂结论，避免空话套话。
3. 必须返回合法 JSON 对象：
{
  "answer": "清晰简洁的中文回答内容（可用换行和项目符号）",
  "citations": [
    { "projectId": "关联项目id或空", "projectName": "关联项目名", "title": "来源标题如聊天记录/便签/待办", "quote": "简短原话摘录" }
  ],
  "suggestedActions": [
    { "label": "建议按钮文字（6~12字）", "type": "open_workspace 或 open_append 或 open_chat", "projectId": "真实存在的项目id" }
  ]
}`;

const BLOCK_REWRITE_SYSTEM_PROMPT = `你是 FlowView 文档画布的就地微改助手，负责在不改变核心事实与不虚构信息的前提下，按用户指令或快捷模式精准改写指定段落。
预设模式说明：
- soften：去除写死的绝对承诺（如100%、绝对支持、保证上线/清完），保留合理余地（如“待技术团队核实后确认”“按双方最终书面范围推进”）。
- concise：精简冗长客套，保留核心数据、结论与行动项，提炼为清晰要点。
- desensitize：彻底剥离暴露内部身份、原厂品牌或内部价格底价的表述（对照 enabledRules 规则与受众角色），改写为合规中性口径。
- custom：严格按 instruction 的要求改写，并遵守版本 enabledRules 边界。

必须返回合法 JSON 对象：
{
  "rewrittenText": "改写后的完整段落正文（保持纯文本与必要换行，勿加多余解释前后缀）",
  "summary": "10~20字中文修改说明"
}`;

const MESSAGE_CRAFT_SYSTEM_PROMPT = `你是擅长高情商、克制且不越界承诺的 B2B 销售沟通顾问。请结合真实文稿内容（标题、正文重点章节、报价总额与挂起项或待确认缺口），为销售撰写一条可直接在微信发送的话术。
语气规范：
- concise（干练简短）：1~3 句直奔核心，不堆砌虚词套话；
- polite（礼貌周全）：温暖客气但不卑不亢，留足确认与沟通余地。
硬性约束：严禁编造正文中未出现的数字或承诺；如果存在未定挂起项，须自然点明“暂留空待确认”。
必须返回合法 JSON 对象：
{
  "message": "可直接复制发送的微信话术全文"
}`;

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
      const targetList =
        selectedIds.length > 0
          ? projects.filter((p) => selectedIds.includes(p.id))
          : projects;
      const validIds = new Set(projects.map((p) => p.id));

      const raw = await callDeepSeekJson<Partial<HubQueryResult>>({
        systemPrompt: HUB_QUERY_SYSTEM_PROMPT,
        userPrompt: JSON.stringify(
          {
            command: body.command ?? "auto",
            query: clampInputText(String(body.query ?? ""), 1500),
            selectedProjectIds: selectedIds,
            projects: targetList.slice(0, 6).map((p) => ({
              id: p.id,
              code: p.code,
              name: p.name,
              sceneTag: p.sceneTag,
              status: p.status ?? "active",
              deadline: p.deadline,
              openGaps: p.gaps.filter((g) => !g.resolved).map((g) => g.text),
              versions: p.versions.map((v) => ({
                name: v.name,
                role: v.role,
                docTitle: v.docTitle,
                openIssueCount: v.issues.filter((i) => !i.resolved).length,
                highIssueTitles: v.issues
                  .filter((i) => !i.resolved && i.severity === "high")
                  .map((i) => i.title),
                quoteItems: v.quoteItems?.slice(0, 6),
                sectionsSummary: v.sections
                  .slice(0, 3)
                  .map((s) => `${s.heading}：${clampInputText(s.body, 220)}`),
              })),
              materials: p.materials.slice(0, 5).map((m) => ({
                title: m.title,
                content: clampInputText(m.content, 550),
              })),
            })),
            stickyNotes: stickyNotes
              .filter((n) => !n.done && n.content.trim())
              .slice(0, 8)
              .map((n) => ({
                content: clampInputText(n.content, 300),
                updatedAt: n.updatedAt,
              })),
          },
          null,
          2
        ),
        maxTokens: 3072,
        temperature: 0.2,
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
      const raw = await callDeepSeekJson<Partial<BlockRewriteResult>>({
        systemPrompt: BLOCK_REWRITE_SYSTEM_PROMPT,
        userPrompt: JSON.stringify(
          {
            blockId: body.blockId,
            blockLabel: body.blockLabel,
            preset: body.preset,
            instruction: clampInputText(String(body.instruction ?? ""), 600),
            text: clampInputText(String(body.text ?? ""), 4000),
            versionName: body.versionName,
            versionRole: body.versionRole,
            enabledRules: Array.isArray(body.enabledRules)
              ? (body.enabledRules as GuardrailRule[]).map((r) => ({
                  label: r.label,
                  description: r.description,
                  keywords: r.keywords,
                }))
              : [],
            materialsSummary: clampInputText(
              String(body.materialsSummary ?? ""),
              1500
            ),
          },
          null,
          2
        ),
        maxTokens: 3072,
        temperature: 0.25,
      });

      const localBackup = computeLocalFallback() as BlockRewriteResult;
      return NextResponse.json({
        engine: "deepseek",
        model: DEEPSEEK_MODEL,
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

      const raw = await callDeepSeekJson<Partial<MessageCraftResult>>({
        systemPrompt: MESSAGE_CRAFT_SYSTEM_PROMPT,
        userPrompt: JSON.stringify(
          {
            kind: body.kind === "followup" ? "followup" : "companion",
            tone: body.tone === "polite" ? "polite" : "concise",
            projectName: project.name,
            projectCode: project.code,
            deadline: project.deadline,
            version: version
              ? {
                  name: version.name,
                  role: version.role,
                  docTitle: version.docTitle,
                  introText: clampInputText(version.introText, 400),
                  sectionHeadings: version.sections.map((s) => s.heading),
                  sectionsPreview: version.sections
                    .slice(0, 3)
                    .map((s) => clampInputText(s.body, 220)),
                  quoteHeader: version.quoteHeader,
                  quoteItems: version.quoteItems,
                  footerNote: clampInputText(version.footerNote, 200),
                }
              : undefined,
            gap: gap
              ? { text: gap.text, sourceRef: gap.sourceRef }
              : undefined,
            materialsSnippet: project.materials
              .slice(0, 3)
              .map((m) => ({ title: m.title, content: clampInputText(m.content, 300) })),
          },
          null,
          2
        ),
        maxTokens: 3072,
        temperature: 0.3,
      });

      const localBackup = computeLocalFallback() as MessageCraftResult;
      return NextResponse.json({
        engine: "deepseek",
        model: DEEPSEEK_MODEL,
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
