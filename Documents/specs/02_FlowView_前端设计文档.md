# FlowView 前端设计文档（视觉规范、页面结构、交互与工程契约 · 审视增强版）

> **设计风格基调**：现代轻奢浅色 SaaS 工作台（借鉴 **Gamma / Canva 的 Hero Banner 驱动首页** + **Notion / Linear 的极致克制留白** + **Cursor / Open Canvas 的 70/30 双栏 AI 协作画布**）  
> **技术栈**：Next.js 15 (App Router) + React + TypeScript + Tailwind CSS + shadcn/ui + Zustand + DeepSeek API

---

## 一、 视觉设计系统（Visual Design System）

### 1.1 色彩体系（Banner 渐变引导 + 克制浅色画布）
整体以**干净、低饱和度的冷白画布**为底，只在**首页顶部 Hero Banner、主行动按钮、风险拦截红线与角色版本胶囊**上使用高识别度语义色，确保用户长时间审阅与编辑交付文档不疲劳。

| 语义角色 | Hex 色值 | 使用场景 |
| :--- | :--- | :--- |
| **主背景（App Canvas）** | `#F8FAFC` | 首页主内容区底色、两栏工作页画布衬底 |
| **纯净表面（Surface / Paper）** | `#FFFFFF` | 左侧历史边栏、项目卡片、左 70% 交付纸张、右侧 AI 助手面板 |
| **品牌主色（Primary Indigo）** | `#2563EB` → `#4F46E5` | 主操作按钮、激活态指示、AI 生成高亮反馈 |
| **Hero Banner 渐变** | `linear-gradient(125deg, #0F172A 0%, #1E3A8A 48%, #0284C7 100%)` 叠加柔和径向光晕 | 首页顶部视觉焦点 Banner，兼具通用现代 SaaS 质感与沉稳科技感 |
| **分割线与描边（Hairline Border）** | `#E2E8F0` / 悬浮 `#CBD5E1` | 1px 极细卡片边框、两栏分割线 |
| **文字层级（Typography）** | 标题 `#0F172A` / 正文 `#334155` / 辅助 `#64748B` | 高可读性对比层级 |
| **角色版本语义色** | 🔵 业主白标 `#0284C7`（浅底 `#E0F2FE`）<br>🟠 渠道报价 `#D97706`（浅底 `#FEF3C7`）<br>🟣 内部推进 `#7C3AED`（浅底 `#EDE9FE`） | 版本切换胶囊、项目卡片版本徽标、导出历史标签 |
| **风险合规语义色** | 🚨 高危越界 `#DC2626`（浅底 `#FEF2F2`）<br>⚠️ 缺口/版式预警 `#D97706`（浅底 `#FFFBEB`）<br>✅ 合规放行 `#059669`（浅底 `#ECFDF5`） | 风险片段标记、审校卡片、右上角导出合规状态胶囊 |

### 1.2 字体、圆角与阴影规范
* **字体栈**：`Inter, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`；时间码、金额与编号采用 `JetBrains Mono` / `tabular-nums` 等宽对齐。
* **圆角体系**：Hero Banner `20px`（`rounded-2xl`）；项目卡片与交付纸张 `16px`（`rounded-xl`）；按钮与输入框 `10px`（`rounded-lg`）；标签胶囊 `9999px`（`rounded-full`）。
* **阴影层级**：
  * 卡片常态：`0 1px 2px rgba(15, 23, 42, 0.04)`；
  * 卡片悬浮：`0 10px 24px -8px rgba(15, 23, 42, 0.10)`（配合 `translateY(-2px)` 平滑上浮）；
  * 交付纸张：`0 4px 20px -4px rgba(15, 23, 42, 0.06)`。

---

## 二、 页面架构与高保真线框布局

### 2.1 一级页面：标准 SaaS 首页（`/`）

```text
┌─────────────────────────┬───────────────────────────────────────────────────────────────┐
│ ◈ FlowView              │  ┌─────────────────────────────────────────────────────────┐  │
│ ─────────────────────── │  │  ✦ FlowView · AI 多视角交付与防串台工作台                │  │
│                         │  │  一份项目物料，安全编排出业主白标、渠道报价与内部推进版   │  │
│  导出与复制历史 (3)      │  │  [ + 新建项目并 AI 解析 ]   [ 直达标杆演示：北洄河巡查 ] │  │
│  [全部][PDF][DOCX][微信] │  └─────────────────────────────────────────────────────────┘  │
│                         │                                                               │
│  ┌───────────────────┐  │  我的跟进项目 (3)                      [ + 新建 ]  [ … 更多 ]  │
│  │ 📄 PDF · 14:20    │  │                                                               │
│  │ 北洄河桥梁巡查     │  │  ┌──────────────────┐ ┌──────────────────┐ ┌────────────────┐ │
│  │ [业主白标版] ✅   │  │  │ ★ 深度演示标杆   │ │ 高校科研 · 设备  │ │ 水利工程 · 渠道│ │
│  │ [快照] [重下]     │  │  │ 北洄河跨河桥梁巡查│ │ 湾屿理工海洋实验 │ │ 砚湖大坝检查清理│ │
│  └───────────────────┘  │  │ 🔵业主 🟠渠道 🟣内│ │ 🔵方案 🟠技术 🟣内│ │ 🔵清单 🟠估算  │ │
│  ┌───────────────────┐  │  │ ─────────────────│ │ ─────────────────│ │ ───────────────│ │
│  │ 📘 DOCX · 昨天    │  │  │ 🚨 2项串台风险待审│ │ 💡 48万商机待纠偏│ │ ⚠️ 16万预期冲突│ │
│  │ 湾屿理工海洋实验   │  │  │ ⏰ 周一 17:00 死线│ │ ⏰ 春季采购立项  │ │ ⏰ 周五中午前  │ │
│  │ [分项报价版] ✅   │  │  └──────────────────┘ └──────────────────┘ └────────────────┘ │
│  └───────────────────┘  │   *(主区严格一行 3 张卡片；悬停右上角显示 🗑 删除带确认；      │
│  ┌───────────────────┐  │     点击「… 更多」展开全量项目抽屉并支持按项目名称实时搜索)*   │
│  │ 💬 微信复制 · 昨天 │  │                                                               │
│  │ 砚湖大坝检查清理   │  │  ┌─────────────────────────────────────────────────────────┐  │
│  │ [业主协同单] ✅   │  │  │ 🎯 首次体验快速导览（可一键关闭）：                      │  │
│  │ [查看] [再复制]   │  │  │ ① 点进「北洄河巡查」看 AI 防串台拆雷与点照片跳视频交互   │  │
│  └───────────────────┘  │  │ ② 试着输入隐晦原厂话术或追加新消息，实测 DeepSeek 语义审校│  │
│                         │  └─────────────────────────────────────────────────────────┘  │
│  ─────────────────────  │                                                               │
│  [⚙ API设置] [↺ 重置]  │                                                               │
└─────────────────────────┴───────────────────────────────────────────────────────────────┘
```

#### 首页组件关键交互细则
1. **左侧历史导出边栏（`ExportHistorySidebar` · 宽 `276px`）**：
   * 支持 `全部 / PDF / DOCX / 微信复制` 过滤；
   * 点击「快照/查看」弹出 `HistoryPreviewModal` 展示当时导出的版本快照全文；点击「重下」直接用保存的结构化版本快照再次调用导出器生成 `.pdf` / `.docx` 文件，点击「再复制」直接写入剪贴板。
2. **项目卡片区与省略号搜索（`ProjectGridRow` + `AllProjectsDrawer`）**：
   * 主页面始终展示最近活跃的 **3 个项目卡片（一行 3 列）**，确保视觉极度清爽；
   * 当项目超过 3 个或用户点击右侧 **`… 更多 / 搜索`** 按钮时，从右侧滑出 `AllProjectsDrawer`，提供**项目名称搜索输入框**（实时高亮匹配）与完整历史项目列表，支持打开、新建或删除。
3. **左下角系统工具栏**：
   * **`⚙ API 设置`**：显示当前服务端 DeepSeek 连接状态（`已连接服务端 Key` / `使用自定义 Key`），支持用户填入自定义 `DEEPSEEK_API_KEY` 调试；
   * **`↺ 重置演示`**：一键清除 `localStorage` 修改并恢复到初始 3 个项目的最佳演示起点（方便评委反复测试）。

---

### 2.2 新建项目弹窗流（`CreateProjectModal`）

点击 **`+ 新建项目`** 唤起模态框（宽 `680px`）：
1. **项目名称 & 交付死线（可选）**：如 `澄浦港码头桩基水下复检`。
2. **配置项目受众版本（支持多选预设 + 自定义）**：
   * 一键添加预设模板芯片：`+ 业主白标版`、`+ 渠道报价版`、`+ 内部推进版`、`+ 自定义版本`；
   * 每个已选版本显示为可编辑卡片：
     * **版本名**（如 `业主白标版`）
     * **标签 Tags**（回车添加，如 `白标`、`禁报价`、`需标样例`）
     * **本版本注意事项（核心输入，直接转化为 AI 审校规则）**：如 *“不要出现我方公司名，不要带任何价格数字，突出点位与视频时间对应关系”*。
3. **导入原始物料**：
   * 多行粘贴框（粘贴微信直接复制记录、便签、项目卡、转写片段）+ 拖拽文件区（支持 `.txt` / `.md` / `.json` / `.xlsx`，`.xlsx` 由 SheetJS 自动解析为 Markdown/JSON 表格并预览行数）；
   * 提供一个 **`填入测试样例物料`** 小按钮，方便评委手边没文件时也能一键测通真实 DeepSeek 建项解析全流程！
4. **DeepSeek 自动解析与建项**：点击「开始 AI 解析」，展示实时步骤反馈，完成后写入 Store 并跳转 `/workspace/[id]`。

---

### 2.3 二级页面：核心两栏交付工作页（`/workspace/[projectId]`）

严格采用 **左 70%（可编辑交互交付画布） + 右 30%（FlowView AI 助手）** 双栏架构：

```text
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│ ← 返回首页(已自动保存)  北洄河跨河桥梁水下巡查 │ [🔵业主白标版] [🟠渠道报价版] [🟣内部版] [+] │
│                                               │  🛡 2项高危越界  [👁 预览分享页] [📤 导出▾] │
├───────────────────────────────────────────────────────────┬─────────────────────────────┤
│                                                           │ ✦ FlowView 助手             │
│              【左侧 70%：可编辑交互交付页】                 │ [📎原始物料(5)] [+追加内容] │
│                                                           │ [审校提醒(3)] [对话查料] [⚙规则]│
│  ┌─────────────────────────────────────────────────────┐  ├─────────────────────────────┤
│  │ 画布模式：[📝 交互编辑] [🖨 A4 打印边界检查 (⚠️溢出)] │  │ ⚡ DeepSeek 语义审校已完成   │
│  ├─────────────────────────────────────────────────────┤  │                             │
│  │  [页眉来源标识输入区] 🚨 沧汀水下科技 · 工程巡查组   │  │ 🚨 品牌暴露风险 (高危)      │
│  │  # 望桐桥 7 号墩水下巡查影像索引（样例）              │  │ 页眉与导语暴露“沧汀”及原厂  │
│  │  ─────────────────────────────────────────────────  │  │ 研发身份，违背白标交付要求  │
│  │  [可编辑导语说明块]                                 │  │ 📎 溯源：贺旭 13:49 微信    │
│  │   ⚠️ 下方风险定位条：点击高亮并一键替换命中片段      │  │ [定位画布] [✦ 一键AI脱敏]   │
│  │                                                     │  │                             │
│  │  ┌────┬────┬────┬──────┬──────────┬────────┬──────┐ │  │ 🚨 报价串台风险 (高危)      │
│  │  │桥名│墩号│朝向│时间  │原始文件名 │视频时间 │说明  │ │  │ 页脚备注混入“6.8万元”两桥总 │
│  │  │望桐│P07 │北侧│12/18 │IMG_07N.. │▶04:18  │冲刷..│ │  │ 价，严禁出现在袁工版本中    │
│  │  │望桐│P07 │南侧│12/18 │IMG_07S.. │▶07:05  │微裂缝│ │  │ 📎 溯源：贺旭 13:52 微信    │
│  │  │望桐│P08 │北侧│12/18 │IMG_08N.. │▶11:42  │对照..│ │  │ [定位画布] [✦ 一键剥离价格] │
│  │  └────┴────┴────┴──────┴──────────┴────────┴──────┘ │  │                             │
│  │                                                     │  │ ⚠️ A4 竖版打印最右列截断     │
│  │  ┌───────────────────────────────────────────────┐  │  │ [✦ 一键切换 A4 横向自适应]  │
│  │  │ ▶ 水下影像锚点预览 · 望桐桥 P07 北侧 (00:04:18) │  │  │                             │
│  │  │ [高仿真水下桥墩声呐/光学标注视图 + 时间轴跳秒] │  │  │ 💡 缺口与隐藏商机 (2)       │
│  │  └───────────────────────────────────────────────┘  │  │ • 配件待贺工晚间确认        │
│  │                                                     │  │ • 隐藏商机：沅砺拟自购S2    │
│  │  [可编辑页脚备注块] 🚨 注：两座桥打包参考价 6.8 万   │  │ ─────────────────────────── │
│  └─────────────────────────────────────────────────────┘  │ [快捷芯片: 一键全页合规润色] │
│                                                           │ [输入改稿指令或查询物料... ➤]│
└───────────────────────────────────────────────────────────┴─────────────────────────────┘
```

---

## 三、 四大关键工程避坑规范（开发必读）

### 3.1 中文输入法（IME）安全的编辑与红线标注分离设计
* **严禁**在原生 `contentEditable` 节点内部边打字边用 React 动态包裹 `<span>` 高亮标签，否则中文拼音输入法选词时光标会瞬间跳回段首！
* **标准实现方式**：
  * 标题、页眉、导语、表格单元格、备注采用受控无边框自适应 `<textarea>` / `<input>`（像 Notion 块一样丝滑输入，绝对不吞中文输入法光标）；
  * 当某个文本块命中 `AuditIssue.matchedText` 时，在该块外框加柔和红色左边框（`border-l-4 border-red-500 bg-red-50/40`），并在块紧下方渲染一条紧凑的**行内风险定位胶囊条**（展示精确命中的红波浪词 + `一键替换为建议文案` 按钮）；点击右侧审校卡的 `[定位画布]` 时，左侧对应块平滑滚动至视口中央并脉冲高亮闪烁。

### 3.2 防截断 PDF 导出：弃用易崩的旧版 `html2pdf.js`，改用 `modern-screenshot` + `jsPDF`
* **避坑原因**：Tailwind CSS v4 默认使用 `oklch()` 颜色空间，`html2canvas` / `html2pdf.js` 解析 `oklch()` 会直接抛出运行时异常崩溃；且纯 `jsPDF.text()` 写中文需要打包近 10MB 字体文件。
* **标准实现方式**：
  * 使用 **`modern-screenshot` (`domToPng`)**（原生支持现代 CSS / `oklch` / SVG / 表格边框，设置 `scale: 2` 高清采样）截取纯净导出容器节点，再送入 **`jsPDF`**（按当前版本的 `printOrientation: 'landscape' | 'portrait'` 创建标准 A4 页面，自动分页与留白）生成 `.pdf` 下载。
  * **A4 打印边界检查交互**：开启「A4 打印边界检查」时，若当前含 7 列宽表且处于 `portrait`（竖版 A4 有效宽约 720px），右侧第 7 列自然超出红色 A4 安全裁切虚线并展示 `⚠️ 最右列将被打印裁切` 遮罩；切换为 `landscape`（横版 A4 有效宽约 1040px）后，7 列完整落入绿色安全框内，导出的 PDF 亦同步采用横向 A4。

### 3.3 真 `.docx` Word 导出的中文与表格防挤压规范
* 使用 `docx` (`docx-js`) + `file-saver` 构建文档时：
  * 所有 `TextRun` 显式声明 `font: "Microsoft YaHei"`，确保 Windows / macOS Word 与 WPS 打开无字体回退错乱；
  * 所有 `Table` 显式设置 `width: { size: 100, type: WidthType.PERCENTAGE }`，当列数 ≥ 6 时将该节页面方向设为横向（`PageOrientation.LANDSCAPE`），彻底杜绝 Word 表格挤压成竖排单字列。

### 3.4 Next.js SSR 水合安全与 `localStorage` 轻量化存储
* Zustand `persist` 在 Next.js App Router 下需配合自定义 `useHydrated()` 钩子：客户端完成挂载前渲染轻量骨架屏，挂载后再读取 `localStorage`，做到 **0 Hydration Error**。
* `ExportHistoryItem` 只存储结构化的版本快照 JSON 与纯文本摘要（单条 < 5KB），绝不往 `localStorage` 存 PDF/DOCX 二进制 Base64，点击历史栏「重下」时直接调用同一个纯前端导出函数秒级重新生成文件。

---

## 四、 增强版前端核心数据模型（支持三场景与任意新建项目泛化）

```ts
export type AudienceRole = 'client' | 'partner' | 'internal';

export interface GuardrailRule {
  id: string;
  label: string;
  type: 'mask_brand' | 'block_price' | 'lock_header' | 'require_tag' | 'layout_a4' | 'custom_semantic';
  enabled: boolean;
  description: string;          // 直接拼入 DeepSeek 审校 Prompt 的语义规则描述
  keywords?: string[];          // 辅助本地毫秒级高亮与兜底检测
  sourceRef?: string;           // 如 "贺旭 13:49 微信"
}

export interface AuditIssue {
  id: string;
  severity: 'high' | 'medium';
  category: 'brand_leak' | 'price_leak' | 'header_mismatch' | 'layout_overflow' | 'semantic_risk';
  title: string;
  reason: string;
  targetBlockId?: string;       // 精确指向左侧命中的内容块 ID，支持一键滚动定位
  matchedText: string;          // 原文命中片段
  suggestedFix: string;         // 一键替换文本（若为版式问题则为操作指令如 "SWITCH_LANDSCAPE"）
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
  defectTag: '冲刷' | '微裂缝' | '剥落' | '正常';
  waterDepth: string;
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
  unitPrice: number | null;     // null 代表待确认挂起项
  pendingNote?: string;
}

export interface HiddenOpportunity {
  id: string;
  title: string;
  estimatedValue: string;
  evidence: string;
  status: 'pending' | 'converted' | 'dismissed';
}

export interface ProjectVersion {
  id: string;
  name: string;
  role: AudienceRole;
  tags: string[];
  notes: string;                // 用户创建版本时填写的注意事项
  rules: GuardrailRule[];
  issues: AuditIssue[];

  // 通用文档骨架（所有项目、所有版本皆可编辑与导出）
  docHeaderBrand: string;       // 页眉落款单位/品牌（白标版若含原厂名即触发拦截）
  docTitle: string;
  docSubtitle: string;
  introText: string;
  sections: { id: string; heading: string; body: string }[];
  genericTable?: GenericTableData;
  footerNote: string;
  printOrientation: 'portrait' | 'landscape';

  // 场景化增强交互块（按需挂载，有则渲染专项高光交互）
  inspectionRows?: InspectionRow[];       // 挂载时激活「索引宽表 + 照片↔视频时间轴跳秒播放器」
  quoteHeader?: string;                   // 挂载时激活「锁定抬头报价单 + 待补配件挂起槽」
  quoteItems?: QuoteItem[];
  wechatReplyDraft?: string;
  internalDealBoard?: {                   // 挂载时激活「原商机 Diff 核价 + 隐藏商机拆分面板」
    originalBaseline: string;
    revisedPlan: string;
    pricingAskNote: string;
    hiddenOpportunities: HiddenOpportunity[];
  };
}

export interface SourceMaterial {
  id: string;
  type: 'crm_card' | 'transcript' | 'note' | 'wechat' | 'excel' | 'appended';
  title: string;
  timestamp: string;
  content: string;
  isMock?: boolean;             // true 时在 UI 显式标注「示例素材」
}

export interface Project {
  id: string;
  code: string;
  name: string;
  sceneTag: string;             // 如 "桥梁巡查 · 渠道三方"
  isFeaturedDemo?: boolean;     // 标记场景 B 主攻标杆卡
  deadline?: string;
  updatedAt: string;
  materials: SourceMaterial[];
  versions: ProjectVersion[];
  activeVersionId: string;
  gaps: { id: string; text: string; sourceRef: string; resolved: boolean }[];
  chatHistory: {
    id: string;
    role: 'user' | 'assistant';
    intent?: 'edit' | 'query' | 'append';
    engine?: 'deepseek' | 'local_fallback';
    content: string;
    citations?: { title: string; quote: string }[];
    appliedSummary?: string;
    timestamp: string;
  }[];
}

export interface ExportHistoryItem {
  id: string;
  projectId: string;
  projectName: string;
  versionId: string;
  versionName: string;
  role: AudienceRole;
  format: 'pdf' | 'docx' | 'wechat';
  exportedAt: string;
  compliancePassed: boolean;
  snapshotText: string;
  versionSnapshot: ProjectVersion; // 供后续一键重新生成下载 PDF / DOCX
}
```

---

## 五、 目录结构规划（`F:\FlowView`）

```text
F:\FlowView\
├── Documents\
│   ├── 00_原始赛题与三场景物料基线.md
│   ├── 01_FlowView_整体任务大纲.md
│   ├── 02_FlowView_前端设计文档.md
│   └── 03_FlowView_AI提示词与工程避坑规范.md
├── src\
│   ├── app\
│   │   ├── layout.tsx                   # 全局字体、Toaster、元数据
│   │   ├── page.tsx                     # 首页（左导出档案 + Banner + 3项目卡 + 搜索抽屉）
│   │   ├── workspace\[id]\page.tsx      # 核心两栏工作页（左70%画布 + 右30%助手）
│   │   └── api\ai\
│   │       ├── parse\route.ts           # 新建项目物料解析 & 追加物料增量解析
│   │       ├── audit\route.ts           # DeepSeek 三层语义防串台审校
│   │       └── assistant\route.ts       # 自然语言直接改稿 + 原始物料溯源问答 + 动态加规则
│   ├── components\
│   │   ├── home\                        # ExportHistorySidebar, WorkspaceBanner, ProjectCard, CreateProjectModal, AllProjectsDrawer, HistoryPreviewModal, ApiSettingsModal
│   │   ├── workspace\                   # WorkspaceHeader, DeliverableCanvas, VideoAnchorPlayer, QuoteSheetBlock, InternalDealBlock, GenericTableBlock, SharePreviewModal, ExportConfirmModal
│   │   ├── assistant\                   # FlowViewAssistant, AuditTab, ChatQueryTab, RuleSettingsTab, SourceMaterialsDrawer, AppendMaterialModal
│   │   └── ui\                          # shadcn/ui 基础组件
│   ├── lib\
│   │   ├── deepseek.ts                  # DeepSeek 客户端封装、JSON 安全解析与本地降级兜底
│   │   ├── local-audit-fallback.ts      # 无 Key / 断网时的确定性混合审校与兜底引擎
│   │   ├── export-pdf.ts                # modern-screenshot + jsPDF 防截断 A4 PDF 导出
│   │   ├── export-docx.ts               # docx-js 中文自适应横向/纵向真 Word 导出
│   │   ├── export-wechat.ts             # 微信排版纯文本生成与剪贴板写入
│   │   ├── parse-excel.ts               # SheetJS 前端解析 .xlsx
│   │   └── use-hydrated.ts              # Next.js SSR 水合安全钩子
│   ├── store\
│   │   └── useFlowViewStore.ts          # Zustand 状态树 + localStorage 持久化与重置
│   └── data\
│       └── seed-projects.ts             # 场景 B（深度全功能）+ 场景 A & C（完整可交互）种子数据
├── .env.local.example                   # DEEPSEEK_API_KEY 配置模板
└── package.json
```

---

## 六、 前端全链路交互验收清单

- [ ] **首页与多项目**：左侧导出历史可按 `PDF / DOCX / 微信` 过滤、查看快照、重新下载与再复制；Banner 视觉精致；主区一行 3 张项目卡（B/A/C 均可点入正常交互，无空白页）；支持二次确认删除、`...` 抽屉按项目名称搜索、`+` 新建项目。
- [ ] **建项与解析**：支持多角色版本预设、标签、注意事项输入及文本/Excel 导入（含一键填入测试样例），DeepSeek 自动解析生成结构化版本并进入工作页。
- [ ] **左 70% 画布**：中文拼音输入流畅不跳光标；望桐桥 P07/P08 点击缩略图或时间码精准联动下方水下巡查画面跳秒；开启 A4 打印检查可直观看到竖版最右列截断并一键切横向修复；渠道版支持补全待定配件重算总价；内部版支持一键拆分隐藏设备商机。
- [ ] **右 30% DeepSeek 助手**：`[📎原始物料]` 可随时查阅并溯源高亮；手动输入隐晦越界句（如“我们原厂研发刚按两桥打包价测过”）可被 DeepSeek 语义审校精准抓出并一键改写；自然语言指令可直接修改左稿；提问可带物料引用回答；`[+追加内容]` 支持一键测试芯片与自由输入增量解析；规则设置修改后即时生效。
- [ ] **导出、分享与持久化**：高危风险未消时点导出触发软拦截弹窗；导出的 `.pdf` 与 `.docx` 打开无乱码、无 `oklch` 报错、无列截断；分享预览页纯净无编辑栏且保留交互；刷新或回首页所有状态完整保留。
