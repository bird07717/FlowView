import { extractSearchTokens } from "@/lib/domain/search-tokens";
import { hasWideVideoIndex } from "@/lib/domain/video-index-defaults";
import type {
  AppendRippleResult,
  AuditIssue,
  GuardrailRule,
  Project,
  ProjectVersion,
  SourceMaterial,
  VersionRippleAction,
} from "@/types/flowview";

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

interface TextBlockRef {
  id: string;
  label: string;
  text: string;
}

export function collectVersionBlocks(version: ProjectVersion): TextBlockRef[] {
  const blocks: TextBlockRef[] = [
    { id: "docHeaderBrand", label: "页眉来源", text: version.docHeaderBrand },
    { id: "docTitle", label: "标题", text: version.docTitle },
    { id: "docSubtitle", label: "副标题", text: version.docSubtitle },
    { id: "introText", label: "导语说明", text: version.introText },
  ];
  if (version.quoteHeader) {
    blocks.push({
      id: "quoteHeader",
      label: "报价单抬头",
      text: version.quoteHeader,
    });
  }
  for (const sec of version.sections) {
    blocks.push({
      id: sec.id,
      label: `段落「${sec.heading}」`,
      text: `${sec.heading}\n${sec.body}`,
    });
  }
  blocks.push({
    id: "footerNote",
    label: "页脚备注",
    text: version.footerNote,
  });
  return blocks;
}

export function blockTextContains(
  version: ProjectVersion,
  matchedText: string
): string | null {
  const target = matchedText.trim();
  if (!target) return null;
  for (const block of collectVersionBlocks(version)) {
    if (block.text.includes(target)) return block.id;
  }
  return null;
}

export function runLocalAudit(
  version: ProjectVersion,
  materials: SourceMaterial[]
): { complianceScore: number; summary: string; issues: AuditIssue[] } {
  const blocks = collectVersionBlocks(version);
  const issues: AuditIssue[] = [];
  const seenKey = new Set<string>();

  const pushIssue = (issue: AuditIssue) => {
    const key = `${issue.targetBlockId}:${issue.matchedText}`;
    if (seenKey.has(key)) return;
    seenKey.add(key);
    issues.push(issue);
  };

  const enabledRules = version.rules.filter((r) => r.enabled);
  const hasBrandRule = enabledRules.some((r) => r.type === "mask_brand");
  const hasPriceRule = enabledRules.some((r) => r.type === "block_price");
  const hasLayoutRule = enabledRules.some((r) => r.type === "layout_a4");

  const hasProjectSpecificBrand = (text: string) =>
    materials.some((m) => text.includes("沧汀") && m.content.includes("沧汀")) ||
    /(沧汀|汐眼)/.test(text);

  const brandPatterns = [
    /(沧汀水下科技[^，。；\n]*|沧汀团队|沧汀)/,
    /(汐眼\s*S2[^，。；\n]*|汐眼)/,
    /(我们(?:原厂|研发部?|自有产线|工厂|内部团队)[^，。；\n]*)/,
    /(企业简介[^，。；\n]*|公司介绍[^，。；\n]*|公司荣誉墙[^，。；\n]*)/,
    /(刷过两?版?固件[^，。；\n]*)/,
  ];

  const pricePatterns = [
    /[^\n。；;]*(\d+(\.\d+)?\s*万元?|\d+\s*万\s*\d*|打包价|结算底价|内部底价|底价|成本价|渠道价|代理价|折扣价|参考价|报价)[^\n。；;]*/,
  ];

  const hasS2Manual = materials.some((m) => /汐眼|S2/.test(m.title + m.content));

  const overpromisePatterns: Array<{
    regex: RegExp;
    title: string;
    reason: string;
    suggestedFix: string;
    sourceRef: string;
  }> = [
    {
      regex:
        /[^\n。；;]*(?:可直接导出每帧(?:独立)?精[确准]时间戳|每帧精[准确]时间戳|直接带样机|100%\s*(?:支持|保证|达成|兼容)|绝对支持|保证[^，。；\n]*(?:清完|交付|上线|低于)|48\s*万元?[^。\n]*整包配置)[^\n。；;]*/,
      title: "存在未核实的技术/排期承诺",
      reason: hasS2Manual
        ? "依据项目附带产品说明与沟通记录，数据开放范围须以对应固件接口清单为准，借测/现场演示须工程团队统一排期，不宜在核实前写死绝对承诺。"
        : "依据项目原始记录与通用交付边界，未经研发或交付团队核实的技术指标、兼容范围及排期时间，不宜在对外版本中写死绝对承诺。",
      suggestedFix:
        "具体技术指标与接口开放范围待技术团队核实清单后确认，现场演示或交付排期将由相关团队统一协调。",
      sourceRef: hasS2Manual
        ? "项目产品说明边界（技术与排期）"
        : "通用发前防越界规则（未核实勿绝对承诺）",
    },
  ];

  for (const block of blocks) {
    if (!block.text.trim()) continue;

    if (hasBrandRule) {
      for (const regex of brandPatterns) {
        const m = block.text.match(regex);
        if (m?.[0]) {
          pushIssue({
            id: makeId("iss-brand"),
            severity: "high",
            category: /原厂|研发|产线|固件/.test(m[0])
              ? "semantic_risk"
              : "brand_leak",
            title: /原厂|研发|产线|固件/.test(m[0])
              ? "隐性原厂身份口吻越界"
              : "品牌或宣传信息暴露",
            reason: `当前版本开启了白标/脱敏规则，${block.label}出现「${m[0]}」，可能暴露原厂身份或违背客户精简要求。`,
            targetBlockId: block.id,
            matchedText: m[0],
            suggestedFix:
              block.id === "docHeaderBrand"
                ? `${version.docTitle.replace(/（.*?）|\(.*?\)/g, "").trim()}（样页）`
                : hasProjectSpecificBrand(m[0]) && /汐眼|沧汀/.test(m[0])
                  ? "专业设备定点采集"
                  : "项目合作执行团队",
            sourceRef:
              enabledRules.find((r) => r.type === "mask_brand")?.sourceRef ||
              materials[0]?.title,
            resolved: false,
          });
          break;
        }
      }
    }

    if (hasPriceRule) {
      for (const regex of pricePatterns) {
        const m = block.text.match(regex);
        if (m?.[0]) {
          pushIssue({
            id: makeId("iss-price"),
            severity: "high",
            category: "price_leak",
            title: "金额或报价信息外泄风险",
            reason: `当前版本启用了报价隔离规则，${block.label}混入了敏感金额或报价措辞。`,
            targetBlockId: block.id,
            matchedText: m[0].trim(),
            suggestedFix:
              block.id === "footerNote"
                ? "本页仅用于格式核对与范围确认，不涉及商务报价。"
                : "",
            sourceRef:
              enabledRules.find((r) => r.type === "block_price")?.sourceRef ||
              materials[0]?.title,
            resolved: false,
          });
          break;
        }
      }
    }

    // L4 Product manual overpromise boundary checks (client/partner versions)
    if (version.role !== "internal") {
      for (const ruleDef of overpromisePatterns) {
        const m = block.text.match(ruleDef.regex);
        if (m?.[0]) {
          pushIssue({
            id: makeId("iss-overpromise"),
            severity: "high",
            category: "overpromise",
            title: ruleDef.title,
            reason: ruleDef.reason,
            targetBlockId: block.id,
            matchedText: m[0].trim(),
            suggestedFix: ruleDef.suggestedFix,
            sourceRef: ruleDef.sourceRef,
            resolved: false,
          });
        }
      }
    }

    // L3 custom keyword checks
    for (const rule of enabledRules) {
      if (rule.keywords && rule.keywords.length > 0 && rule.type === "custom_semantic") {
        for (const kw of rule.keywords) {
          const clean = kw.trim();
          if (!clean) continue;
          if (block.text.includes(clean)) {
            pushIssue({
              id: makeId("iss-custom"),
              severity: "high",
              category: "semantic_risk",
              title: `违背自定义规则：${rule.label}`,
              reason: `${block.label}命中禁用词「${clean}」，违背规则：${rule.description}`,
              targetBlockId: block.id,
              matchedText: clean,
              suggestedFix: "",
              sourceRef: rule.sourceRef || "版本自定义规则",
              resolved: false,
            });
          }
        }
      }
    }
  }

  // A4 wide table overflow check
  const hasWideTable = Boolean(
    hasWideVideoIndex(version) ||
      (version.genericTable && version.genericTable.columns.length >= 6)
  );
  if (hasLayoutRule && hasWideTable && version.printOrientation === "portrait") {
    pushIssue({
      id: makeId("iss-a4"),
      severity: "medium",
      category: "layout_overflow",
      title: "A4 竖版打印最右列将被截断",
      reason: "当前包含宽表字段且处于竖版 A4，建议切换为横向防截断排版后再导出 PDF。",
      targetBlockId: version.inspectionRows?.length
        ? "inspectionRows"
        : "genericTable",
      matchedText: "当前为竖版 A4（宽表超出安全裁切线）",
      suggestedFix: "SWITCH_LANDSCAPE",
      sourceRef:
        enabledRules.find((r) => r.type === "layout_a4")?.sourceRef ||
        "A4 版式防截断规则",
      resolved: false,
    });
  }

  const highCount = issues.filter((i) => i.severity === "high").length;
  const medCount = issues.filter((i) => i.severity === "medium").length;
  const complianceScore = Math.max(
    20,
    100 - highCount * 22 - medCount * 10
  );

  const summary =
    issues.length === 0
      ? "本地规则引擎复检未发现越界风险，可安心导出分享。"
      : `本地规则引擎检测到 ${highCount} 项高危风险与 ${medCount} 项版式提醒，建议处理后再导出。`;

  return { complianceScore, summary, issues };
}

/**
 * 编辑后毫秒级无损合并本地确定性规则检查：
 * - 保留已有已解决记录及 DeepSeek 发现的尚未消除的 L2 语义问题；
 * - 若用户已手动删掉某问题的原文片段，或宽表已切横向/改为极简模式，自动标记已解决；
 * - 追加本地规则新捕获的敏感词/底价/承诺/版式问题；
 * - 若结果与原列表完全一致则返回 null，避免无意义的 store 写入与重渲染。
 */
export function mergeLocalAuditIssues(
  version: ProjectVersion,
  materials: SourceMaterial[]
): AuditIssue[] | null {
  const { issues: localIssues } = runLocalAudit(version, materials);
  const allText = collectVersionBlocks(version)
    .map((b) => b.text)
    .join("\n");
  const hasWideTable = Boolean(
    hasWideVideoIndex(version) ||
      (version.genericTable && version.genericTable.columns.length >= 6)
  );

  const nextIssues: AuditIssue[] = version.issues.map((iss) => {
    if (iss.resolved) return iss;
    if (
      iss.category === "layout_overflow" ||
      iss.suggestedFix === "SWITCH_LANDSCAPE"
    ) {
      if (!hasWideTable || version.printOrientation === "landscape") {
        return { ...iss, resolved: true };
      }
      return iss;
    }
    const needle = iss.matchedText.trim();
    if (needle && !allText.includes(needle)) {
      return { ...iss, resolved: true };
    }
    return iss;
  });

  const existingOpenKeys = new Set(
    nextIssues
      .filter((i) => !i.resolved)
      .map((i) =>
        i.category === "layout_overflow"
          ? "layout_overflow"
          : `${i.targetBlockId}:${i.matchedText}`
      )
  );

  for (const li of localIssues) {
    const key =
      li.category === "layout_overflow"
        ? "layout_overflow"
        : `${li.targetBlockId}:${li.matchedText}`;
    if (existingOpenKeys.has(key)) continue;
    existingOpenKeys.add(key);
    nextIssues.push(li);
  }

  const signature = (list: AuditIssue[]) =>
    list
      .map(
        (i) =>
          `${i.id}|${i.resolved ? 1 : 0}|${i.category}|${i.targetBlockId ?? ""}|${i.matchedText}`
      )
      .join("||");

  if (signature(nextIssues) === signature(version.issues)) {
    return null;
  }
  return nextIssues;
}

export interface AssistantResponsePayload {
  intent: "edit" | "query";
  reply: string;
  patchedVersion?: Partial<ProjectVersion>;
  addedRules?: GuardrailRule[];
  appliedSummary?: string;
  citations?: { title: string; quote: string }[];
}

export function runLocalAssistant(
  message: string,
  project: Project,
  version: ProjectVersion
): AssistantResponsePayload {
  const text = message.trim();
  const isEditIntent =
    /(改成|修改|润色|脱敏|去掉|删掉|清除|剥离|加上|加进|加入|补入|新增规则|切换横向|横向排版|别提|禁提)/.test(
      text
    );

  if (isEditIntent) {
    const patch: Partial<ProjectVersion> = {};
    const addedRules: GuardrailRule[] = [];
    const changes: string[] = [];

    if (/脱敏|润色|合规|原厂|白标|去报价|清除价格|剥离/.test(text)) {
      let nextHeader = version.docHeaderBrand;
      if (/(沧汀|企业简介)/.test(nextHeader)) {
        nextHeader = `${version.docTitle.replace(/（.*?）|\(.*?\)/g, "").trim()}（样页）`;
        patch.docHeaderBrand = nextHeader;
        changes.push("已脱敏页眉品牌标识");
      }

      const nextIntro = version.introText
        .replace(/由沧汀团队采用汐眼\s*S2\s*水下机器人现场采集/g, "现场采用带缆水下观察设备完成定点影像采集")
        .replace(/沧汀水下科技|沧汀团队|沧汀/g, "项目巡查组")
        .replace(/汐眼\s*S2/g, "带缆水下观察设备");
      if (nextIntro !== version.introText) {
        patch.introText = nextIntro;
        changes.push("已脱敏导语中的原厂及产品标识");
      }

      if (/(报价|打包价|6\.8|16\s*万|万元)/.test(version.footerNote)) {
        patch.footerNote =
          "注：本页为当前版本格式样例与范围说明，不涉及具体商务报价。";
        changes.push("已剥离页脚敏感报价信息");
      }

      patch.issues = version.issues.map((i) =>
        i.severity === "high" ? { ...i, resolved: true } : i
      );
    }

    if (/横向|防截断|右列/.test(text)) {
      patch.printOrientation = "landscape";
      patch.issues = (patch.issues ?? version.issues).map((i) =>
        i.category === "layout_overflow" ? { ...i, resolved: true } : i
      );
      changes.push("已切换为 A4 横向防截断排版");
    }

    const banMatch = text.match(/(?:别提|禁提|不要出现|去掉)[“"'「]?([^”"'」，。；\s]{2,12})[”"'」]?/);
    if (banMatch?.[1]) {
      const banned = banMatch[1];
      addedRules.push({
        id: makeId("rule-ban"),
        label: `禁提「${banned}」`,
        type: "custom_semantic",
        enabled: true,
        description: `当前版本严禁出现“${banned}”字样。`,
        keywords: [banned],
        sourceRef: "助手自然语言指令新增",
      });
      if (version.footerNote.includes(banned)) {
        patch.footerNote = (patch.footerNote ?? version.footerNote).replaceAll(
          banned,
          ""
        );
      }
      if (version.introText.includes(banned)) {
        patch.introText = (patch.introText ?? version.introText).replaceAll(
          banned,
          ""
        );
      }
      changes.push(`已新增规则「禁提 ${banned}」并清理相关词`);
    }

    if (/信标|配件/.test(text) && version.quoteItems) {
      const priceMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:万|w)/i);
      const price = priceMatch ? Math.round(Number(priceMatch[1]) * 10000) : 15000;
      patch.quoteItems = version.quoteItems.map((item) =>
        item.unitPrice === null
          ? {
              ...item,
              name: text.includes("定位") ? "水下声学定位信标附件" : item.name,
              spec: "依据最新确认消息补入渠道报价单",
              unitPrice: price,
              pendingNote: undefined,
            }
          : item
      );
      changes.push(`已将待定配件更新为 ¥${price.toLocaleString("zh-CN")}`);
    }

    return {
      intent: "edit",
      reply:
        changes.length > 0
          ? `已按您的指令完成本地快速改稿：${changes.join("；")}。左侧画布已热更新，建议可再次点击「重新语义审校」确认。`
          : "已收到您的改稿指令，当前为本地兜底引擎，暂未匹配到特定快捷替换模式；可尝试更具体的指令（如“一键脱敏去报价”、“切换 A4 横向”、“禁提某关键词”）。",
      patchedVersion: Object.keys(patch).length > 0 ? patch : undefined,
      addedRules: addedRules.length > 0 ? addedRules : undefined,
      appliedSummary: changes.length > 0 ? changes.join(" · ") : undefined,
    };
  }

  // Query intent: Chinese-aware keyword search over project deadline, gaps & materials
  const tokens = extractSearchTokens(text);
  const matchesLine = (str: string) =>
    tokens.some((tok) => str.toLowerCase().includes(tok.toLowerCase()));
  const citations: { title: string; quote: string }[] = [];

  if (project.deadline && matchesLine(project.deadline)) {
    citations.push({ title: "项目截止时间", quote: project.deadline });
  }

  for (const g of project.gaps) {
    if (matchesLine(`${g.text} ${g.sourceRef}`)) {
      citations.push({
        title: g.resolved ? "已核销待办" : "待确认事项",
        quote: g.sourceRef || g.text,
      });
      if (citations.length >= 4) break;
    }
  }

  for (const mat of project.materials) {
    if (citations.length >= 4) break;
    const lines = mat.content.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    for (const line of lines) {
      const hit =
        matchesLine(line) ||
        (text.includes("差旅") && line.includes("差旅")) ||
        (text.includes("配件") && line.includes("配件")) ||
        (text.includes("去年") && line.includes("去年")) ||
        (text.includes("水深") && line.includes("水深")) ||
        (text.includes("时间戳") && line.includes("时间戳")) ||
        (text.includes("16") && line.includes("16"));
      if (hit) {
        citations.push({ title: mat.title, quote: line });
        if (citations.length >= 4) break;
      }
    }
  }

  if (citations.length === 0) {
    return {
      intent: "query",
      reply:
        "在当前项目的原始物料中未找到与您提问直接匹配的记录，这可能属于待补充的信息缺口，建议向对应客户/同事核实后通过「+ 追加内容」导入。",
      citations: [],
    };
  }

  return {
    intent: "query",
    reply: `依据项目原始物料检索到 ${citations.length} 条相关依据：\n${citations
      .map((c) => `• **${c.title}**：${c.quote}`)
      .join("\n")}`,
    citations,
  };
}

export function runLocalAppendParse(
  appendedText: string,
  project: Project
): Omit<AppendRippleResult, "engine"> {
  const text = appendedText.trim();
  const newGaps: { text: string; sourceRef: string }[] = [];
  const resolvedGapIds = new Set<string>();

  // Detect banned phrase (e.g. "别提南渡桥" / "禁提xxx" / "别承诺xxx")
  const banMatch = text.match(
    /(?:千万)?(?:别提|禁提|不要提|勿提|不要出现|别写)[“"'「]?([^”"'」，。；\n]{2,14})[”"'」]?/
  );
  const bannedTerm = /南渡桥/.test(text) && /别提|禁提|不要/.test(text)
    ? "南渡桥"
    : banMatch?.[1]?.trim() ?? null;

  const hasBeaconConfirm = /信标|定位附件|定位信标/.test(text);
  const priceMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:万|w)/i);
  const parsedAmount = priceMatch
    ? Math.round(Number(priceMatch[1]) * 10000)
    : 15000;

  const hasLayoutFeedback = /最右边一列没了|最右列|裁切|丢列|横向打印/.test(text);
  const hasSingleBridgePricing =
    /(?:单桥|只跑望桐|单跑望桐|闫姐).*?(\d+(?:\.\d+)?)\s*万/.test(text);
  const singleBridgeMatch = text.match(
    /(?:单桥|只跑望桐|单跑望桐|底价)[^0-9]{0,10}(\d+(?:\.\d+)?)\s*万/
  );

  const hasFirmwareConfirm = /固件|时间戳|CSV|UTC/i.test(text);
  const hasDebrisWaterDepth = /水深|渔网|尼龙网|夹不动|机械爪/.test(text);

  if (hasBeaconConfirm) {
    project.gaps
      .filter((g) => !g.resolved && /配件/.test(g.text))
      .forEach((g) => resolvedGapIds.add(g.id));
  }
  if (hasSingleBridgePricing) {
    project.gaps
      .filter((g) => !g.resolved && /单桥|闫姐|6\.8/.test(g.text))
      .forEach((g) => resolvedGapIds.add(g.id));
  }
  if (hasLayoutFeedback) {
    project.gaps
      .filter((g) => !g.resolved && /最右列|裁切|7\s*号墩/.test(g.text))
      .forEach((g) => resolvedGapIds.add(g.id));
  }
  if (hasFirmwareConfirm) {
    project.gaps
      .filter((g) => !g.resolved && /固件|时间戳|魏巍/.test(g.text))
      .forEach((g) => resolvedGapIds.add(g.id));
  }
  if (hasDebrisWaterDepth) {
    project.gaps
      .filter((g) => !g.resolved && /水深|机械爪|杂物/.test(g.text))
      .forEach((g) => resolvedGapIds.add(g.id));
  }

  if (/[？?]|待确认|还没问|需核实/.test(text)) {
    const firstQ = text
      .split(/\r?\n/)
      .find((l) => /[？?]|待确认|还没问|需核实/.test(l));
    if (firstQ) {
      newGaps.push({
        text: firstQ.trim().slice(0, 100),
        sourceRef: "追加补充内容",
      });
    }
  }

  const versionDispatches: VersionRippleAction[] = project.versions.map(
    (ver) => {
      const verRules: GuardrailRule[] = [];
      const patch: Partial<ProjectVersion> = {};
      const notes: string[] = [];
      let badge = "保持隔离不变";

      // 1. Client / External White-Label View rules & sanitization
      if (ver.role === "client") {
        if (bannedTerm) {
          verRules.push({
            id: makeId("rule-ban"),
            label: `禁提「${bannedTerm}」`,
            type: "custom_semantic",
            enabled: true,
            description: `依据最新补充要求，面向业主视角严禁出现“${bannedTerm}”相关表述。`,
            keywords: [bannedTerm],
            sourceRef: "追加补充内容",
          });
          notes.push(`新增红线规则「禁提 ${bannedTerm}」`);
          badge = "新增红线拦截";

          if (ver.footerNote.includes(bannedTerm) || ver.footerNote.includes("南渡")) {
            patch.footerNote =
              "注：本页为当前确认范围格式样例，具体作业范围以最终审定方案为准。";
            notes.push(`自动净化页脚中的「${bannedTerm}」关联表述`);
          }
          if (ver.introText.includes(bannedTerm)) {
            patch.introText = ver.introText.replaceAll(bannedTerm, "目标范围");
            notes.push(`自动替换导语中的「${bannedTerm}」字样`);
          }
        }

        if (hasLayoutFeedback) {
          const hasWide =
            hasWideVideoIndex(ver) ||
            Boolean(ver.genericTable && ver.genericTable.columns.length >= 6);
          if (hasWide || ver.printOrientation === "portrait") {
            patch.printOrientation = "landscape";
            patch.issues = ver.issues.map((i) =>
              i.category === "layout_overflow" ? { ...i, resolved: true } : i
            );
            notes.push("切换为 A4 横向防截断自适应排版，消除最右列打印丢列");
            badge = verRules.length > 0 ? "红线 + 版式修复" : "版式防截断修复";
          }
        }

        if (hasFirmwareConfirm && ver.genericTable) {
          patch.genericTable = {
            ...ver.genericTable,
            rows: ver.genericTable.rows.map((r) =>
              r[0]?.includes("科研接口")
                ? [r[0], r[1], r[2], "已核实支持", "v2.4 固件支持独立导出帧级时间戳 CSV"]
                : r
            ),
          };
          notes.push("同步研发已核实的固件帧级时间戳支持说明（不夸大未验证项）");
          badge = "同步已验证技术口径";
        }

        if (hasDebrisWaterDepth && /别承诺|夹不动|不能/.test(text)) {
          verRules.push({
            id: makeId("rule-debris"),
            label: "禁承诺机械爪直接清网",
            type: "custom_semantic",
            enabled: true,
            description: "轻型展示夹爪无法直接清理水下缠绕渔网，严禁对业主过度承诺。",
            keywords: ["保证清理渔网", "一次清完渔网"],
            sourceRef: "追加补充内容",
          });
          notes.push("新增防过度承诺红线：禁止承诺轻型机械爪直接清理渔网");
          badge = "防过度承诺拦截";
        }

        // Explicitly note commercial isolation when pricing arrived in the input
        if (
          notes.length === 0 &&
          (hasBeaconConfirm ||
            hasSingleBridgePricing ||
            /底价|成本|人天底价|结算价|渠道价/.test(text))
        ) {
          return {
            versionId: ver.id,
            versionName: ver.name,
            role: ver.role,
            impacted: false,
            actionBadge: "敏感报价已隔离",
            changeSummary:
              "新内容中的渠道/内部价格信息已被自动阻断，不写入对外白标版本。",
            newRules: [],
          };
        }

        // Generic substantive content update for client versions (no internal/price leaks)
        if (
          notes.length === 0 &&
          text.length >= 10 &&
          !/内部留底|仅内部|底价|成本|结算/.test(text)
        ) {
          const brief = text.replace(/\s+/g, " ").slice(0, 120);
          patch.sections = ver.sections.map((s, idx) =>
            idx === 0
              ? {
                  ...s,
                  body: `${s.body}\n• [最新进展同步] ${brief}${text.length > 120 ? "…" : ""}`,
                }
              : s
          );
          notes.push("将最新补充进展同步修订至正文章节");
          badge = "同步修订正文";
        }
      }

      // 2. Partner / Channel View quote slot & scope sync
      if (ver.role === "partner") {
        if (hasBeaconConfirm && ver.quoteItems && ver.quoteItems.length > 0) {
          const hasPending = ver.quoteItems.some((q) => q.unitPrice === null);
          patch.quoteItems = hasPending
            ? ver.quoteItems.map((item) =>
                item.unitPrice === null
                  ? {
                      ...item,
                      name: "水下定位信标附件",
                      spec: `依据补充确认补入渠道报价单（目录参考价 ¥${parsedAmount.toLocaleString("zh-CN")}）`,
                      unitPrice: parsedAmount,
                      pendingNote: undefined,
                    }
                  : item
              )
            : [
                ...ver.quoteItems,
                {
                  id: makeId("q-addon"),
                  name: "水下定位信标附件",
                  spec: "依据补充确认新增选配项",
                  qty: 1,
                  unitPrice: parsedAmount,
                },
              ];
          notes.push(
            `自动填补挂起配件槽位：水下定位信标附件 +¥${parsedAmount.toLocaleString("zh-CN")}`
          );
          badge = "补齐挂起报价槽";
        }

        if (hasDebrisWaterDepth && ver.quoteItems) {
          patch.quoteItems = ver.quoteItems.map((item) =>
            item.unitPrice === null
              ? {
                  ...item,
                  spec: "已确认水深及渔网缠绕工况，轻型爪不适用，待特种割网工装核价（维持暂空）",
                }
              : item
          );
          notes.push("更新进水口清理挂起项工况说明，维持报价留空防亏损");
          badge = "更新挂起项边界";
        }

        // Generic update for partner view when substantive non-internal info arrives
        if (
          notes.length === 0 &&
          text.length >= 10 &&
          !/内部留底|仅内部/.test(text)
        ) {
          const brief = text.replace(/\s+/g, " ").slice(0, 100);
          patch.sections = ver.sections.map((s, idx) =>
            idx === 0
              ? {
                  ...s,
                  body: `${s.body}\n• [补充同步] ${brief}${text.length > 100 ? "…" : ""}`,
                }
              : s
          );
          notes.push("将最新沟通要点同步补充至合作方正文章节");
          badge = "同步修订正文";
        }

        if (hasLayoutFeedback && notes.length === 0) {
          return {
            versionId: ver.id,
            versionName: ver.name,
            role: ver.role,
            impacted: false,
            actionBadge: "保持隔离不变",
            changeSummary: "业主样页版式调整不影响当前渠道独立报价单。",
            newRules: [],
          };
        }
      }

      // 3. Internal View deal board & R&D/Commercial sync
      if (ver.role === "internal") {
        if (hasBeaconConfirm && ver.internalDealBoard) {
          const totalEst = ((168000 + parsedAmount) / 10000).toFixed(1);
          patch.internalDealBoard = {
            ...ver.internalDealBoard,
            hiddenOpportunities:
              ver.internalDealBoard.hiddenOpportunities.map((opp, idx) =>
                idx === 0
                  ? {
                      ...opp,
                      title: "沅砺工程自购汐眼 S2 标准包 + 水下定位信标附件",
                      estimatedValue: `明确为 ${totalEst} 万元（含定位信标 ${(parsedAmount / 10000).toFixed(1)} 万）`,
                    }
                  : opp
              ),
          };
          notes.push(
            `同步更新内部隐藏购机商机估值为 ${totalEst} 万元（配件需求已确认）`
          );
          badge = "更新内部商机估值";
        }

        if (hasSingleBridgePricing && ver.internalDealBoard) {
          const amt = singleBridgeMatch?.[1] ?? "3.8";
          patch.internalDealBoard = {
            ...(patch.internalDealBoard ?? ver.internalDealBoard),
            revisedPlan: `内部已核定：单跑望桐桥服务费含往返差旅底价按 ${amt} 万元掌握（仅限内部留底）`,
          };
          notes.push(`写入内部核定单桥底价 ${amt} 万元至核价 Diff 看板`);
          badge = "写入内部核定底价";
        }

        if (hasFirmwareConfirm) {
          patch.footerNote =
            "内部同步：研发已确认固件帧级时间戳导出能力，可向课题组提供示例报文。";
          notes.push("同步研发固件核查结论至内部产研协同单");
          badge = "同步研发核查结论";
        }

        // Generic fallback for internal view when external rules/info arrive
        if (notes.length === 0 && (bannedTerm || text.length >= 12)) {
          const brief = text.replace(/\s+/g, " ").slice(0, 68);
          patch.sections = ver.sections.map((s, idx) =>
            idx === 0
              ? {
                  ...s,
                  body: `${s.body}\n• [最新补充同步] ${brief}${text.length > 68 ? "…" : ""}`,
                }
              : s
          );
          notes.push("将最新补充线索归档至内部推进动作记录");
          badge = "同步内部跟进记录";
        }
      }

      const impacted =
        verRules.length > 0 || Object.keys(patch).length > 0;

      return {
        versionId: ver.id,
        versionName: ver.name,
        role: ver.role,
        impacted,
        actionBadge: impacted ? badge : "保持隔离不变",
        changeSummary: impacted
          ? notes.join("；")
          : "经权限边界评估，无需修改此受众视角。",
        newRules: verRules,
        patch: Object.keys(patch).length > 0 ? patch : undefined,
      };
    }
  );

  const impactedCount = versionDispatches.filter((d) => d.impacted).length;
  const totalNewRules = versionDispatches.reduce(
    (sum, d) => sum + d.newRules.length,
    0
  );

  return {
    summary:
      impactedCount > 0
        ? `已按受众权限边界生成跨视角分发方案：将联动更新 ${impactedCount}/${project.versions.length} 个视角${totalNewRules > 0 ? `（含新增 ${totalNewRules} 条发前检查规则）` : ""}${resolvedGapIds.size > 0 ? `，并自动核销 ${resolvedGapIds.size} 项信息缺口` : ""}。`
        : "已完成补充内容解析，当前各视角暂无结构变更，点击确认后将归档至项目原始物料库。",
    newGaps,
    resolvedGapIds: Array.from(resolvedGapIds),
    versionDispatches,
  };
}
