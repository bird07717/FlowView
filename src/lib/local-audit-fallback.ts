import type {
  AuditIssue,
  GuardrailRule,
  Project,
  ProjectVersion,
  SourceMaterial,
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

  const brandPatterns = [
    /(沧汀水下科技[^，。；\n]*|沧汀团队|沧汀)/,
    /(汐眼\s*S2[^，。；\n]*|汐眼)/,
    /(我们(?:原厂|研发部?|自有产线|工厂)[^，。；\n]*)/,
    /(企业简介[^，。；\n]*|公司介绍[^，。；\n]*)/,
    /(刷过两?版?固件[^，。；\n]*)/,
  ];

  const pricePatterns = [
    /[^\n。；;]*(\d+(\.\d+)?\s*万元?|\d+\s*万\s*\d*|打包价|结算底价|参考价|报价)[^\n。；;]*/,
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
                : "带缆水下观察设备定点采集",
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
            title: "金额或打包报价串台风险",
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
    (version.inspectionRows && version.inspectionRows.length > 0) ||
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
          : "已收到您的改稿指令，当前为本地兜底引擎，暂未匹配到特定快捷替换模式；请检查 DeepSeek 服务状态或尝试更具体的指令（如“一键脱敏去报价”、“切换 A4 横向”、“禁提南渡桥”）。",
      patchedVersion: Object.keys(patch).length > 0 ? patch : undefined,
      addedRules: addedRules.length > 0 ? addedRules : undefined,
      appliedSummary: changes.length > 0 ? changes.join(" · ") : undefined,
    };
  }

  // Query intent: keyword search over project materials
  const tokens = text
    .replace(/[？?！!，。、：:\s]+/g, " ")
    .split(" ")
    .filter((t) => t.length >= 2);
  const citations: { title: string; quote: string }[] = [];

  for (const mat of project.materials) {
    const lines = mat.content.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    for (const line of lines) {
      const hit =
        tokens.some((tok) => line.includes(tok)) ||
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
    if (citations.length >= 4) break;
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

export interface AppendParseResult {
  summary: string;
  newRules: GuardrailRule[];
  newGaps: { text: string; sourceRef: string }[];
  resolvedGapIds: string[];
  suggestedPatch?: Partial<ProjectVersion>;
  suggestedPatchDescription?: string;
}

export function runLocalAppendParse(
  appendedText: string,
  project: Project,
  activeVersion: ProjectVersion
): AppendParseResult {
  const newRules: GuardrailRule[] = [];
  const newGaps: { text: string; sourceRef: string }[] = [];
  const resolvedGapIds: string[] = [];
  const patch: Partial<ProjectVersion> = {};
  const patchDesc: string[] = [];

  if (/南渡桥/.test(appendedText) && /别提|禁提|不要提/.test(appendedText)) {
    newRules.push({
      id: makeId("rule-nd"),
      label: "禁提「南渡桥」",
      type: "custom_semantic",
      enabled: true,
      description:
        "周一给袁工的望桐桥样页中严禁出现“南渡桥”三个字，中心本次仅批了望桐桥专项经费。",
      keywords: ["南渡桥"],
      sourceRef: "追加消息：贺旭晚间确认",
    });
    if (activeVersion.footerNote.includes("南渡")) {
      patch.footerNote =
        "注：本页为望桐桥水下巡查影像索引格式样例，具体作业范围以双方最终确认方案为准。";
      patchDesc.push("清理页脚中的南渡桥字样");
    }
  }

  if (/信标|定位附件|定位信标/.test(appendedText)) {
    const gap = project.gaps.find((g) => g.text.includes("配件"));
    if (gap) resolvedGapIds.push(gap.id);
    patchDesc.push("核销「配件待确认」缺口");
    if (activeVersion.quoteItems) {
      patch.quoteItems = activeVersion.quoteItems.map((item) =>
        item.unitPrice === null
          ? {
              ...item,
              name: "水下定位信标附件",
              spec: "依据追加确认微信补入（目录参考价 1.5 万）",
              unitPrice: 15000,
              pendingNote: undefined,
            }
          : item
      );
      patchDesc.push("补入水下定位信标附件 ¥15,000");
    }
  }

  if (/最右边一列没了|最右列|裁切|丢列/.test(appendedText)) {
    patch.printOrientation = "landscape";
    patch.issues = activeVersion.issues.map((i) =>
      i.category === "layout_overflow" ? { ...i, resolved: true } : i
    );
    patchDesc.push("切换当前版本为 A4 横向防截断排版");
  }

  if (/[？?]|待确认|还没问|问一下/.test(appendedText)) {
    const firstQ = appendedText
      .split(/\r?\n/)
      .find((l) => /[？?]|待确认|还没问/.test(l));
    if (firstQ) {
      newGaps.push({
        text: firstQ.trim().slice(0, 100),
        sourceRef: "追加物料",
      });
    }
  }

  return {
    summary:
      patchDesc.length > 0 || newRules.length > 0
        ? `已增量识别 ${newRules.length} 条新规则、核销 ${resolvedGapIds.length} 个旧缺口${patchDesc.length > 0 ? `，建议应用：${patchDesc.join("；")}` : ""}。`
        : "已归档新物料；如包含新的红线或待定项，可手动在「规则」Tab 补充。",
    newRules,
    newGaps,
    resolvedGapIds,
    suggestedPatch: Object.keys(patch).length > 0 ? patch : undefined,
    suggestedPatchDescription:
      patchDesc.length > 0 ? patchDesc.join("；") : undefined,
  };
}
