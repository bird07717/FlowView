# FlowView 前端设计文档（视觉规范、页面结构、交互与接口契约）

> **设计风格基调**：现代轻奢浅色 SaaS 工作台（借鉴 **Gamma / Canva 的 Hero Banner 驱动首页** + **Notion / Linear 的极致克制留白** + **Cursor / Open Canvas 的 70/30 双栏 AI 协作画布**）  
> **技术栈**：Next.js (App Router) + React 19 + TypeScript + Tailwind CSS + shadcn/ui + Zustand + DeepSeek API

---

## 一、 视觉设计系统（Visual Design System）

### 1.1 色彩体系（Banner 渐变引导 + 克制浅色画布）
整体以**干净、低饱和度的冷白画布**为底，只在**首页顶部 Hero Banner、主行动按钮、风险拦截红线与角色版本胶囊**上使用高识别度语义色，确保用户长时间编辑交付文档不疲劳。

| 语义角色 | Hex 色值 | 使用场景 |
| :--- | :--- | :--- |
| **主背景（App Canvas）** | `#F8FAFC` | 首页主内容区底色、两栏工作页底层衬底 |
| **纯净画布（Surface / Paper）** | `#FFFFFF` | 左侧边栏、项目卡片、左 70% 交付文档纸张、右侧 AI 助手面板 |
| **品牌主色（Primary Indigo）** | `#2563EB` → `#4F46E5` | 主按钮、选中态指示条、AI 助手高亮元素 |
| **Hero Banner 渐变** | `linear-gradient(125deg, #0F172A 0%, #1E3A8A 48%, #0284C7 100%)` 叠加柔和径向光晕 | 首页顶部视觉焦点 Banner，高级深海蓝靛质感，既通用大气又隐约呼应海洋科技场景 |
| **分割线与描边（Hairline Border）** | `#E2E8F0` / 悬浮 `#CBD5E1` | 1px 极细卡片边框、两栏分割线 |
| **正文层级（Typography）** | 主标题 `#0F172A` / 正文 `#334155` / 次要 `#64748B` | 清晰的视觉层级对比 |
| **角色版本语义色** | 🔵 业主白标 `#0284C7`（浅底 `#E0F2FE`）<br>🟠 渠道报价 `#D97706`（浅底 `#FEF3C7`）<br>🟣 内部推进 `#7C3AED`（浅底 `#EDE9FE`） | 版本切换胶囊、项目卡片版本徽标、导出历史标签 |
| **风险合规语义色** | 🚨 高危拦截 `#DC2626`（浅底 `#FEF2F2`）<br>⚠️ 缺口/排版预警 `#D97706`（浅底 `#FFFBEB`）<br>✅ 合规通过 `#059669`（浅底 `#ECFDF5`） | 行内红线波浪、审校卡片、右上角导出合规状态灯 |

### 1.2 字体、圆角与阴影规范
* **字体栈**：`Inter, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`；数据时间码与报价数字采用 `JetBrains Mono` / `tabular-nums` 等宽对齐。
* **圆角体系**：Hero Banner `20px`（`rounded-2xl`）；项目卡片与交付纸张 `16px`（`rounded-xl`）；按钮与输入框 `10px`（`rounded-lg`）；角色/规则胶囊 `9999px`（`rounded-full`）。
* **阴影层级**：
  * 卡片常态：`0 1px 2px rgba(15, 23, 42, 0.04)`；
  * 卡片悬浮：`0 10px 24px -8px rgba(15, 23, 42, 0.10)`（配合 `translateY(-2px)` 轻量上浮）；
  * 交付纸张画布：`0 4px 20px -4px rgba(15, 23, 42, 0.06)`。

---

## 二、 页面架构与高保真线框布局

### 2.1 一级页面：标准 SaaS 首页（`/`）

```text
┌─────────────────────────┬───────────────────────────────────────────────────────────────┐
│ ◈ FlowView              │  ┌─────────────────────────────────────────────────────────┐  │
│ ─────────────────────── │  │  ✦ FlowView · AI 多视角交付与防串台工作台                │  │
│                         │  │  一份项目物料，安全编排出业主白标、渠道报价与内部推进版   │  │
│  导出与复制历史 (6)      │  │  [ + 新建项目并 AI 解析 ]   [ 体验示例：北洄河桥梁巡查 ] │  │
│  [全部][PDF][DOCX][微信] │  └─────────────────────────────────────────────────────────┘  │
│                         │                                                               │
│  ┌───────────────────┐  │  进行中的项目                              [ + 新建项目 ]      │
│  │ 📄 PDF · 刚刚     │  │                                                               │
│  │ 北洄河桥梁巡查     │  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌───┐ │
│  │ [业主白标版] ✅   │  │  │ 🔵🟠🟣 3版本  │  │ 🔵🟣 2版本    │  │ 🔵🟠🟣 3版本  │  │   │ │
│  │ [查看] [重下]     │  │  │ 北洄河桥梁巡查│  │ 湾屿理工海洋  │  │ 砚湖水库大坝  │  │ … │ │
│  └───────────────────┘  │  │ ─────────────│  │ 实验室设备    │  │ 检查与清理    │  │   │ │
│  ┌───────────────────┐  │  │ 🚨 2项待审校  │  │ ─────────────│  │ ─────────────│  │查 │ │
│  │ 📘 DOCX · 昨天    │  │  │ ⏰ 周一 17:00 │  │ 💡 商机纠偏   │  │ ⚠️ 缺水深参数 │  │看 │ │
│  │ 北洄河桥梁巡查     │  │  │              │  │              │  │              │  │更 │ │
│  │ [渠道报价版] ✅   │  │  │ 上次保存 14:15│  │ 上次保存 12/16│  │ 上次保存 12/22│  │多 │ │
│  └───────────────────┘  │  └──────────────┘  └──────────────┘  └──────────────┘  │&  │ │
│  ┌───────────────────┐  │   *(悬停卡片右上角出现 🗑 删除按钮，带二次确认)*          │搜 │ │
│  │ 💬 微信复制 · 昨天 │  │                                                       │索 │ │
│  │ 砚湖水库检查      │  │                                                       └───┘ │
│  │ [业主协同清单] ✅ │  │                                                               │
│  │ [预览] [再复制]   │  │                                                               │
│  └───────────────────┘  │                                                               │
│                         │                                                               │
│  ─────────────────────  │                                                               │
│  [ ⚙ API 设置 / 重置 ]  │                                                               │
└─────────────────────────┴───────────────────────────────────────────────────────────────┘
```

#### 首页核心组件规格
1. **左侧历史导出边栏（`ExportHistorySidebar` · 固定宽度 `272px`）**：
   * 顶部提供 4 态轻量筛选胶囊：`全部` / `PDF` / `DOCX` / `微信复制`；
   * 每条历史卡片展示：图标、项目名、版本胶囊、时间、合规标记（`✅ 已脱敏` 或 `⚠️ 强制导出`）；
   * 点击卡片弹出 **`HistoryPreviewModal`**：可查阅该次导出的正文/快照，一键再次下载 `.pdf`/`.docx` 或一键复制微信文案。
2. **中间主区域（`HomeMainArea` · `flex-1`, `max-w-6xl mx-auto px-8 py-6`）**：
   * **顶部 Hero Banner（`WorkspaceBanner` · 高度 `188px`）**：深海蓝靛柔光渐变卡片，左侧为标题、简介与主按钮（`+ 新建项目`、`进入场景 B 演示`），右侧为轻量玻璃态装饰预览卡片（展示“白标脱敏 ✅ / 报价隔离 🔒”微缩动效）。
   * **项目卡片行（`ProjectGridRow`）**：
     * 主展示区严格按**一行 3 个项目卡片**排布（`grid-cols-1 md:grid-cols-3`），右侧紧跟一个 **`...` 展开/搜索入口卡片（或按钮）**；
     * 点击卡片直接进入该项目的两栏核心工作页；悬浮右上角显示删除图标（防误删确认弹窗）；
     * 点击 **`...` 省略号**：展开 **`AllProjectsDrawer`（全量项目与搜索面板）**，支持输入**项目名称实时搜索**、按时间查看所有历史项目并直接跳转或删除。

---

### 2.2 新建项目弹窗流（`CreateProjectModal`）

点击首页 Banner 或项目区的 **`+`** 后唤起分步式干净弹窗（宽度 `640px`）：
1. **项目基础信息**：
   * 项目名称输入框（如：`北洄河二期水下检测`）；
2. **版本与注意事项配置（核心差异化区）**：
   * **一键预设版本芯片**：`+ 业主白标版`、`+ 渠道报价版`、`+ 内部推进版`、`+ 自定义版本`；
   * 每个选中的版本展示为独立可编辑标签卡，包含：
     * **版本名称**（如：`给袁工-白标样例`）
     * **受众标签**（如：`白标`、`禁报价`、`需标注样例`）
     * **本版本注意事项 / 红线规则**（多行输入，如：*“公司名先别放，价格绝对不能出现在这份里，表格打印不能丢最后一列”*）；
3. **导入项目物料**：
   * 支持**文本粘贴区**（聊天记录/便签/旧卡/录音转写）+ **文件拖拽区**（支持 `.txt` / `.md` / `.json` / `.xlsx`，前端实时用 SheetJS 解析 `.xlsx` 表头与行数据）；
4. **AI 自动解析动效 → 跳转**：
   * 点击 **`AI 解析并生成交付页`** → 调用 `/api/ai/parse`（DeepSeek API），展示 3 步流式解析进度（*读取物料与表格 → 提炼角色红线与隐蔽商机 → 生成各版本交付初稿*）→ 保存项目状态并自动路由至 `/workspace/[projectId]`。

---

### 2.3 二级页面：核心两栏交付工作页（`/workspace/[projectId]`）

严格执行 **左 70%（可编辑交互交付画布） + 右 30%（FlowView AI 助手）** 布局，零多余侧栏干扰。

```text
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│ ← 返回(自动保存)  北洄河桥梁巡查 │ [🔵 业主白标版] [🟠 渠道报价版] [🟣 内部推进版] [+]   │
│                                 │  🛡 2项待处理    [ 👁 预览分享页 ]  [ 📤 导出 ▾ ]      │
├───────────────────────────────────────────────────────────┬─────────────────────────────┤
│                                                           │  ✦ FlowView 助手  [+追加内容]│
│              【左侧 70%：可编辑交互交付页】                 │  [审校提醒(3)] [对话查料] [⚙规则]│
│                                                           ├─────────────────────────────┤
│  ┌─────────────────────────────────────────────────────┐  │                             │
│  │ 工具条：[编辑视图] [A4 打印边界检查 ⚠️]  [自动保存中] │  │  🚨 品牌暴露风险 (高危)      │
│  ├─────────────────────────────────────────────────────┤  │  检测到“沧汀水下科技”及原厂  │
│  │                                                     │  │  表述，违反白标红线          │
│  │  # 望桐桥 7 号墩水下巡查影像索引（样例）              │  │  📎 依据：贺旭 13:49 微信    │
│  │  ─────────────────────────────────────────────────  │  │  [ ✦ 一键 AI 脱敏改写 ]      │
│  │  [可编辑导语段 —— 越界词下显示红色波浪线并可点修]     │  │                             │
│  │                                                     │  │  🚨 报价串台风险 (高危)      │
│  │  ┌────┬────┬────┬──────┬──────────┬────────┬──────┐ │  │  备注栏混入“6.8万元”报价信息 │
│  │  │桥名│墩号│朝向│时间  │原始文件名 │视频时间 │说明  │ │  │  📎 依据：贺旭 13:52 微信    │
│  │  │望桐│P07 │北侧│12/18 │IMG_07N.. │▶04:18  │冲刷..│ │  │  [ ✦ 剥离并同步至渠道版 ]    │
│  │  │望桐│P07 │南侧│12/18 │IMG_07S.. │▶07:05  │微裂缝│ │  │                             │
│  │  │望桐│P08 │北侧│12/18 │IMG_08N.. │▶11:42  │正常  │ │  │  💡 缺口与商机提醒           │
│  │  └────┴────┴────┴──────┴──────────┴────────┴──────┘ │  │  • 配件待贺工晚间确认        │
│  │                                                     │  │  • 捕获新商机：沅砺拟自购S2  │
│  │  ┌───────────────────────────────────────────────┐  │  │    [ 跳至内部版拆单 → ]     │
│  │  │ ▶ 水下影像锚点预览 · 望桐桥 P07 北侧 (00:04:18) │  │  │                             │
│  │  │ [SVG/Canvas高仿真水下桥墩标注画面 + 进度条跳秒] │  │  │ ─────────────────────────── │
│  │  └───────────────────────────────────────────────┘  │  │ 💬 自然语言改稿或查询项目资料 │
│  │                                                     │  │ [例：南渡桥名字也别提...] [➤]│
│  └─────────────────────────────────────────────────────┘  └─────────────────────────────┘
└───────────────────────────────────────────────────────────┴─────────────────────────────┘
```

#### 左 70% 交互交付画布细化（`DeliverableCanvas`）
1. **多版本自适应呈现（均支持直接行内编辑）**：
   * **🔵 业主白标版（Client Deliverable）**：
     * 可编辑标题、摘要导语、说明备注；
     * **可编辑索引表**（严格对齐原题截图字段：`桥名 | 桥墩编号 | 朝向 | 拍摄时间 | 原始文件名 | 视频时间码 | 部位与问题说明`，支持增删改行）；
     * **照片 ↔ 视频锚点联动播放器（`VideoAnchorPlayer`）**：点击任意行的缩略图或时间码徽标，播放器平滑跳至对应秒数，渲染对应桥墩水下标注画面（带深度/朝向/裂缝框标与时间轴刻度），直接验证袁工“分清 7/8 号墩 + 点照片跳视频那几秒”的诉求；
     * **A4 打印边界检查模式**：切换后在画布上叠加真实 A4 纸边界虚线。默认竖版 A4 下直观标红**“最右列超出打印边界 34mm”**，点击 **`一键切换 A4 横向防截断排版`** 即刻自适应重排至安全区内。
   * **🟠 渠道报价版（Partner Quote）**：
     * 顶部显示 `抬头锁定：沅砺工程服务有限公司 🔒` 与 `已与业主版物理隔离` 徽章；
     * 可编辑汐眼 S2 标准包明细表格 + 自动实时小计；
     * **黄色待补挂起槽**：`⏳ 选配配件（贺旭 14:09 表示晚间确认）`，支持点击填入或通过 AI 指令补全（如“加一个水下定位信标 1.2 万”）并实时重算总价；
     * 底部附带可编辑的**发给贺工的微信跟进话术块**。
   * **🟣 内部推进版（Internal Deal & Pricing）**：
     * **原商机 Diff 核价卡片**：清晰对比 `6.8万（望桐+南渡，未含差旅）` → `待闫姐核单跑望桐桥 + 差旅价`，可编辑核价备注；
     * **隐藏商机捕获卡片**：展示系统识别的 `沅砺工程拟自购汐眼 S2 设备 1 台（含待定配件）`，点击 **`确认为独立设备商机`** 后完成拆分建档并更新状态。
2. **行内红线高亮（`InlineGuardrailHighlight`）**：
   * 审校出的违规片段在左侧画布正文/表格/页脚中以**红色半透明底色 + 红波浪下划线**标注；
   * 鼠标悬停或点击片段，右侧自动聚焦对应审校卡片并给出 DeepSeek 改写建议。

#### 右 30% FlowView AI 助手细化（`FlowViewAssistant`）
1. **顶部操作栏**：
   * 标题 `✦ FlowView 助手` + 按钮 **`[ + 追加内容 ]`**（弹出轻量抽屉，支持粘贴新微信/新便签或上传新文件，提交后触发 DeepSeek 增量解析，自动输出“新增规则/风险/待办变化”并写入项目上下文库）。
   * 3 个极简 Tab 切换：
     * **`审校提醒`**：展示 DeepSeek 语义审校结果（报价串台风险、品牌暴露风险、版式截断风险）+ 缺口与隐藏商机提醒；顶部提供 **`🔄 重新 AI 语义审校`** 按钮（用户手动改字后可随时重检，编辑停顿也会触发轻量提示）。
     * **`对话与查资料`**：展示对话记录，区分「改稿执行记录（带左侧已更新徽章）」与「项目信息查询回答（带原文引用胶囊，点击可展开原始物料原文）」。
     * **`规则设置 ⚙`**：当前版本所有规则的可视化管理——开关（隐藏我方品牌 / 屏蔽报价金额 / 锁定报价抬头 / 强制标注样例 / A4 防截断检查）、自定义禁词 Tags、自定义语义规则描述（直接注入 DeepSeek System Prompt 生效！）。
2. **底部常驻统一输入框**：
   * 无论当前在哪个 Tab，底部始终保留快捷自然语言输入框 + 3 个可点快捷指令芯片（如：`一键全文脱敏润色`、`查贺工几点提的配件`、`按袁工汇报口吻改写`）；
   * 发送后自动流向 DeepSeek API：若为**改稿意图**，直接更新左侧文档并提示变更摘要；若为**查询意图**，自动切至对话 Tab 并给出带原文依据的回答。

#### 右上角出口菜单（`ExportAndShareBar`）
1. **`👁 预览分享页`**：打开全屏纯净只读模态页（顶部可切换“模拟袁工打开链接效果”），彻底隐去编辑控件与原厂信息，保留完整的**点照片跳视频交互**，提供“复制模拟分享链接”按钮。
2. **`📤 导出 ▾` 下拉菜单**（触发前检查当前版本高危风险，若有未处理风险弹出软拦截确认框）：
   * **导出防截断 PDF（`.pdf`）**：自动应用 A4 横向防截断样式 → `html2pdf.js` 真实生成下载 → 写入左侧历史记录；
   * **导出 Word 文档（`.docx`）**：通过 `docx` 库按当前版本结构生成真实 Word 文件下载 → 写入左侧历史记录；
   * **复制微信排版文本**：自动按微信阅读习惯格式化为纯净文本 → 写入系统剪贴板并 Toast 提示 → 写入左侧历史记录。

---

## 三、 前端核心数据模型（TypeScript Schema）

统一使用 Zustand 管理状态并挂载 `persist` 中间件自动写入 `localStorage`（key: `flowview_workspace_v1`）：

```ts
export type AudienceRole = 'client' | 'partner' | 'internal';

export interface GuardrailRule {
  id: string;
  label: string;                // 如 "白标隐藏原厂名"
  type: 'mask_brand' | 'block_price' | 'lock_header' | 'require_tag' | 'layout_a4' | 'custom_semantic';
  enabled: boolean;
  description: string;          // 注入 DeepSeek 语义审校的规则说明
  keywords?: string[];          // 辅助快速高亮词
  sourceRef?: string;           // 如 "贺旭 13:49 微信"
}

export interface AuditIssue {
  id: string;
  severity: 'high' | 'medium';
  category: 'brand_leak' | 'price_leak' | 'header_mismatch' | 'layout_overflow' | 'semantic_risk';
  title: string;
  reason: string;               // DeepSeek 语义解释
  matchedText: string;          // 左侧命中片段
  suggestedFix: string;         // AI 建议替换文本或操作
  sourceRef?: string;           // 原始物料溯源
  resolved: boolean;
}

export interface InspectionRow {
  id: string;
  bridgeName: string;           // 桥名（如：望桐桥）
  pierCode: string;             // 桥墩编号（如：P07）
  orientation: string;          // 朝向（如：北侧）
  capturedAt: string;           // 拍摄时间
  rawFileName: string;          // 原始文件名
  videoTimecode: string;        // 视频时间码（如：00:04:18）
  videoSeconds: number;         // 用于联动播放器跳秒
  summary: string;              // 部位与问题说明
  defectTag: '冲刷' | '微裂缝' | '剥落' | '正常';
  waterDepth: string;           // 模拟水深标注
}

export interface QuoteItem {
  id: string;
  name: string;
  spec: string;
  qty: number;
  unitPrice: number | null;     // null 表示待定挂起槽位
  pendingNote?: string;
}

export interface ProjectVersion {
  id: string;
  name: string;                 // 如 "业主白标版 · 袁工"
  role: AudienceRole;
  tags: string[];               // 如 ["白标", "禁报价", "样例"]
  notes: string;                // 创建时填写的注意事项
  rules: GuardrailRule[];
  issues: AuditIssue[];
  // 交付内容块（按角色启用）
  docTitle: string;
  docHeaderBrand: string;       // 若白标版含 "沧汀" 则触发红线
  docSubtitle: string;
  introText: string;
  footerNote: string;
  printOrientation: 'portrait' | 'landscape';
  inspectionRows?: InspectionRow[];
  quoteHeader?: string;         // 如 "沅砺工程服务有限公司"
  quoteItems?: QuoteItem[];
  wechatReplyDraft?: string;
  internalDiff?: {
    originalAmount: string;
    revisedNote: string;
    hiddenOpportunities: {
      id: string;
      title: string;
      evidence: string;
      status: 'pending' | 'converted' | 'dismissed';
    }[];
  };
}

export interface SourceMaterial {
  id: string;
  type: 'crm_card' | 'transcript' | 'note' | 'wechat' | 'excel' | 'appended';
  title: string;
  timestamp: string;
  content: string;
  isMock?: boolean;
}

export interface Project {
  id: string;
  code: string;                 // 如 "CT-26110"
  name: string;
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
    content: string;
    citations?: string[];
    timestamp: string;
  }[];
}

export interface ExportHistoryItem {
  id: string;
  projectId: string;
  projectName: string;
  versionName: string;
  role: AudienceRole;
  format: 'pdf' | 'docx' | 'wechat';
  exportedAt: string;
  compliancePassed: boolean;
  snapshotText: string;         // 供首页左侧历史快捷预览与再次复制
}
```

---

## 四、 DeepSeek API 接入契约（Next.js Route Handlers）

所有 AI 请求统一经由 Next.js 服务端路由中转，环境变量读取 `DEEPSEEK_API_KEY`（Base URL：`https://api.deepseek.com`，默认模型：`deepseek-chat`），并允许用户在首页左下角「API 设置」中临时填入自有 Key（覆盖调试）；若未配置 Key 或网络异常，自动优雅降级至本地确定性规则与模拟引擎并给出明确提示，确保演示永不崩溃。

### 4.1 四个核心接口路由

| 路由 | 触发时机 | 输入 Payload | 输出结构（`response_format: json_object`） |
| :--- | :--- | :--- | :--- |
| `POST /api/ai/parse` | 新建项目导入物料 / 点击 `[+追加内容]` | 项目名、版本与注意事项、全部/新增物料文本 | `{ rules[], issues[], gaps[], hiddenOpportunities[], draftedContent, summary }` |
| `POST /api/ai/audit` | 点击重新审校 / 修改规则 / 编辑防抖触发 | 当前版本规则列表、当前交付页全文与表格、项目原始上下文 | `{ issues: AuditIssue[], complianceScore: number, summary: string }` |
| `POST /api/ai/edit` | 右侧自然语言改稿 / 点击一键 AI 脱敏改写 | 用户自然语言指令、当前版本 JSON、规则列表、原始上下文 | `{ intent: "edit", explanation: string, patchedFields: Partial<ProjectVersion>, newRules?: GuardrailRule[] }` |
| `POST /api/ai/query` | 右侧信息查询（或与 `/edit` 合并为统一 `/api/ai/assistant` 自动意图路由） | 用户提问、项目全部 `materials[]` | `{ intent: "query", answer: string, citations: { materialTitle, quote }[] }` |

> **工程优化建议**：实际实现时可将 `/api/ai/edit` 与 `/api/ai/query` 合并为一个统一的 **`POST /api/ai/assistant`** 接口，让 DeepSeek 根据用户输入自动判断是「直接修改左侧画布（返回 `patchedFields`）」还是「查询项目资料（返回 `answer + citations`）」，前端只需一个自然语言输入框，体验最丝滑。

---

## 五、 目录结构规划（`F:\FlowView`）

```text
F:\FlowView\
├── Documents\
│   ├── 01_FlowView_整体任务大纲.md
│   └── 02_FlowView_前端设计文档.md
├── src\
│   ├── app\
│   │   ├── layout.tsx                   # 全局字体、Toast、元数据
│   │   ├── page.tsx                     # 首页（左历史栏 + Banner + 3项目卡 + 搜索）
│   │   ├── workspace\[id]\page.tsx      # 核心两栏工作页（左70% + 右30%）
│   │   └── api\ai\
│   │       ├── parse\route.ts           # 物料解析与追加增量分析
│   │       ├── audit\route.ts           # DeepSeek 语义防串台审校
│   │       └── assistant\route.ts       # 统一自然语言改稿 + 信息查询
│   ├── components\
│   │   ├── home\                        # ExportHistorySidebar, WorkspaceBanner, ProjectCard, CreateProjectModal, AllProjectsDrawer
│   │   ├── workspace\                   # WorkspaceHeader, DeliverableCanvas, VideoAnchorPlayer, QuoteEditor, InternalDealView, SharePreviewModal
│   │   ├── assistant\                   # FlowViewAssistant, AuditPanel, ChatPanel, RuleSettingsPanel, AppendMaterialModal
│   │   └── ui\                          # shadcn/ui 基础组件
│   ├── lib\
│   │   ├── deepseek.ts                  # OpenAI SDK DeepSeek 客户端与容错降级
│   │   ├── export-pdf.ts                # A4 防截断 PDF 导出
│   │   ├── export-docx.ts               # docx-js 真 Word 导出
│   │   ├── export-wechat.ts             # 微信排版文本格式化与复制
│   │   └── parse-excel.ts               # SheetJS 解析上传的 .xlsx
│   ├── store\
│   │   └── useFlowViewStore.ts          # Zustand 状态树 + localStorage 持久化
│   └── data\
│       └── seed-projects.ts             # 林可 3 个预置项目（深度还原场景 B，同步预置 A/C）
├── .env.local.example                   # DEEPSEEK_API_KEY 模板
└── package.json
```

---

## 六、 交互验收清单（前端自测标准）

- [ ] **首页体验**：左侧历史导出栏支持按 `PDF / DOCX / 微信` 筛选与快捷回看；Banner 视觉精致；项目严格一行 3 个，支持删除、`+` 建项、`...` 展开更多与按项目名搜索。
- [ ] **建项解析流**：支持设置项目名、角色版本标签、注意事项并导入文本/Excel，调用 DeepSeek 自动解析并进入两栏页。
- [ ] **核心两栏体验**：左 70% 与右 30% 比例克制不拥挤；可切换 3 个角色版本；点击望桐桥 P07/P08 照片或时间码，水下预览区精准跳秒联动。
- [ ] **DeepSeek 真 AI 能力**：手动敲入显性或隐性越界句子能被 DeepSeek 语义拦截；自然语言改稿能真实改动左侧画布；提问能带原文溯源作答；追加新物料能增量更新风险与规则。
- [ ] **导出与持久化闭环**：A4 打印边界检测能直观演示最右列溢出并一键横向修复；真 `.pdf`、真 `.docx`、微信纯文本均可成功导出/复制并自动写入首页左侧历史栏；刷新页面或返回首页所有修改自动保留。
