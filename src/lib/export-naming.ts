import type { ProjectVersion } from "@/types/flowview";

const SENSITIVE_VERSION_PATTERNS =
  /业主白标版?|客户对外白标版?|白标脱敏版?|白标版|防串台|内部推进版?|内部评估单?|内部参考|渠道专供|渠道报价版?|脱敏/g;

/**
 * 判断当前版本是否启用「样例 · 仅供版式确认」工程印章。
 * 若用户显式切换过 showSampleStamp 则优先遵循；否则对北洄河业主版及带“样例/样页”标签或标题的对外版本默认开启。
 */
export function isSampleStampEnabled(version: ProjectVersion): boolean {
  if (typeof version.showSampleStamp === "boolean") {
    return version.showSampleStamp;
  }
  return (
    version.id === "ver-b-client" ||
    (version.role === "client" &&
      (version.tags.some((t) => t.includes("样例") || t.includes("样页")) ||
        /样例|样页/.test(version.docTitle)))
  );
}

/**
 * 提取干净的工程文档日期（YYYY-MM-DD）与紧凑文件日期戳（YYYYMMDD）。
 */
export function extractDocDateStrings(updatedAt?: string): {
  dateText: string;
  compactDate: string;
} {
  const match = updatedAt?.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return {
      dateText: `${match[1]}-${match[2]}-${match[3]}`,
      compactDate: `${match[1]}${match[2]}${match[3]}`,
    };
  }
  const now = new Date();
  const y = String(now.getFullYear());
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return {
    dateText: `${y}-${m}-${d}`,
    compactDate: `${y}${m}${d}`,
  };
}

/**
 * 生成真实的工程页眉状态信息（替代“A4 横向防截断排版”等软件功能术语）。
 */
export function formatEngineeringHeaderMeta(
  version: ProjectVersion,
  updatedAt?: string
): {
  docStatusLabel: string;
  dateText: string;
  sampleEnabled: boolean;
} {
  const sampleEnabled = isSampleStampEnabled(version);
  const { dateText } = extractDocDateStrings(updatedAt);

  let docStatusLabel = "正式交付文件";
  if (sampleEnabled) {
    docStatusLabel = "版式确认样页";
  } else if (version.role === "partner") {
    docStatusLabel = "商务配置报价单";
  } else if (version.role === "internal") {
    docStatusLabel = "内部协同核价单";
  }

  return {
    docStatusLabel,
    dateText,
    sampleEnabled,
  };
}

/**
 * 估算当前版本在 A4 纸张下的页数（供画布页数标尺与页眉页码展示）。
 */
export function estimateA4PageCount(version: ProjectVersion): number {
  let score = 0.35; // 页眉 + 标题 + 导语基线
  if (version.inspectionRows && version.inspectionRows.length > 0) {
    score += 0.2 + version.inspectionRows.length * 0.06;
  }
  if (version.genericTable) {
    score += 0.18 + version.genericTable.rows.length * 0.05;
  }
  if (version.quoteItems && version.quoteItems.length > 0) {
    score += 0.2 + version.quoteItems.length * 0.06;
  }
  for (const sec of version.sections) {
    const lineCount = Math.max(
      1,
      sec.body.split(/\r?\n/).length + Math.floor(sec.body.length / 55)
    );
    score += 0.08 + lineCount * 0.032;
  }
  if (version.internalDealBoard) {
    score += 0.35;
  }
  return Math.max(1, Math.ceil(score - 0.12));
}

/**
 * 清理用户输入的文件名（自动剥离重复的 .pdf/.docx 后缀与非法路径字符）。
 */
export function sanitizeFileBaseName(input: string, fallback: string): string {
  const stripped = input
    .trim()
    .replace(/\.(pdf|docx)$/i, "")
    .replace(/[\\/:*?"<>|]/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 90);
  return stripped || fallback;
}

/**
 * 生成防穿帮的外发默认文件名：
 * 自动剥离“业主白标版/内部推进/渠道专供”等内部管理字样，防止微信转发给终端业主时穿帮。
 */
export function buildSafeExportFileName(
  projectName: string,
  version: ProjectVersion,
  updatedAt?: string
): {
  defaultBaseName: string;
  wasSanitized: boolean;
  removedTermsHint: string;
} {
  const rawCombined = `${projectName}-${version.name}`;
  const matchedTerms = Array.from(
    new Set(rawCombined.match(SENSITIVE_VERSION_PATTERNS) ?? [])
  );
  const { compactDate } = extractDocDateStrings(updatedAt);
  const sampleEnabled = isSampleStampEnabled(version);

  // 优先基于文档正式标题构建外发文件名
  let coreTitle = (version.docTitle || projectName)
    .replace(SENSITIVE_VERSION_PATTERNS, "")
    .replace(/[（(]\s*[)）]/g, "")
    .replace(/\s*·\s*/g, "_")
    .replace(/[\\/:*?"<>|]/g, "_")
    .replace(/\s+/g, "")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");

  if (!coreTitle) {
    coreTitle = projectName.replace(/[\\/:*?"<>|\s]/g, "");
  }

  // 合作方报价版：若有锁定客户抬头，前置简称增强正式商务感
  if (version.role === "partner" && version.quoteHeader) {
    const shortHeader = version.quoteHeader
      .replace(/有限责任公司|股份有限公司|服务有限公司|有限公司/g, "")
      .trim();
    if (shortHeader && !coreTitle.includes(shortHeader)) {
      coreTitle = `${shortHeader}_${coreTitle}`;
    }
    coreTitle = coreTitle.replace(/渠道报价单/g, "配置报价单");
  }

  // 若开启样例章且文件名尚未包含“样例/样页”，自动补齐“_样例”后缀
  if (sampleEnabled && !/样例|样页/.test(coreTitle)) {
    coreTitle = `${coreTitle}_样例`;
  } else if (!sampleEnabled && version.role === "client") {
    // 客户正式稿若标题里残留“（样例）”可保留标题原意，不额外强删用户正文标题
  }

  const defaultBaseName = sanitizeFileBaseName(
    `${coreTitle}_${compactDate}`,
    `${projectName}_${compactDate}`
  );

  return {
    defaultBaseName,
    wasSanitized:
      matchedTerms.length > 0 || version.name.includes("·"),
    removedTermsHint:
      matchedTerms.length > 0
        ? `已自动剥离「${matchedTerms.slice(0, 2).join(" / ")}」等内部标签`
        : "已隐藏内部受众备注，可直接外发转发",
  };
}
