import type {
  BlockRewritePreset,
  HubCommand,
} from "@/lib/ai/local-polish-fallback";
import {
  getProjectIssueCounts,
  getProjectUrgencyTier,
  sortProjectsByUrgency,
} from "@/lib/domain/project-urgency";
import { clampInputText } from "@/lib/ai/rate-limit";
import {
  detectHubRouteKey,
  extractTimeKeywords,
  HUB_ROUTE_LABELS,
  type HubPromptRouteKey,
} from "@/lib/domain/search-tokens";
import type {
  AudienceRole,
  GuardrailRule,
  Project,
  ProjectGap,
  ProjectVersion,
  StickyNote,
} from "@/types/flowview";

export interface PromptRouteConfig {
  routeKey: string;
  routeLabel: string;
  systemPrompt: string;
  userPrompt: string;
  maxTokens: number;
  temperature: number;
}

const HUB_JSON_CONTRACT = `
必须返回严格合法的 JSON 对象（禁止输出 Markdown 代码块以外多余文本）：
{
  "answer": "清晰、直接、分条理的中文结论（5秒可扫读）",
  "citations": [
    { "projectId": "关联项目id或空", "projectName": "关联项目名称", "title": "来源标题如截止时间/随手记/聊天记录", "quote": "关键原话或数据摘录" }
  ],
  "suggestedActions": [
    { "label": "行动按钮短文本（6~12字）", "type": "open_workspace 或 open_append 或 open_chat", "projectId": "真实存在的项目id" }
  ]
}`;

const HUB_SYSTEM_PROMPTS: Record<HubPromptRouteKey, string> = {
  schedule_todo: `你是 FlowView 的「销售日程与截止节点统筹顾问」。
你的任务是根据用户询问的具体时间节点（如“周一”“周五”“明天”“本周”“时间线”）或待办安排，从项目截止时间（deadline）、待确认事项（gaps）、随手记便签（stickyNotes）、时间线索与待修发前风险（blockingIssues）中提取可执行工作清单。
强制要求：
1. 第一句话直接点明该时间段/近期需要完成的动作，绝不允许在 deadline、gaps 或资料中明确存在该时间词时回答“未检索到”。
2. 按“① 目标时段必做截止动作 → ② 该项目当前卡点/待修越界风险 → ③ 其它相近日期项目顺手提醒”组织回答，语气干练像资深销售助理。
3. 所有项目名、截止日、风险数必须严格依据传入数据，不编造不存在的日期。${HUB_JSON_CONTRACT}`,

  memos_follow: `你是 FlowView 的「随手记便签与待办归档管家」。
你的任务是帮销售盘点首页未勾选的随手记便签（stickyNotes）以及各项目未核销的待确认事项（openGaps），判断哪条便签关联哪个已有项目（建议动作选 open_append 引导一键补充），哪些属于临时待追问事项。
要求：条理清晰、指出关联项目名与下一步最省力的处理方式，不编造事实。${HUB_JSON_CONTRACT}`,

  risk_audit_overview: `你是 FlowView 的「发前防越界合规总控」。
你的任务是梳理各项目下不同受众版本尚未修复的高危/中危风险（品牌露出、价格串台、未核实绝对承诺、A4 宽表打印截断）与待核实缺口，按“阻断外发的高危问题 → 版式/待办缺口 → 建议修复顺序”输出结论。
要求：指出具体项目名与版本名，建议动作优先指向需处理的项目工作台（open_workspace）。${HUB_JSON_CONTRACT}`,

  cross_compare: `你是 FlowView 的「多项目横向对比分析专家」。
你的任务是结合所选或跟进中的多个项目，横向对比它们的受众视角构成、报价总价与留白挂起项、核心防越界红线、截止节奏及原始沟通口径差异。
要求：对比项对齐清晰、突出“不能混用或容易搞混”的差异点，不编造金额或参数。${HUB_JSON_CONTRACT}`,

  deep_qa: `你是 FlowView 的「项目原始物料溯源问答专家」。
你的任务是严格依据传入的项目原始沟通记录（materials）、正文草稿（sections）、报价单（quoteItems）、内部核价看板（internalDealBoard）、待确认事项（gaps）与便签回答具体问题。
要求：
1. 先直接回答结论，并用 citations 附上准确出处（项目名 + 资料标题 + 原话摘录）。
2. 若现有资料中确实未记载该问题答案，才明确告知“现有物料中尚未确认，属于待核实缺口”，严禁编造原文不存在的价格或技术承诺。${HUB_JSON_CONTRACT}`,
};

export function buildHubQueryPromptConfig(params: {
  query: string;
  command?: HubCommand;
  projects: Project[];
  selectedProjectIds?: string[];
  stickyNotes?: StickyNote[];
}): PromptRouteConfig {
  const query = clampInputText(params.query.trim(), 1500);
  const selectedIds = params.selectedProjectIds ?? [];
  const targetList =
    selectedIds.length > 0
      ? params.projects.filter((p) => selectedIds.includes(p.id))
      : params.projects;
  const stickyNotes = params.stickyNotes ?? [];
  const routeKey = detectHubRouteKey(
    query,
    params.command,
    selectedIds.length
  );
  const timeKeywords = extractTimeKeywords(query);

  let userContext: Record<string, unknown>;

  if (routeKey === "schedule_todo") {
    const sorted = sortProjectsByUrgency(targetList);
    userContext = {
      intent: "schedule_todo",
      query,
      focusTimeWords: timeKeywords,
      projects: sorted.slice(0, 8).map((p) => {
        const { highRisks, totalIssues, openGaps } = getProjectIssueCounts(p);
        const timeMaterialClues = p.materials
          .flatMap((m) =>
            m.content
              .split(/\r?\n/)
              .map((line) => line.trim())
              .filter(
                (line) =>
                  line &&
                  (timeKeywords.some((tw) => line.includes(tw)) ||
                    /周一|周二|周三|周四|周五|明天|今天|本周|下周|点前|17:00|deadline|截/.test(
                      line
                    ))
              )
              .map((line) => `${m.title}：${line.slice(0, 120)}`)
          )
          .slice(0, 4);

        return {
          id: p.id,
          code: p.code,
          name: p.name,
          status: p.status ?? "active",
          urgency: getProjectUrgencyTier(p),
          deadline: p.deadline || "未设置截止时间",
          stats: { highRisks, totalIssues, openGaps },
          openGaps: p.gaps
            .filter((g) => !g.resolved)
            .map((g) => ({ text: g.text, sourceRef: g.sourceRef })),
          blockingIssues: p.versions.flatMap((v) =>
            v.issues
              .filter((i) => !i.resolved && i.severity === "high")
              .slice(0, 3)
              .map((i) => `${v.name}：${i.title}`)
          ),
          timeMaterialClues,
        };
      }),
      undoneStickyNotes: stickyNotes
        .filter((n) => !n.done && n.content.trim())
        .slice(0, 8)
        .map((n) => ({
          content: clampInputText(n.content, 240),
          updatedAt: n.updatedAt,
        })),
    };
  } else if (routeKey === "memos_follow") {
    userContext = {
      intent: "memos_follow",
      query,
      stickyNotes: stickyNotes.slice(0, 12).map((n) => ({
        done: n.done,
        content: clampInputText(n.content, 260),
        updatedAt: n.updatedAt,
      })),
      projects: targetList.slice(0, 8).map((p) => ({
        id: p.id,
        code: p.code,
        name: p.name,
        status: p.status ?? "active",
        deadline: p.deadline,
        openGaps: p.gaps
          .filter((g) => !g.resolved)
          .map((g) => ({ text: g.text, sourceRef: g.sourceRef })),
      })),
    };
  } else if (routeKey === "risk_audit_overview") {
    userContext = {
      intent: "risk_audit_overview",
      query,
      projects: targetList
        .filter((p) => p.status !== "completed")
        .slice(0, 6)
        .map((p) => ({
          id: p.id,
          code: p.code,
          name: p.name,
          deadline: p.deadline,
          versions: p.versions.map((v) => ({
            name: v.name,
            role: v.role,
            printOrientation: v.printOrientation,
            openIssues: v.issues
              .filter((i) => !i.resolved)
              .map((i) => ({
                severity: i.severity,
                category: i.category,
                title: i.title,
                matchedText: i.matchedText,
              })),
          })),
          openGaps: p.gaps
            .filter((g) => !g.resolved)
            .map((g) => g.text),
        })),
    };
  } else if (routeKey === "cross_compare") {
    userContext = {
      intent: "cross_compare",
      query,
      selectedProjectIds: selectedIds,
      projects: targetList.slice(0, 5).map((p) => ({
        id: p.id,
        code: p.code,
        name: p.name,
        sceneTag: p.sceneTag,
        deadline: p.deadline,
        versions: p.versions.map((v) => ({
          name: v.name,
          role: v.role,
          docTitle: v.docTitle,
          enabledRules: v.rules
            .filter((r) => r.enabled)
            .map((r) => r.label),
          quoteHeader: v.quoteHeader,
          quoteItems: v.quoteItems,
          internalDealBoard: v.internalDealBoard,
        })),
        openGaps: p.gaps.filter((g) => !g.resolved).map((g) => g.text),
        materialKeyPoints: p.materials.slice(0, 4).map((m) => ({
          title: m.title,
          content: clampInputText(m.content, 420),
        })),
      })),
    };
  } else {
    // deep_qa: full fidelity materials for selected/active projects
    const matBudget = targetList.length <= 1 ? 1100 : 520;
    userContext = {
      intent: "deep_qa",
      query,
      selectedProjectIds: selectedIds,
      projects: targetList.slice(0, 5).map((p) => ({
        id: p.id,
        code: p.code,
        name: p.name,
        sceneTag: p.sceneTag,
        status: p.status ?? "active",
        deadline: p.deadline,
        openGaps: p.gaps
          .filter((g) => !g.resolved)
          .map((g) => ({ text: g.text, sourceRef: g.sourceRef })),
        versions: p.versions.map((v) => ({
          name: v.name,
          role: v.role,
          docTitle: v.docTitle,
          openIssueCount: v.issues.filter((i) => !i.resolved).length,
          quoteItems: v.quoteItems?.slice(0, 6),
          internalDealBoard: v.internalDealBoard,
          sectionsSummary: v.sections
            .slice(0, 3)
            .map((s) => `${s.heading}：${clampInputText(s.body, 220)}`),
        })),
        materials: p.materials.slice(0, 6).map((m) => ({
          title: m.title,
          timestamp: m.timestamp,
          content: clampInputText(m.content, matBudget),
        })),
      })),
      stickyNotes: stickyNotes
        .filter((n) => !n.done && n.content.trim())
        .slice(0, 6)
        .map((n) => ({
          content: clampInputText(n.content, 240),
          updatedAt: n.updatedAt,
        })),
    };
  }

  return {
    routeKey,
    routeLabel: HUB_ROUTE_LABELS[routeKey],
    systemPrompt: HUB_SYSTEM_PROMPTS[routeKey],
    userPrompt: JSON.stringify(userContext, null, 2),
    maxTokens: 4096,
    temperature: 0.2,
  };
}

export function buildBlockRewritePromptConfig(params: {
  blockId: string;
  blockLabel?: string;
  text: string;
  preset: BlockRewritePreset;
  instruction?: string;
  versionName?: string;
  versionRole?: AudienceRole;
  enabledRules?: GuardrailRule[];
  materialsSummary?: string;
}): PromptRouteConfig {
  const roleLabel =
    params.versionRole === "client"
      ? "客户对外（严格白标与防绝对承诺）"
      : params.versionRole === "partner"
        ? "合作/渠道（对齐分工与挂起边界）"
        : "内部推进（清晰直白）";

  const presetInstructions: Record<BlockRewritePreset, string> = {
    soften: `任务：将段落中的写死指标、绝对排期或过度承诺（如“100%”“保证”“一定”“直接支持”）改为留有书面核实余地的专业克制措辞，不改变客观已确认事实。`,
    concise: `任务：去除冗长寒暄与重复修饰，保留所有关键时间码、数字、编号与核心结论，提炼成清晰易扫读的简洁要点。`,
    desensitize: `任务：对照已启用规则（enabledRules）与「${roleLabel}」视角边界，彻底剥离或中性改写可能暴露原厂品牌、内部研发称谓或内部底价/敏感金额的表述。`,
    custom: `任务：严格按用户自定义指令（${clampInputText(params.instruction ?? "", 300)}）改写段落，并同时遵守「${roleLabel}」角色与已启用规则边界。`,
  };

  return {
    routeKey: `block_${params.preset}`,
    routeLabel: `段落微改 (${params.preset})`,
    systemPrompt: `你是 FlowView 文档画布的专项微改编辑。
${presetInstructions[params.preset]}
严禁编造原文中不存在的数字或承诺；仅返回改写后的完整段落文本。
必须返回严格合法 JSON：
{
  "rewrittenText": "改写后的正文（保留必要换行，不附多余前后说明）",
  "summary": "10~20字中文修改说明"
}`,
    userPrompt: JSON.stringify(
      {
        blockId: params.blockId,
        blockLabel: params.blockLabel,
        versionName: params.versionName,
        versionRole: roleLabel,
        enabledRules: (params.enabledRules ?? []).map((r) => ({
          label: r.label,
          description: r.description,
          keywords: r.keywords,
        })),
        originalText: clampInputText(params.text, 4000),
        customInstruction: clampInputText(params.instruction ?? "", 600),
        materialsSummary: clampInputText(params.materialsSummary ?? "", 1200),
      },
      null,
      2
    ),
    maxTokens: 3072,
    temperature: 0.25,
  };
}

export function buildMessageCraftPromptConfig(params: {
  kind: "companion" | "followup";
  tone: "concise" | "polite";
  project: Project;
  version?: ProjectVersion;
  gap?: ProjectGap;
}): PromptRouteConfig {
  const toneDesc =
    params.tone === "concise"
      ? "干练简短（1~3 句直奔要点，不堆砌虚词套话）"
      : "礼貌周全（温暖客气、留足确认与沟通余地，但不卑不亢）";

  let scenarioInstruction = "";
  if (params.kind === "followup") {
    scenarioInstruction = `当前为「待确认缺口追问场景」。请结合该缺失事项与原始来源，以${toneDesc}语气拟一条微信追问消息，帮助销售向对应同事或合作方快速拿回准确口径（严禁在对外版本尚未确认前擅自替对方拍板）。`;
  } else if (params.version?.role === "client") {
    scenarioInstruction = `当前为「面向客户/最终业主发送交付件时的伴随微信话术」。语气要求：${toneDesc}。严禁泄露内部底价、成本核算或已规则屏蔽的品牌身份，若有待核实事项不得写死绝对承诺，自然引导对方审阅确认格式与要点。`;
  } else if (params.version?.role === "partner") {
    scenarioInstruction = `当前为「面向合作方/渠道单独发送方案或报价时的伴随微信话术」。语气要求：${toneDesc}。自然点明抬头锁定与已确认分项合计，如有价格留空挂起项须显式提醒暂留白待补，并提示已与最终客户版拆开发送。`;
  } else {
    scenarioInstruction = `当前为「面向内部同事/领导同步推进单时的微信留言」。语气要求：${toneDesc}。直奔核价差异、待定底价/排期或新捕获商机，请求关键拍板反馈。`;
  }

  return {
    routeKey: `msg_${params.kind}_${params.tone}`,
    routeLabel: `话术定制 (${params.kind === "followup" ? "追问" : "伴随"})`,
    systemPrompt: `你是深谙 B2B 销售实战的沟通顾问。
${scenarioInstruction}
硬性规范：严禁编造正文中不存在的价格或承诺。
必须返回合法 JSON：{ "message": "可直接复制发送的微信话术全文" }`,
    userPrompt: JSON.stringify(
      {
        projectName: params.project.name,
        projectCode: params.project.code,
        deadline: params.project.deadline,
        version: params.version
          ? {
              name: params.version.name,
              role: params.version.role,
              docTitle: params.version.docTitle,
              introText: clampInputText(params.version.introText, 400),
              sectionHeadings: params.version.sections.map((s) => s.heading),
              sectionsPreview: params.version.sections
                .slice(0, 3)
                .map((s) => clampInputText(s.body, 220)),
              quoteHeader: params.version.quoteHeader,
              quoteItems: params.version.quoteItems,
              footerNote: clampInputText(params.version.footerNote, 200),
            }
          : undefined,
        gap: params.gap
          ? { text: params.gap.text, sourceRef: params.gap.sourceRef }
          : undefined,
        materialsSnippet: params.project.materials.slice(0, 3).map((m) => ({
          title: m.title,
          content: clampInputText(m.content, 280),
        })),
      },
      null,
      2
    ),
    maxTokens: 3072,
    temperature: 0.3,
  };
}
