import type {
  AudienceRole,
  AuditIssue,
  GenericTableData,
  GuardrailRule,
  Project,
  ProjectGap,
  ProjectVersion,
  SourceMaterial,
} from "@/types/flowview";

export interface VersionDraftConfig {
  id: string;
  name: string;
  role: AudienceRole;
  tags: string[];
  notes: string;
}

export interface CreateProjectDraftInput {
  name: string;
  sceneTag?: string;
  deadline?: string;
  rawText: string;
  versions: VersionDraftConfig[];
  tables: GenericTableData[];
  fileMaterials: { fileName: string; fileType: "excel" | "text"; textSummary: string }[];
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function nowStamp(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd} ${hh}:${min}`;
}

function extractBannedTermsFromNotes(notes: string): string[] {
  const terms = new Set<string>();
  const matches = notes.matchAll(
    /(?:别放|别提|禁提|严禁出现|不要出现|勿提)[“"'「]?([^”"'」，。；、\s]{2,12})[”"'」]?/g
  );
  for (const m of matches) {
    const t = m[1]?.trim().replace(/(?:公司名|产品名|等|字样)$/g, "").trim();
    if (t && t.length >= 2) terms.add(t);
  }
  return Array.from(terms);
}

function deriveRulesFromNotes(
  versionId: string,
  role: AudienceRole,
  notes: string,
  tags: string[]
): GuardrailRule[] {
  const rules: GuardrailRule[] = [];
  const combined = `${notes} ${tags.join(" ")}`;
  const dynamicBanned = extractBannedTermsFromNotes(combined);

  if (
    role === "client" ||
    /白标|公司名|原厂|脱敏|品牌|宣传|公司介绍|荣誉墙/.test(combined)
  ) {
    rules.push({
      id: `${versionId}-rule-brand`,
      label: "品牌与原厂身份脱敏",
      type: "mask_brand",
      enabled: true,
      description:
        notes.trim() ||
        "面向客户或最终业主时，严禁出现敏感原厂身份、内部角色称谓或客户明确拒绝的宣传介绍。",
      keywords: Array.from(
        new Set(["原厂", "企业简介", "公司介绍", "公司荣誉墙", "内部底价", ...dynamicBanned])
      ),
      sourceRef: "新建版本注意事项",
    });
  }

  if (role === "client" || /未核实|排期|承诺|指标|边界|评估|暂未确认/.test(combined)) {
    rules.push({
      id: `${versionId}-rule-overpromise`,
      label: "防越界承诺：未核实项勿写死",
      type: "custom_semantic",
      enabled: true,
      description:
        "凡原始沟通记录或产品说明中尚待研发/工程团队确认的技术指标、兼容范围或交付排期，严禁在对外版本中写死绝对承诺。",
      keywords: ["100%保证", "绝对支持", "保证上线", "直接带样机"],
      sourceRef: "通用发前防越界原则",
    });
  }

  if (/价格|报价|底价|金额|打包价|禁价|别写.*万|勿提.*万/.test(combined)) {
    rules.push({
      id: `${versionId}-rule-price`,
      label: "报价金额隔离",
      type: "block_price",
      enabled: true,
      description: "当前版本严禁混入内部估算金额、打包报价或差旅成本信息。",
      keywords: ["万元", "万", "打包价", "报价", "¥"],
      sourceRef: "新建版本注意事项",
    });
  }

  if (role === "partner" || /抬头|锁定/.test(combined)) {
    rules.push({
      id: `${versionId}-rule-header`,
      label: "渠道抬头锁定校验",
      type: "lock_header",
      enabled: true,
      description: "渠道报价版本须显式锁定代理商客户抬头，避免与最终业主版本混淆。",
      sourceRef: "新建版本注意事项",
    });
  }

  if (/样例|样页|草稿/.test(combined)) {
    rules.push({
      id: `${versionId}-rule-sample`,
      label: "标题显式标注「样例」",
      type: "require_tag",
      enabled: true,
      description: "文档标题或副标题须明确标注“样例”字样。",
      keywords: ["样例"],
      sourceRef: "新建版本注意事项",
    });
  }

  if (/A4|打印|横向|截断|裁切|右列/.test(combined)) {
    rules.push({
      id: `${versionId}-rule-layout`,
      label: "A4 横向防截断检查",
      type: "layout_a4",
      enabled: true,
      description: "包含多列宽表时应使用 A4 横向排版，防止导出 PDF 裁切最右列。",
      sourceRef: "新建版本注意事项",
    });
  }

  if (notes.trim().length > 0 && rules.length === 0) {
    rules.push({
      id: `${versionId}-rule-custom`,
      label: "自定义版本注意事项",
      type: "custom_semantic",
      enabled: true,
      description: notes.trim(),
      sourceRef: "新建版本注意事项",
    });
  } else if (notes.trim().length > 0) {
    rules.push({
      id: `${versionId}-rule-notes`,
      label: "版本语义红线约束",
      type: "custom_semantic",
      enabled: true,
      description: notes.trim(),
      sourceRef: "新建版本注意事项",
    });
  }

  return rules;
}

function extractGapsFromText(rawText: string): ProjectGap[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.replace(/^[\s•\-\*·\d\.]+/, "").trim())
    .filter((l) => l.length >= 6 && l.length <= 120);

  const matched = lines.filter((line) =>
    /[？?]|待确认|待定|没测|未测|问一下|问下|别瞎编|留空|还没/.test(line)
  );

  const unique = Array.from(new Set(matched)).slice(0, 5);
  return unique.map((text, idx) => ({
    id: makeId(`gap-${idx}`),
    text,
    sourceRef: "导入原始物料自动提取",
    resolved: false,
  }));
}

function extractHeaderQuoteFromText(rawText: string): string | undefined {
  const m = rawText.match(/抬头[开为：:\s]*[「“"']?([^」”"'\n，,。]{2,20})[」”"']?/);
  return m?.[1]?.trim();
}

function detectInitialIssues(
  version: Pick<
    ProjectVersion,
    | "docHeaderBrand"
    | "docTitle"
    | "introText"
    | "footerNote"
    | "printOrientation"
    | "genericTable"
    | "rules"
  >
): AuditIssue[] {
  const issues: AuditIssue[] = [];
  const hasBrandRule = version.rules.some((r) => r.enabled && r.type === "mask_brand");
  const hasPriceRule = version.rules.some((r) => r.enabled && r.type === "block_price");
  const hasLayoutRule = version.rules.some((r) => r.enabled && r.type === "layout_a4");

  if (hasBrandRule) {
    const brandRule = version.rules.find((r) => r.enabled && r.type === "mask_brand");
    const hitKw = (brandRule?.keywords ?? []).find(
      (kw) => kw.length >= 2 && version.docHeaderBrand.includes(kw)
    );
    if (hitKw) {
      issues.push({
        id: makeId("iss-brand"),
        severity: "high",
        category: "brand_leak",
        title: "页眉含待脱敏品牌或宣传信息",
        reason: `当前版本开启了白标/脱敏规则，页眉中仍包含敏感词「${hitKw}」。`,
        targetBlockId: "docHeaderBrand",
        matchedText: version.docHeaderBrand,
        suggestedFix: `${version.docTitle.replace(/（.*?）|\(.*?\)/g, "").trim()} · 审阅样页`,
        sourceRef: "新建项目本地初筛",
        resolved: false,
      });
    }
  }

  if (hasPriceRule) {
    const priceMatch = version.footerNote.match(/[^\n。；;]*(\d+(\.\d+)?\s*万|¥\s*\d[\d,]*)[^\n。；;]*/);
    if (priceMatch) {
      issues.push({
        id: makeId("iss-price"),
        severity: "high",
        category: "price_leak",
        title: "页脚备注可能泄露金额",
        reason: "当前版本启用了报价隔离规则，但页脚中出现了金额表述。",
        targetBlockId: "footerNote",
        matchedText: priceMatch[0],
        suggestedFix: "本页为当前版本范围说明，不含商务报价信息。",
        sourceRef: "本地规则初筛",
        resolved: false,
      });
    }
  }

  if (
    hasLayoutRule &&
    version.printOrientation === "portrait" &&
    version.genericTable &&
    version.genericTable.columns.length >= 6
  ) {
    issues.push({
      id: makeId("iss-a4"),
      severity: "medium",
      category: "layout_overflow",
      title: "宽表竖版打印可能裁切最右列",
      reason: `导入表格含 ${version.genericTable.columns.length} 列，建议切换 A4 横向排版避免导出截断。`,
      targetBlockId: "genericTable",
      matchedText: `当前为竖版 A4（${version.genericTable.columns.length} 列宽表）`,
      suggestedFix: "SWITCH_LANDSCAPE",
      sourceRef: "版式防截断规则",
      resolved: false,
    });
  }

  return issues;
}

export interface PrefillDraftResult {
  name: string;
  sceneTag: string;
  deadline: string;
  versions: VersionDraftConfig[];
}

/**
 * 严格判定首页输入是否为“纯项目名称短语”。
 * 只要包含附件、换行、标点、动词/收件人/时间/约束词，一律返回 false，确保原文 100% 归档进 rawText 不丢失。
 */
export function isPureProjectTitleInput(
  prompt: string,
  hasFiles: boolean
): boolean {
  if (hasFiles) return false;
  const trimmed = prompt.trim();
  if (trimmed.length < 2 || trimmed.length > 20) return false;
  if (/[\r\n]/.test(trimmed)) return false;
  if (/[，。！？；：,.!?;:]/.test(trimmed)) return false;
  if (
    /(发给|给.{1,6}发|帮我|整理|报价|不要|别提|别放|禁止|禁提|明天|后天|本周|下周|周[一二三四五六日天]|底价|白标|内部|渠道|代理|客户说|微信)/.test(
      trimmed
    )
  ) {
    return false;
  }
  return true;
}

function cleanFileNameAsTitle(fileName: string): string {
  return fileName
    .replace(/\.[^.]+$/, "")
    .replace(/[_\-]+(v\d+(\.\d+)?|final|最新|定稿|草稿|副本|\d{6,8})$/gi, "")
    .replace(/[_\-]+/g, " ")
    .trim()
    .slice(0, 20);
}

function extractRecipientName(text: string, roleHint: "client" | "partner"): string {
  if (roleHint === "partner") {
    const m = text.match(
      /(?:代理商?|渠道(?:方)?|合作(?:方)?)[：:\s]*([\u4e00-\u9fa5]{1,3}(?:总|工|经理|主任|老师|姐|哥))/
    );
    return m?.[1] ?? "";
  }
  const m = text.match(
    /(?:发给|给|面向|业主|客户)[：:\s]*([\u4e00-\u9fa5]{1,3}(?:总|工|经理|主任|老师|处长|科长|部长|校长|院长|姐|哥))/
  );
  return m?.[1] ?? "";
}

function extractConstraintNotes(text: string, maxLen = 90): string {
  const sentences = text
    .split(/[。；;\r\n]+/)
    .map((s) => s.trim())
    .filter(
      (s) =>
        s.length >= 4 &&
        /(不要|别提|别放|别写|勿提|严禁|禁止|不能|不带|不含|留空|挂起|抬头|未核实|待确认|先不)/.test(
          s
        )
    );
  if (sentences.length === 0) return "";
  const joined = sentences.slice(0, 2).join("；");
  return joined.length > maxLen ? `${joined.slice(0, maxLen)}…` : `${joined}。`;
}

/**
 * 毫秒级本地确定性表单归纳：从原始文本与附件摘要中提取项目名、场景标签、截止时间与受众版本草稿。
 */
export function extractDraftFieldsLocally(
  rawText: string,
  fileMaterials: Array<{
    fileName: string;
    fileType: "excel" | "text";
    textSummary: string;
  }> = []
): PrefillDraftResult {
  const text = rawText.trim();
  const combined = [
    text,
    ...fileMaterials.map((f) => `${f.fileName}\n${f.textSummary.slice(0, 600)}`),
  ]
    .filter(Boolean)
    .join("\n");

  // 1. Project name
  const explicitMatch = text.match(
    /(?:项目名称|项目|课题名称|课题|主题)[：:\s]+([^\r\n，。；]{2,26})/
  );
  let name = explicitMatch?.[1]?.trim() ?? "";

  if (!name && fileMaterials.length > 0) {
    name = cleanFileNameAsTitle(fileMaterials[0]!.fileName);
  }

  if (!name && text) {
    const nounMatch = text.match(
      /([\u4e00-\u9fa5A-Za-z0-9]{2,14}(?:项目|系统|平台|巡查|部署|采购|改造|方案|质检|清单|检测|对接))/
    );
    if (nounMatch?.[1]) {
      name = nounMatch[1]
        .replace(/^(?:帮我|整理|处理|发给|明天|下周|这个|关于|一份|一份给)/, "")
        .trim();
    }
  }

  if (!name && text) {
    const firstClause = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find(
        (l) =>
          l.length >= 2 &&
          !/^[【\[].*[】\]]$/.test(l) &&
          !/^(原跟进记录|线索背景|手机随记|沟通记录|微信记录)/.test(l)
      );
    if (firstClause) {
      name = firstClause
        .split(/[，。！？；：,;!?]/)[0]
        ?.replace(/^[•\-*\d.\s]+/, "")
        .replace(/^(?:帮我|整理|请把)/, "")
        .trim()
        .slice(0, 18) ?? "";
    }
  }

  if (!name) name = "新建跟进项目";

  // 2. Deadline
  const deadlineMatch = combined.match(
    /((?:今天|明天|后天|本周|下周|月底|周[一二三四五六日天]|\d{1,2}月\d{1,2}日)[^，。；;\r\n]{0,14}(?:前|截止|交|发出|给到|确认))/
  );
  const deadline = deadlineMatch?.[1]?.trim() ?? "";

  // 3. Cross-industry sceneTag
  let industry = "";
  if (/(软件|SaaS|私有化|部署|API|系统|平台|视觉质检|大模型|AI)/i.test(combined)) {
    industry = "软件与系统";
  } else if (/(设备|传感器|硬件|机器人|仪|机型|配件|主机)/i.test(combined)) {
    industry = "设备与硬件";
  } else if (/(高校|大学|学院|课题组|科研|实验室|论文)/i.test(combined)) {
    industry = "高校科研";
  } else if (/(工程|桥梁|大坝|水库|施工|巡查|改造|养护|验收|运维)/i.test(combined)) {
    industry = "工程与服务";
  }

  const hasPartner = /(代理|渠道|分销|合作方|抬头开|单独报|给合作方)/.test(combined);
  const hasInternal = /(内部|底价|成本|研发|产研|商务|请示|核价|评估|商机|老板|同事|留底)/.test(
    combined
  );

  const channelSuffix = hasPartner ? "渠道报价" : industry ? "直客交付" : "";
  const sceneTag = industry && channelSuffix ? `${industry} · ${channelSuffix}` : industry;

  // 4. Audience versions
  const constraintNote = extractConstraintNotes(text);
  const clientPerson = extractRecipientName(text, "client");
  const partnerPerson = extractRecipientName(text, "partner");
  const versions: VersionDraftConfig[] = [];

  const clientTags = ["白标脱敏", "禁报价"];
  if (/(未核实|待确认|排期|承诺|指标|评估)/.test(combined)) {
    clientTags.push("防越界承诺");
  }
  versions.push({
    id: makeId("ver-pre-client"),
    name: clientPerson ? `客户对外版 · ${clientPerson}` : "客户 / 业主对外版",
    role: "client",
    tags: clientTags.slice(0, 3),
    notes:
      constraintNote || "隐藏敏感身份与报价，未核实的参数与排期不写死。",
  });

  if (hasPartner) {
    const headerMatch = combined.match(
      /抬头(?:开|写|用|锁定为?)[“"'「]?([^\s，。；”"'」]{2,20})[”"'」]?/
    );
    versions.push({
      id: makeId("ver-pre-partner"),
      name: partnerPerson ? `合作报价版 · ${partnerPerson}` : "渠道 / 合作方报价版",
      role: "partner",
      tags: ["锁定抬头", "合作专供"],
      notes: headerMatch?.[1]
        ? `抬头锁定为「${headerMatch[1]}」，待确认选配项留空挂起。`
        : "锁定合作方抬头，待确认选配项留空挂起。",
    });
  }

  if (hasInternal) {
    versions.push({
      id: makeId("ver-pre-internal"),
      name: "内部推进与评估版",
      role: "internal",
      tags: ["内部可见", "核价对比"],
      notes: "保留内部核价对比、待核实缺口与潜在延伸商机。",
    });
  }

  return { name, sceneTag, deadline, versions };
}

export function buildLocalProjectFromDraft(
  input: CreateProjectDraftInput
): Project {
  const timestamp = nowStamp();
  const projectId = `proj-${Date.now().toString(36)}`;
  const code = `FV-${String(Math.floor(10000 + Math.random() * 89999))}`;
  const combinedRaw = [
    input.rawText.trim(),
    ...input.fileMaterials.map((f) => f.textSummary),
  ]
    .filter(Boolean)
    .join("\n\n");

  const materials: SourceMaterial[] = [];
  if (input.rawText.trim()) {
    materials.push({
      id: makeId("mat-paste"),
      type: "note",
      title: "新建导入 · 粘贴原始文本",
      timestamp,
      content: input.rawText.trim(),
    });
  }
  input.fileMaterials.forEach((f) => {
    materials.push({
      id: makeId("mat-file"),
      type: f.fileType === "excel" ? "excel" : "note",
      title: `导入附件 · ${f.fileName}`,
      timestamp,
      content: f.textSummary,
    });
  });

  if (materials.length === 0) {
    materials.push({
      id: makeId("mat-empty"),
      type: "note",
      title: "初始项目记录",
      timestamp,
      content: `项目「${input.name}」已创建，可通过右侧助手「+ 追加内容」随时补充原始物料。`,
    });
  }

  const primaryTable = input.tables[0];
  const detectedHeader = extractHeaderQuoteFromText(combinedRaw);
  const excerptLines = input.rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const summaryExcerpt = excerptLines.slice(0, 6).join("\n");

  const versions: ProjectVersion[] = input.versions.map((cfg) => {
    const versionId = cfg.id || makeId("ver");
    const rules = deriveRulesFromNotes(versionId, cfg.role, cfg.notes, cfg.tags);
    const hasSampleRule = rules.some((r) => r.type === "require_tag");
    const baseTitle = `${input.name}${hasSampleRule && !input.name.includes("样例") ? "（样例）" : ""}`;

    const docHeaderBrand =
      cfg.role === "client"
        ? rules.some((r) => r.type === "mask_brand")
          ? `${input.name}项目组（样页）`
          : "交付协同工作台"
        : cfg.role === "partner"
          ? "渠道合作部 · 独立报价单"
          : "内部项目推进协同单";

    const introText =
      cfg.role === "client"
        ? `本交付件依据「${input.name}」现场沟通与原始资料整理而成，聚焦范围说明与核心事项对齐，供外部审阅确认。`
        : cfg.role === "partner"
          ? `本版本为面向合作方的独立报价与协作草稿${detectedHeader ? `（建议抬头：${detectedHeader}）` : ""}，待确认选配项已显式留空，核对后可对外发出。`
          : `本版本仅限内部评审与推进使用，汇总当前项目的关键诉求、价格边界与待核查缺口。`;

    const footerNote =
      cfg.role === "client"
        ? "说明：本页内容供当前受众审阅确认，具体范围以双方最终确认版本为准。"
        : cfg.role === "partner"
          ? "说明：本报价草稿仅供指定合作单位内部核价，请勿混发最终业主。"
          : "内部流转稿 · 请勿直接外发。";

    const partialVersion: ProjectVersion = {
      id: versionId,
      name: cfg.name.trim() || (cfg.role === "client" ? "业主白标版" : cfg.role === "partner" ? "渠道报价版" : "内部推进版"),
      role: cfg.role,
      tags: cfg.tags,
      notes: cfg.notes,
      rules,
      issues: [],
      docHeaderBrand,
      docTitle: baseTitle,
      docSubtitle:
        cfg.role === "client"
          ? "外部审阅版 · 结构化交付初稿"
          : cfg.role === "partner"
            ? `抬头锁定：${detectedHeader ?? "待填入渠道单位名称"}`
            : "内部协同版 · 缺口与风控汇总",
      introText,
      sections: [
        {
          id: makeId("sec"),
          heading: "一、核心信息梳理（本地初筛初稿）",
          body:
            summaryExcerpt ||
            "尚未导入详细文本，可在工作页左侧直接编辑或通过右侧「+ 追加内容」导入更多物料。",
        },
        ...(cfg.role === "internal" && cfg.notes.trim()
          ? [
              {
                id: makeId("sec-note"),
                heading: "二、内部跟进与风控要点",
                body: cfg.notes.trim(),
              },
            ]
          : []),
      ],
      genericTable: primaryTable,
      footerNote,
      printOrientation: "portrait",
      ...(cfg.role === "partner"
        ? {
            quoteHeader: detectedHeader ?? "待填写渠道单位抬头",
            quoteItems: [
              {
                id: makeId("q-std"),
                name: "标准方案/设备基础包",
                spec: "按项目需求核定规格",
                qty: 1,
                unitPrice: null,
                pendingNote: "⏳ 待确认最终配置与单价",
              },
            ],
          }
        : {}),
      ...(cfg.role === "internal"
        ? {
            internalDealBoard: {
              originalBaseline: "待从项目原始物料或 CRM 录入基准金额",
              revisedPlan: "建议结合版本约束与最新沟通拆分确认",
              pricingAskNote: input.deadline
                ? `交付节点提醒：${input.deadline}`
                : "请内部复核待确认项后再对外同步",
              hiddenOpportunities: [],
            },
          }
        : {}),
    };

    partialVersion.issues = detectInitialIssues(partialVersion);
    return partialVersion;
  });

  const gaps = extractGapsFromText(combinedRaw);
  const highIssuesCount = versions.reduce(
    (sum, v) => sum + v.issues.filter((i) => !i.resolved && i.severity === "high").length,
    0
  );

  return {
    id: projectId,
    code,
    name: input.name.trim(),
    sceneTag: input.sceneTag?.trim() || "自定义新建项目",
    deadline: input.deadline?.trim() || undefined,
    updatedAt: timestamp,
    materials,
    versions,
    activeVersionId: versions[0]?.id ?? "",
    gaps,
    statusHighlight:
      highIssuesCount > 0
        ? { tone: "danger", text: `${highIssuesCount}项风险待审` }
        : gaps.length > 0
          ? { tone: "warning", text: `${gaps.length}项信息缺口待补齐` }
          : { tone: "success", text: "初稿已生成 · 待审校确认" },
    chatHistory: [
      {
        id: makeId("msg"),
        role: "assistant",
        intent: "query",
        engine: "local_fallback",
        content: `已为您整理好「${input.name.trim()}」的原始记录，生成 **${versions.length} 个收件人版本**并提取 **${gaps.length} 项待确认事项**。建议先在上方「发前纠错」核查敏感信息、未核实承诺与排版边界，也可以直接在这里向我提问或提改稿要求。`,
        timestamp: timestamp.slice(11),
      },
    ],
  };
}
