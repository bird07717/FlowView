import {
  getProjectIssueCounts,
  getProjectUrgencyTier,
  sortProjectsByUrgency,
} from "@/lib/domain/project-urgency";
import {
  buildGapFollowUpDraft,
  buildOutboundCompanionNote,
} from "@/lib/domain/sales-collab-kit";
import {
  detectHubRouteKey,
  extractSearchTokens,
  extractTimeKeywords,
  HUB_ROUTE_LABELS,
} from "@/lib/domain/search-tokens";
import type {
  AudienceRole,
  GuardrailRule,
  Project,
  ProjectGap,
  ProjectVersion,
  StickyNote,
} from "@/types/flowview";

export type PolishTask =
  | "hub_query"
  | "block_rewrite"
  | "message_craft"
  | "adapt_version";

export type BlockRewritePreset = "soften" | "concise" | "desensitize" | "custom";

export type HubCommand =
  | "auto"
  | "ask"
  | "timeline"
  | "memos"
  | "risks"
  | "compare";

export interface HubCitation {
  projectId?: string;
  projectName?: string;
  title: string;
  quote: string;
}

export interface HubSuggestedAction {
  label: string;
  type: "open_workspace" | "open_append" | "open_chat";
  projectId: string;
  payload?: string;
}

export interface HubQueryResult {
  routeLabel?: string;
  answer: string;
  citations: HubCitation[];
  suggestedActions: HubSuggestedAction[];
}

export interface BlockRewriteResult {
  rewrittenText: string;
  summary: string;
}

export interface MessageCraftResult {
  message: string;
}

export interface AdaptVersionResult {
  docHeaderBrand: string;
  docTitle: string;
  docSubtitle: string;
  introText: string;
  sections: { id: string; heading: string; body: string }[];
  footerNote: string;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function stripGenericPricingClauses(text: string): string {
  return text
    .replace(
      /[^\n。；;]*?(?:\d+(?:\.\d+)?\s*(?:万元?|万|元)|打包价|参考价|报价|结算底价|内部底价|成本价|渠道价|差旅另计)[^\n。；;]*[，。；;]?/g,
      ""
    )
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function sanitizeTextByRules(
  text: string,
  enabledRules: GuardrailRule[] = [],
  role: AudienceRole = "client"
): { next: string; changed: boolean } {
  let next = text;

  const hasMaskBrand =
    role === "client" || enabledRules.some((r) => r.type === "mask_brand");
  const hasBlockPrice =
    role === "client" || enabledRules.some((r) => r.type === "block_price");

  // Strip keywords explicitly declared on active guardrail rules
  const bannedKeywords = enabledRules
    .flatMap((r) => r.keywords ?? [])
    .map((k) => k.trim())
    .filter((k) => k.length >= 2)
    .sort((a, b) => b.length - a.length);

  for (const kw of bannedKeywords) {
    if (next.includes(kw)) {
      const re = new RegExp(escapeRegExp(kw), "g");
      next = next.replace(re, role === "client" ? "指定方案" : "相关项");
    }
  }

  if (hasMaskBrand) {
    next = next
      .replace(/(?:我们原厂|我司原厂|原厂研发团队|研发团队|内部研发)/g, "专业技术团队")
      .replace(/(?:公司简介|企业简介|公司介绍|荣誉墙)[^，。；\n]*/g, "");
  }

  if (hasBlockPrice) {
    next = stripGenericPricingClauses(next);
    if (!next) {
      next = "具体商务条款与分项明细请以单独确认的独立报价文件为准。";
    }
  }

  next = next
    .replace(/[，,]\s*[，,]+/g, "，")
    .replace(/^[，,、。\s]+/, "")
    .trim();

  return { next: next || text, changed: next !== text };
}

function softenText(text: string): { next: string; changed: boolean } {
  let next = text
    .replace(/100%\s*(?:支持|保证|达成|兼容|可用|完成)/g, "按最终核实范围支持")
    .replace(/绝对支持/g, "预计可支持（待实测核对清单）")
    .replace(/(?:直接|必然|肯定|一定|保证)能够?/g, "计划协同安排")
    .replace(/保证([^，。；\n]{2,18})/g, "争取按核定边界推进$1")
    .replace(/写死/g, "暂作约定");

  if (
    next === text &&
    !/待.*?核实|最终.*?确认|沟通为准/.test(next) &&
    next.trim().length > 0
  ) {
    const cleanEnd = next.trim().replace(/[。；;]+$/, "");
    next = `${cleanEnd}；具体边界与排期以双方最终书面核对结果为准。`;
  }

  return { next, changed: next !== text };
}

function conciseText(text: string): { next: string; changed: boolean } {
  const cleaned = text
    .replace(
      /(?:为了更好地|需要特别说明的是|值得一提的是|众所周知|在此基础上|总体而言)[，,]?/g,
      ""
    )
    .replace(/[ \t]+/g, " ")
    .trim();

  const parts = cleaned
    .split(/[\n。；;]+/)
    .map((s) => s.replace(/^\d+[.、]\s*|^[•\-]\s*/, "").trim())
    .filter(Boolean);

  if (parts.length >= 2) {
    const numbered = parts
      .map((p, idx) => `${idx + 1}. ${p}`)
      .join("\n");
    return { next: numbered, changed: numbered !== text };
  }

  return { next: cleaned, changed: cleaned !== text };
}

export function runLocalBlockRewrite(params: {
  blockId: string;
  blockLabel?: string;
  text: string;
  preset: BlockRewritePreset;
  instruction?: string;
  versionRole?: AudienceRole;
  enabledRules?: GuardrailRule[];
}): BlockRewriteResult {
  const raw = params.text ?? "";
  const rules = params.enabledRules ?? [];
  const role = params.versionRole ?? "client";
  const label = params.blockLabel || "当前段落";

  if (!raw.trim()) {
    return {
      rewrittenText: raw,
      summary: `${label}内容为空，未做改动`,
    };
  }

  if (params.preset === "soften") {
    const { next } = softenText(raw);
    return {
      rewrittenText: next,
      summary: `已将${label}中的绝对承诺改写为稳妥留余地口径`,
    };
  }

  if (params.preset === "concise") {
    const { next } = conciseText(raw);
    return {
      rewrittenText: next,
      summary: `已精简提炼${label}为清晰要点`,
    };
  }

  if (params.preset === "desensitize") {
    const { next } = sanitizeTextByRules(raw, rules, role);
    return {
      rewrittenText: next,
      summary: `已清理${label}中的敏感品牌、内部身份与报价线索`,
    };
  }

  // Custom instruction fallback
  const inst = (params.instruction ?? "").trim();
  let working = raw;
  const actions: string[] = [];

  const banMatch = inst.match(/(?:去掉|删掉|移除|别提|禁提)[“"'「]?([^”"'」，。；\s]{2,14})[”"'」]?/);
  if (banMatch?.[1]) {
    working = working.replaceAll(banMatch[1], "");
    actions.push(`已去掉「${banMatch[1]}」`);
  }

  if (/脱敏|敏感|报价|价格|底价|公司名|品牌|白标/.test(inst)) {
    working = sanitizeTextByRules(working, rules, role).next;
    actions.push("已脱敏隔离敏感表述");
  }
  if (/稳妥|委婉|保守|留余地|防越界|别写死|承诺/.test(inst)) {
    working = softenText(working).next;
    actions.push("已收紧绝对承诺口径");
  }
  if (/精简|简短|缩短|要点|条目|总结|浓缩/.test(inst)) {
    working = conciseText(working).next;
    actions.push("已精简条理");
  }

  if (actions.length === 0) {
    working = conciseText(softenText(working).next).next;
    actions.push("已按稳妥、清晰口径完成润色");
  }

  return {
    rewrittenText: working,
    summary: actions.join(" · "),
  };
}

export function runLocalMessageCraft(params: {
  kind: "companion" | "followup";
  tone: "concise" | "polite";
  project: Project;
  version?: ProjectVersion;
  gap?: ProjectGap;
}): MessageCraftResult {
  if (params.kind === "followup" && params.gap) {
    const base = buildGapFollowUpDraft(params.project, params.gap);
    if (params.tone === "concise") {
      const compact = base.draft
        .replace(/您好[，,]?/g, "，")
        .replace(/麻烦您[^。]*。?/g, "请帮忙确认后同步，谢谢。")
        .replace(/方便时请核实反馈。?/g, "请确认后回复。");
      return { message: compact.replace(/^，/, "").trim() };
    }
    return {
      message: `${base.draft.replace(/[。]+$/, "")}。如有补充背景或最新安排，欢迎随时与我同步，辛苦您啦！`,
    };
  }

  const version =
    params.version ??
    params.project.versions.find(
      (v) => v.id === params.project.activeVersionId
    ) ??
    params.project.versions[0];

  if (!version) {
    return {
      message: `您好，关于【${params.project.name}】的最新沟通文件已整理好，请查收核对。`,
    };
  }

  const base = buildOutboundCompanionNote(params.project, version);
  const firstHeading = version.sections[0]?.heading
    ?.replace(/^[一二三四五六七八九十\d]+[、.\s]*/, "")
    .trim();

  if (params.tone === "concise") {
    const titleShort = version.docTitle.replace(/（.*?）|\(.*?\)/g, "").trim();
    const parts: string[] = [`发您最新《${titleShort}》`];
    if (firstHeading) parts.push(`聚焦「${firstHeading}」`);
    if (version.role === "partner" && version.quoteItems?.length) {
      const confirmedTotal = version.quoteItems.reduce(
        (sum, q) => sum + (q.unitPrice !== null ? q.unitPrice * q.qty : 0),
        0
      );
      const pending = version.quoteItems.filter((q) => q.unitPrice === null);
      parts.push(
        pending.length > 0
          ? `已确认项合计 ¥${confirmedTotal.toLocaleString("zh-CN")}，${pending.map((p) => p.name).join("、")}暂留空待补`
          : `共 ${version.quoteItems.length} 项合计 ¥${confirmedTotal.toLocaleString("zh-CN")}`
      );
    }
    parts.push("请核对是否有需要调整处");
    return { message: `${parts.join("，")}。` };
  }

  const extraPoint = firstHeading ? `本次重点梳理了「${firstHeading}」，` : "";
  return {
    message: `${base.message.replace(/[。]+$/, "")}。${extraPoint}您方便时审阅反馈，如有需要补充或修改的地方我随时调整。`,
  };
}

export function runLocalAdaptVersion(params: {
  sourceVersion: ProjectVersion;
  projectName: string;
  targetName: string;
  targetRole: AudienceRole;
  targetNotes: string;
}): AdaptVersionResult {
  const { sourceVersion, projectName, targetName, targetRole, targetNotes } =
    params;

  const syntheticRules: GuardrailRule[] = targetNotes.trim()
    ? [
        {
          id: "adapt-rule",
          label: "新增版本边界",
          type: targetRole === "client" ? "mask_brand" : "custom_semantic",
          enabled: true,
          description: targetNotes.trim(),
        },
        ...(targetRole === "client"
          ? [
              {
                id: "adapt-price",
                label: "价格隔离",
                type: "block_price" as const,
                enabled: true,
                description: "禁止对外出现价格数字",
              },
            ]
          : []),
      ]
    : sourceVersion.rules.filter((r) => r.enabled);

  const shouldSanitize = targetRole === "client";

  const adaptText = (txt: string) => {
    let out = txt;
    if (shouldSanitize) {
      out = sanitizeTextByRules(out, syntheticRules, "client").next;
      out = softenText(out).next;
    }
    return out;
  };

  const docHeaderBrand =
    targetRole === "client"
      ? `${projectName}项目交付组`
      : targetRole === "partner"
        ? "合作渠道专供 · 报价与方案核对单"
        : `${projectName} · 内部协同与风险推进单`;

  const docSubtitle = `面向「${targetName}」定制视角`;

  const sections = sourceVersion.sections.map((s, idx) => ({
    id: `sec-adapt-${Date.now().toString(36)}-${idx}`,
    heading: s.heading,
    body: adaptText(s.body),
  }));

  const footerNote = shouldSanitize
    ? "注：本页按对外审阅边界整理，具体商业条款与未核实排期另行书面确认。"
    : targetRole === "partner"
      ? "注：本文件供合作方内部核对报价与边界使用，勿直接转发最终业主。"
      : sourceVersion.footerNote;

  return {
    docHeaderBrand,
    docTitle: sourceVersion.docTitle,
    docSubtitle,
    introText: adaptText(sourceVersion.introText),
    sections,
    footerNote,
  };
}

export function runLocalHubQuery(params: {
  query: string;
  command?: HubCommand;
  projects: Project[];
  selectedProjectIds?: string[];
  stickyNotes?: StickyNote[];
}): HubQueryResult {
  const query = params.query.trim();
  const projects = params.projects;
  const stickyNotes = params.stickyNotes ?? [];
  const selectedIds = (params.selectedProjectIds ?? []).filter((id) =>
    projects.some((p) => p.id === id)
  );
  const selectedProjects =
    selectedIds.length > 0
      ? projects.filter((p) => selectedIds.includes(p.id))
      : [];
  const targetProjects =
    selectedProjects.length > 0
      ? selectedProjects
      : projects.filter((p) => p.status !== "completed");
  const pool = targetProjects.length > 0 ? targetProjects : projects;

  const routeKey = detectHubRouteKey(
    query,
    params.command,
    selectedProjects.length
  );
  const routeLabel = HUB_ROUTE_LABELS[routeKey];
  const citations: HubCitation[] = [];
  const suggestedActions: HubSuggestedAction[] = [];

  if (routeKey === "schedule_todo") {
    const timeKeywords = extractTimeKeywords(query);
    const scopeProjects = selectedProjects.length > 0 ? selectedProjects : projects;
    const sorted = sortProjectsByUrgency(scopeProjects);

    // 1. If user asked about a specific day/time (e.g. "周一", "明天", "周五"), extract exact matches first
    if (timeKeywords.length > 0) {
      const matchedItems: Array<{
        project: Project;
        reasons: string[];
      }> = [];

      for (const p of sorted) {
        const reasons: string[] = [];
        if (p.deadline && timeKeywords.some((tk) => p.deadline!.includes(tk))) {
          reasons.push(`截止节点：${p.deadline}`);
          citations.push({
            projectId: p.id,
            projectName: p.name,
            title: "项目截止时间",
            quote: p.deadline,
          });
        }

        for (const g of p.gaps) {
          if (g.resolved) continue;
          const combinedGap = `${g.text} ${g.sourceRef}`;
          if (timeKeywords.some((tk) => combinedGap.includes(tk))) {
            reasons.push(`待确认事项：${g.text}`);
            citations.push({
              projectId: p.id,
              projectName: p.name,
              title: "待确认事项",
              quote: g.sourceRef || g.text,
            });
          }
        }

        for (const m of p.materials) {
          const hitLine = m.content
            .split(/\r?\n/)
            .map((l) => l.trim())
            .find((l) => l && timeKeywords.some((tk) => l.includes(tk)));
          if (hitLine) {
            if (reasons.length < 3) {
              reasons.push(`记录线索（${m.title}）：${hitLine.slice(0, 90)}`);
            }
            citations.push({
              projectId: p.id,
              projectName: p.name,
              title: m.title,
              quote: hitLine.slice(0, 120),
            });
            break;
          }
        }

        if (reasons.length > 0) {
          matchedItems.push({ project: p, reasons });
        }
      }

      const matchedNotes = stickyNotes.filter(
        (n) =>
          !n.done &&
          n.content.trim() &&
          timeKeywords.some((tk) => n.content.includes(tk))
      );
      for (const n of matchedNotes) {
        citations.push({
          title: "首页随手记便签",
          quote: n.content.trim().slice(0, 120),
        });
      }

      if (matchedItems.length > 0 || matchedNotes.length > 0) {
        const focusLabel = timeKeywords[0];
        const blocks: string[] = [];

        matchedItems.forEach(({ project: p, reasons }, idx) => {
          const { highRisks, totalIssues, openGaps } = getProjectIssueCounts(p);
          const uniqueReasons = Array.from(new Set(reasons));
          blocks.push(
            `${idx + 1}. 【${p.name}（${p.code}）】\n${uniqueReasons
              .map((r) => `   • ${r}`)
              .join("\n")}\n   • 发前状态：${
              highRisks > 0
                ? `尚有 ${highRisks} 项高危问题（共 ${totalIssues} 处待改）和 ${openGaps} 项待办，发送前建议先进工作台处理`
                : `高危越界已清零（${openGaps} 项待办跟进中）`
            }`
          );
          if (suggestedActions.length < 3) {
            suggestedActions.push({
              label: `处理「${p.name.slice(0, 12)}${p.name.length > 12 ? "…" : ""}」`,
              type: "open_workspace",
              projectId: p.id,
            });
          }
        });

        if (matchedNotes.length > 0) {
          blocks.push(
            `• 关联随手记便签：${matchedNotes.map((n) => n.content.trim()).join("；")}`
          );
        }

        const otherUrgent = sorted
          .filter(
            (p) =>
              p.status !== "completed" &&
              !matchedItems.some((m) => m.project.id === p.id) &&
              Boolean(p.deadline)
          )
          .slice(0, 2);
        const otherNote =
          otherUrgent.length > 0
            ? `\n\n其它在跟项目节点参考：\n${otherUrgent
                .map((p) => `• ${p.name}（${p.code}）：${p.deadline}`)
                .join("\n")}`
            : "";

        return {
          routeLabel,
          answer: `针对「${focusLabel}」共命中 ${matchedItems.length} 个重点推进项目：\n${blocks.join("\n")}${otherNote}`,
          citations: citations.slice(0, 4),
          suggestedActions,
        };
      }
    }

    // 2. General timeline / urgency overview
    const lines = sorted.map((p) => {
      const tier = getProjectUrgencyTier(p);
      const { highRisks, openGaps } = getProjectIssueCounts(p);
      const tag =
        tier === "completed" ? "已完结" : tier === "urgent" ? "加急" : "跟进中";
      const deadlineStr = p.deadline ? `截止：${p.deadline}` : "暂未设截止日";
      return `• [${tag}] ${p.name}（${p.code}）— ${deadlineStr} · ${highRisks} 项高危风险 / ${openGaps} 项待办`;
    });

    const topUrgent = sorted
      .filter((p) => p.status !== "completed")
      .slice(0, 3);
    for (const p of topUrgent) {
      suggestedActions.push({
        label: `处理「${p.name.slice(0, 12)}${p.name.length > 12 ? "…" : ""}」`,
        type: "open_workspace",
        projectId: p.id,
      });
    }

    return {
      routeLabel,
      answer:
        lines.length > 0
          ? `当前共梳理 ${sorted.length} 个项目时间线与紧急度排序：\n${lines.join("\n")}`
          : "当前工作台暂无项目记录，可切换下方模式至「整理新项目」快速创建。",
      citations: citations.slice(0, 4),
      suggestedActions,
    };
  }

  if (routeKey === "memos_follow") {
    const undone = stickyNotes.filter((n) => !n.done && n.content.trim());
    const openGapEntries = pool.flatMap((p) =>
      p.gaps
        .filter((g) => !g.resolved)
        .map((g) => ({ project: p, gap: g }))
    );

    const lines: string[] = [];
    if (undone.length > 0) {
      lines.push(`随手记未处理便签（${undone.length} 条）：`);
      undone.slice(0, 5).forEach((n, idx) => {
        lines.push(`  ${idx + 1}. ${n.content.trim()}（${n.updatedAt}）`);
      });
    } else {
      lines.push("随手记便签已全部处理完毕。");
    }

    if (openGapEntries.length > 0) {
      lines.push(`\n各项目未核销待办缺口（${openGapEntries.length} 项）：`);
      openGapEntries.slice(0, 5).forEach(({ project, gap }) => {
        lines.push(`  • 【${project.name}】${gap.text}`);
        citations.push({
          projectId: project.id,
          projectName: project.name,
          title: "待确认事项",
          quote: gap.sourceRef || gap.text,
        });
      });
    }

    const seenProj = new Set<string>();
    for (const { project } of openGapEntries) {
      if (seenProj.has(project.id)) continue;
      seenProj.add(project.id);
      suggestedActions.push({
        label: `去补充「${project.name.slice(0, 11)}${project.name.length > 11 ? "…" : ""}」`,
        type: "open_append",
        projectId: project.id,
        payload: undone[0]?.content.trim(),
      });
      if (suggestedActions.length >= 3) break;
    }

    return {
      routeLabel,
      answer: lines.join("\n"),
      citations: citations.slice(0, 4),
      suggestedActions,
    };
  }

  if (routeKey === "risk_audit_overview") {
    const summaryLines: string[] = [];
    for (const p of pool) {
      const { highRisks, totalIssues, openGaps } = getProjectIssueCounts(p);
      if (totalIssues === 0 && openGaps === 0) continue;
      summaryLines.push(
        `• ${p.name}（${p.code}）：${highRisks} 项高危越界 / 共 ${totalIssues} 处待改，另有 ${openGaps} 项待确认事项`
      );
      const firstOpen = p.versions
        .flatMap((v) => v.issues)
        .find((i) => !i.resolved);
      if (firstOpen) {
        citations.push({
          projectId: p.id,
          projectName: p.name,
          title: firstOpen.title,
          quote: firstOpen.reason,
        });
      }
      if (suggestedActions.length < 3) {
        suggestedActions.push({
          label: `去修复「${p.name.slice(0, 11)}${p.name.length > 11 ? "…" : ""}」`,
          type: "open_workspace",
          projectId: p.id,
        });
      }
    }

    return {
      routeLabel,
      answer:
        summaryLines.length > 0
          ? `为您汇总当前尚未清零的发前风险与待办事项：\n${summaryLines.join("\n")}`
          : "当前范围内的项目发前风险与待办事项均已清零，可放心安排外发。",
      citations: citations.slice(0, 4),
      suggestedActions,
    };
  }

  const tokens = extractSearchTokens(query);

  if (routeKey === "cross_compare" && pool.length >= 2) {
    const compareLines = pool.slice(0, 4).map((p) => {
      const { highRisks, openGaps } = getProjectIssueCounts(p);
      const quoteTotals = p.versions
        .filter((v) => v.quoteItems && v.quoteItems.length > 0)
        .map((v) => {
          const sum = (v.quoteItems ?? []).reduce(
            (acc, q) => acc + (q.unitPrice !== null ? q.unitPrice * q.qty : 0),
            0
          );
          const pendingCnt = (v.quoteItems ?? []).filter(
            (q) => q.unitPrice === null
          ).length;
          return `${v.name} ¥${sum.toLocaleString("zh-CN")}${pendingCnt > 0 ? `（含 ${pendingCnt} 项待定）` : ""}`;
        });
      const quoteInfo =
        quoteTotals.length > 0 ? `报价：${quoteTotals.join("；")}` : "无报价单";
      return `• ${p.name}（${p.code}）：截止 ${p.deadline || "未设定"}｜${p.versions.length} 个视角版本｜${quoteInfo}｜风险 ${highRisks} / 待办 ${openGaps}`;
    });

    if (tokens.length > 0) {
      for (const p of pool) {
        for (const m of p.materials) {
          const hitLine = m.content
            .split(/\r?\n/)
            .map((l) => l.trim())
            .find((l) =>
              l && tokens.some((tok) => l.toLowerCase().includes(tok.toLowerCase()))
            );
          if (hitLine) {
            citations.push({
              projectId: p.id,
              projectName: p.name,
              title: m.title,
              quote: hitLine.slice(0, 120),
            });
            break;
          }
        }
      }
    }

    pool.slice(0, 3).forEach((p) => {
      suggestedActions.push({
        label: `进入「${p.name.slice(0, 10)}${p.name.length > 10 ? "…" : ""}」`,
        type: "open_workspace",
        projectId: p.id,
      });
    });

    return {
      routeLabel,
      answer: `已为您对比 ${Math.min(pool.length, 4)} 个关联项目核心状态与口径：\n${compareLines.join("\n")}${
        citations.length > 0
          ? `\n\n围绕「${tokens.slice(0, 3).join("、")}」共检索到 ${citations.length} 条原话依据（见下方溯源引用）。`
          : ""
      }`,
      citations: citations.slice(0, 4),
      suggestedActions,
    };
  }

  // deep_qa: full search across deadlines, gaps, materials, versions & stickyNotes using Chinese tokens
  const matchesTokens = (haystack: string) => {
    const lower = haystack.toLowerCase();
    return tokens.some((tok) => lower.includes(tok.toLowerCase()));
  };

  for (const p of pool) {
    if (tokens.length > 0 && p.deadline && matchesTokens(p.deadline)) {
      citations.push({
        projectId: p.id,
        projectName: p.name,
        title: "项目截止时间",
        quote: p.deadline,
      });
    }

    for (const g of p.gaps) {
      if (tokens.length > 0 && matchesTokens(`${g.text} ${g.sourceRef}`)) {
        citations.push({
          projectId: p.id,
          projectName: p.name,
          title: g.resolved ? "已核销待办" : "待确认事项",
          quote: g.sourceRef || g.text,
        });
      }
      if (citations.length >= 5) break;
    }

    for (const m of p.materials) {
      const lines = m.content
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      for (const line of lines) {
        if (tokens.length > 0 && matchesTokens(line)) {
          citations.push({
            projectId: p.id,
            projectName: p.name,
            title: m.title,
            quote: line.slice(0, 130),
          });
          break;
        }
      }
      if (citations.length >= 5) break;
    }

    for (const v of p.versions) {
      if (citations.length >= 5) break;
      const versionSnippets = [
        v.introText,
        v.footerNote,
        ...v.sections.map((s) => `${s.heading}：${s.body}`),
      ];
      const hitVer = versionSnippets.find(
        (txt) => tokens.length > 0 && matchesTokens(txt)
      );
      if (hitVer) {
        citations.push({
          projectId: p.id,
          projectName: p.name,
          title: `${v.name}文稿`,
          quote: hitVer.replace(/\s+/g, " ").slice(0, 120),
        });
      }
    }
    if (citations.length >= 5) break;
  }

  for (const n of stickyNotes) {
    if (n.content.trim() && tokens.length > 0 && matchesTokens(n.content)) {
      citations.push({
        title: "首页随手记便签",
        quote: n.content.trim().slice(0, 120),
      });
    }
  }

  const anchorProjects = selectedProjects.length > 0 ? selectedProjects : pool;
  anchorProjects.slice(0, 3).forEach((p) => {
    suggestedActions.push({
      label: `打开「${p.name.slice(0, 11)}${p.name.length > 11 ? "…" : ""}」`,
      type: "open_workspace",
      projectId: p.id,
    });
  });

  if (citations.length === 0) {
    const scopeText =
      selectedProjects.length > 0
        ? selectedProjects.map((p) => `「${p.name}」`).join("、")
        : `当前 ${pool.length} 个在跟项目`;
    const fallbackOverview = anchorProjects
      .slice(0, 3)
      .map((p) => {
        const { highRisks, openGaps } = getProjectIssueCounts(p);
        return `• ${p.name}（${p.code}）：${p.deadline || "无明确死线"}，${highRisks} 项高危 / ${openGaps} 项待办`;
      })
      .join("\n");

    return {
      routeLabel,
      answer: `在 ${scopeText} 的现有原始记录与便签中，未检索到与“${query || "该问题"}”直接匹配的原文细节（说明可能属于待补充信息缺口）。\n当前项目概况：\n${fallbackOverview}`,
      citations: [],
      suggestedActions,
    };
  }

  return {
    routeLabel,
    answer: `已为您从关联资料中检索到 ${citations.length} 条关键依据：\n${citations
      .slice(0, 4)
      .map(
        (c) =>
          `• ${c.projectName ? `【${c.projectName} · ${c.title}】` : `【${c.title}】`}${c.quote}`
      )
      .join("\n")}`,
    citations: citations.slice(0, 4),
    suggestedActions,
  };
}
