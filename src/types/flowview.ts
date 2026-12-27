export type AudienceRole = "client" | "partner" | "internal";

export interface GuardrailRule {
  id: string;
  label: string;
  type:
    | "mask_brand"
    | "block_price"
    | "lock_header"
    | "require_tag"
    | "layout_a4"
    | "custom_semantic";
  enabled: boolean;
  description: string; // 直接拼入 DeepSeek 审校 Prompt 的语义规则描述
  keywords?: string[]; // 辅助本地毫秒级高亮与兜底检测
  sourceRef?: string; // 如 "客户沟通记录 13:49"
}

export interface AuditIssue {
  id: string;
  severity: "high" | "medium";
  category:
    | "brand_leak"
    | "price_leak"
    | "header_mismatch"
    | "layout_overflow"
    | "semantic_risk"
    | "overpromise";
  title: string;
  reason: string;
  targetBlockId?: string; // 精确指向左侧命中的内容块 ID，支持一键滚动定位
  matchedText: string; // 原文命中片段
  suggestedFix: string; // 一键替换文本（若为版式问题则为操作指令如 "SWITCH_LANDSCAPE"）
  sourceRef?: string;
  resolved: boolean;
}

export interface InspectionRow {
  id: string;
  bridgeName: string;
  pierCode: string;
  orientation: string;
  capturedAt: string;
  rawFileName: string;
  videoTimecode: string;
  videoSeconds: number;
  summary: string;
  defectTag: "冲刷" | "微裂缝" | "剥落" | "正常";
  waterDepth: string;
}

export interface VideoAppendixFrame {
  id: string;
  rowId: string;
  pierCode: string;
  bridgeName: string;
  orientation: string;
  timecode: string;
  seconds: number;
  caption: string;
  imageDataUrl: string;
  sourceType: "video_frame" | "simulated_frame";
  capturedAt: string;
}

export interface GenericTableData {
  id: string;
  title: string;
  columns: string[];
  rows: string[][];
}

export interface QuoteItem {
  id: string;
  name: string;
  spec: string;
  qty: number;
  unitPrice: number | null; // null 代表待确认挂起项
  pendingNote?: string;
}

export interface HiddenOpportunity {
  id: string;
  title: string;
  estimatedValue: string;
  evidence: string;
  status: "pending" | "converted" | "dismissed";
  convertedProjectId?: string;
}

export interface ProjectVersion {
  id: string;
  name: string;
  role: AudienceRole;
  tags: string[];
  notes: string; // 用户创建版本时填写的注意事项
  rules: GuardrailRule[];
  issues: AuditIssue[];

  // 通用文档骨架（所有项目、所有版本皆可编辑与导出）
  docHeaderBrand: string; // 页眉落款单位/品牌（白标版若含原厂名即触发拦截）
  docTitle: string;
  docSubtitle: string;
  introText: string;
  sections: { id: string; heading: string; body: string }[];
  genericTable?: GenericTableData;
  footerNote: string;
  printOrientation: "portrait" | "landscape";
  showSampleStamp?: boolean; // 开启后在画布、预览页与导出 PDF/DOCX 加盖「样例 · 仅供版式确认」工程章

  // 场景化增强交互块（按需挂载，有则渲染专项高光交互）
  inspectionRows?: InspectionRow[]; // 挂载时激活「通用视频时间码索引表 + 原片/仿真跳秒播放器」
  videoIndexTitle?: string; // 可选自定义视频索引表标题
  videoIndexColumns?: [string, string, string, string, string, string, string]; // 可选自定义 7 列表头
  videoIndexMode?: "compact" | "full"; // "compact" = 2列极简打点（先传视频边看边记）；"full" 或未填 = 7列完整宽表
  quoteHeader?: string; // 挂载时激活「锁定抬头报价单 + 待补配件挂起槽」
  quoteItems?: QuoteItem[];
  wechatReplyDraft?: string;
  internalDealBoard?: {
    // 挂载时激活「原商机 Diff 核价 + 隐藏商机拆分面板」
    originalBaseline: string;
    revisedPlan: string;
    pricingAskNote: string;
    hiddenOpportunities: HiddenOpportunity[];
  };
}

export interface SourceMaterial {
  id: string;
  type: "crm_card" | "transcript" | "note" | "wechat" | "excel" | "manual" | "appended";
  title: string;
  timestamp: string;
  content: string;
  isMock?: boolean; // true 时在 UI 显式标注「示例素材」
}

export interface ProjectGap {
  id: string;
  text: string;
  sourceRef: string;
  resolved: boolean;
  linkedProjectId?: string;
  linkedTargetBlock?: string;
  linkedActionLabel?: string;
}

export interface VersionRippleAction {
  versionId: string;
  versionName: string;
  role: AudienceRole;
  impacted: boolean;
  actionBadge: string;
  changeSummary: string;
  newRules: GuardrailRule[];
  patch?: Partial<ProjectVersion>;
}

export interface AppendRippleResult {
  engine: "deepseek" | "local_fallback";
  summary: string;
  newGaps: { text: string; sourceRef: string }[];
  resolvedGapIds: string[];
  versionDispatches: VersionRippleAction[];
  createdVersions?: ProjectVersion[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  intent?: "edit" | "query" | "append";
  engine?: "deepseek" | "local_fallback";
  content: string;
  citations?: { title: string; quote: string }[];
  appliedSummary?: string;
  auditStatusNote?: {
    passed: boolean;
    unresolvedCount: number;
    message: string;
  };
  timestamp: string;
}

export interface ProjectStatusHighlight {
  tone: "danger" | "warning" | "info" | "success";
  text: string;
}

export interface Project {
  id: string;
  code: string;
  name: string;
  sceneTag: string; // 如 "工程巡查 · 渠道三方"
  status?: "active" | "completed";
  isFeaturedDemo?: boolean; // 标记首页主攻标杆卡
  statusHighlight?: ProjectStatusHighlight; // 无高危越界时首页卡片展示的关键状态提示
  deadline?: string;
  updatedAt: string;
  materials: SourceMaterial[];
  versions: ProjectVersion[];
  activeVersionId: string;
  gaps: ProjectGap[];
  chatHistory: ChatMessage[];
}

export interface AppliedFixRecord {
  issueId: string;
  issueTitle: string;
  targetBlockId?: string;
  beforeText: string;
  afterText: string;
}

export interface StickyNote {
  id: string;
  content: string;
  color: "amber" | "blue" | "emerald" | "violet";
  done: boolean;
  updatedAt: string;
}

export interface ExportHistoryItem {
  id: string;
  projectId: string;
  projectName: string;
  versionId: string;
  versionName: string;
  fileName?: string; // 真实外发去敏文件名（供展示与重下复用）
  role: AudienceRole;
  format: "pdf" | "docx" | "wechat";
  exportedAt: string;
  compliancePassed: boolean;
  snapshotText: string;
  versionSnapshot: ProjectVersion; // 供后续一键重新生成下载 PDF / DOCX
}
