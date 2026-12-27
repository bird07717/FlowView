<div align="center">

<img src="./src/app/icon.svg" alt="FlowView Logo" width="76" height="76" />

<h1>FlowView</h1>

<p><strong>面向 B2B 销售与交付团队的 AI 多视角项目工作台</strong></p>
<p>一处录入零散记录 · 按收件人权限自动分稿 · 发前防越界纠错 · 防截断专业交付</p>

<p>
  <a href="#demo"><img src="https://img.shields.io/badge/Live_Demo-No_Login-2563EB?style=for-the-badge&logo=rocket&logoColor=white" alt="Live Demo" /></a>
  <a href="#features"><img src="https://img.shields.io/badge/Features-Core_Modules-4F46E5?style=for-the-badge&logo=sparkles&logoColor=white" alt="Features" /></a>
  <a href="#quickstart"><img src="https://img.shields.io/badge/Quick_Start-Local_Setup-059669?style=for-the-badge&logo=gnubash&logoColor=white" alt="Quick Start" /></a>
  <a href="#adr"><img src="https://img.shields.io/badge/ADR_Docs-001--005-0F172A?style=for-the-badge&logo=bookstack&logoColor=white" alt="ADR Docs" /></a>
</p>

<p>
  <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 15" /></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white" alt="React 19" /></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5" /></a>
  <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" /></a>
  <a href="https://zustand-demo.pmnd.rs/"><img src="https://img.shields.io/badge/Zustand-5-4338CA?style=flat-square" alt="Zustand 5" /></a>
  <a href="#transparency"><img src="https://img.shields.io/badge/AI-DeepSeek_Flash-4D6BFE?style=flat-square&logo=openai&logoColor=white" alt="DeepSeek Flash" /></a>
  <a href="#features"><img src="https://img.shields.io/badge/Export-PDF_%7C_DOCX_%7C_WeChat-0D9488?style=flat-square" alt="Export PDF DOCX WeChat" /></a>
  <a href="#demo"><img src="https://img.shields.io/badge/Access-No_Login_Required-16A34A?style=flat-square" alt="No Login Required" /></a>
</p>

<p>
  <a href="#overview">产品形态</a> ·
  <a href="#guardrails">三大防线</a> ·
  <a href="#features">核心功能</a> ·
  <a href="#demo">3 分钟体验</a> ·
  <a href="#transparency">透明边界</a> ·
  <a href="#quickstart">本地启动</a> ·
  <a href="#adr">目录与 ADR</a>
</p>

</div>

> [!TIP]
> **在线体验地址（免登录直开）**：`待部署后填入`  
> FlowView 不是再造一个单文档生成器，而是解决 B2B 销售在多方协同项目中 **“同一批零散记录发给业主、渠道与内部团队时，易泄密、易乱承诺、易漏事”** 的 AI 项目工作台。

---

<a id="overview"></a>

## 产品形态与核心闭环

从杂乱微信记录、手机随记、Excel 表格与现场视频原片出发，经过统一 AI 编排与权限路由，输出彼此隔离、发前过检、不裁切的专业交付件：

```mermaid
flowchart LR
  A["零散原料输入 (微信 / 随记 / Excel / MP4)"] --> B["AI 编排与权限路由 (@项目 / 快捷指令 / 补充解析)"]
  B --> C["三方隔离工作台 (业主白标版 / 渠道报价版 / 内部推进版)"]
  C --> D["发前纠错门禁与多格式交付 (PDF / Word / 影像附录 / 微信话术 / 隔离预览页)"]
```

<table>
  <tr>
    <td width="33%" valign="top">
      <strong>首页 · 全局项目指挥台</strong><br /><br />
      左侧集中呈现跟进紧急度时间线、外发留痕与随手记便签；中央搭载双模式超级输入框，可在<strong>全局项目助手（<code>@</code> / <code>/</code>）</strong>与<strong>整理新项目解析</strong>之间一键切换，无需翻找多个目录即可盘点全部在跟项目。
    </td>
    <td width="33%" valign="top">
      <strong>工作台 · 三栏协同编辑室</strong><br /><br />
      顶部为<strong>发件流转路径管线</strong>与版本切换栏；中央为支持 A4 纵向/横向无缝切换的可编辑交付画布（宽表自动预警）；右侧为悬浮玻璃 Tab 的 <strong>FlowView 助手</strong>，聚合发前纠错、AI 对话与资料待办。
    </td>
    <td width="33%" valign="top">
      <strong>收件侧 · 物理隔离只读页</strong><br /><br />
      通过独立参数路径（<code>?preview=1&amp;version=...</code>）渲染纯净的单版本只读视图，完全剥离编辑栏、审校面板与其他内部受众版本入口，真实还原发给外部客户时的安全视角。
    </td>
  </tr>
</table>

---

<a id="guardrails"></a>

## 三大业务硬防线

一线 B2B 销售在多方协同项目中，最容易出事故的不是“写不出来”，而是**发错内容、乱给承诺、漏掉后续**。FlowView 围绕三条硬防线构建产品规则：

<table>
  <tr>
    <td width="33%" valign="top">
      <strong>对外防泄密</strong><br /><br />
      <sub>业主稿误露原厂身份、打包报价、内部底价或带敏感标签的文件名</sub><br /><br />
      支持白标脱敏、价格隔离、导出前去敏默认文件名编辑，以及物理隔离的客户单版本只读链接。
    </td>
    <td width="33%" valign="top">
      <strong>对外防乱承诺</strong><br /><br />
      <sub>研发未实测的参数、未核价的选配项被顺嘴写死</sub><br /><br />
      未知单价显式留空挂起，结合三层语义发前审校拦截，按受众边界给出改写前后对比并支持一键修复。
    </td>
    <td width="33%" valign="top">
      <strong>对内防漏事</strong><br /><br />
      <sub>临时微信反馈散落各处、跨项目共性问题没人跟、延伸商机流失</sub><br /><br />
      聚合全局待办缺口与跨项目待办联动核销，提供原商机核价 Diff，支持将隐藏延伸商机一键拆立为独立项目。
    </td>
  </tr>
</table>

---

<a id="features"></a>

## 核心功能矩阵

<table>
  <tr>
    <td width="50%" valign="top">
      <strong>1. 双模式超级输入框与 <code>@ /</code> 指令</strong><br /><br />
      默认进入<strong>全局项目助手</strong>，输入 <code>@</code> 关联指定项目或直选改稿目标版本，输入 <code>/</code> 唤起 <code>/时间线</code>、<code>/备忘录</code>、<code>/待办与风险</code>、<code>/跨项目对比</code>、<code>/自由提问</code> 等快捷指令；切换<strong>整理新项目</strong>后可粘贴文本或拖入 <code>.xlsx/.xls/.csv/.txt/.md/.json</code>，自动归纳表单与多版本初稿。
    </td>
    <td width="50%" valign="top">
      <strong>2. 发件流转管线与多视角权限隔离</strong><br /><br />
      顶部发件流转管线可视化呈现发起方到各收件方的隔离关系与风险分级（红：高危越界 / 琥珀：版式提醒 / 绿：通过），支持点击节点直切对应版本，也可随时新增受众版本（如监理方、财务部），角色级防线自动生效。
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>3. 三层语义发前纠错与安全撤销</strong><br /><br />
      右侧<strong>发前纠错</strong>将问题逐条定位到画布高亮区域，提供清晰的改写前后对比与受众边界说明；支持单条采纳、一键全修、段落级撤回，以及工作台级 <strong>10 步撤销栈</strong>，改错随时可退回。
    </td>
    <td width="50%" valign="top">
      <strong>4. 补充新进展：全版本勾选、手动纳入与即时建版</strong><br /><br />
      输入追加信息并解析后，<strong>每个版本卡片</strong>均配备复选框，顶部提供全选 / 仅选 AI 建议 / 全不选；手动勾选原本「保持隔离不变」的版本可展开微调说明，客户对外版命中敏感词立即触发琥珀色预警；支持弹窗内<strong>「+ 手动新增版本」</strong>与同步变更原子写入。
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>5. 视频原片打点与影像关键帧附录</strong><br /><br />
      支持极简打点（2 列）与完整索引表（7 列）切换，拖入任意本地 <code>.mp4/.webm</code> 零上传精准跳秒播放；每行末尾提供<strong>「截帧 / 重截」</strong>，底部支持<strong>「一键截取全部打点」</strong>并汇聚至<strong>影像关键帧附录</strong>画廊（跳秒、改图注、单张 <code>.jpg</code> 下载），可直接下载防跨页裁图的<strong>附录 PDF</strong> 与真实内嵌图的<strong>附录 Word</strong>。
    </td>
    <td width="50%" valign="top">
      <strong>6. A4 横向防截断与去敏专业交付</strong><br /><br />
      画布检测到 7 列宽表时自动预警纵向裁切风险，一键切换 <strong>A4 横向</strong>完整容纳；导出 PDF / Word 前弹出文件名核对框，自动剥离「业主白标版 / 内部推进 / 渠道专供」等内部管理标签；导出完成原地生成配套微信开场话术并自动记入左侧外发留痕。
    </td>
  </tr>
</table>

---

<a id="demo"></a>

## 3 分钟体验指南与内置演示标杆

打开首页免登录即可直接体验 3 个预置跨场景示例项目，也可随时导入任意行业的 B2B 聊天记录或 Excel 表格创建新项目：

| 项目编号 | 示例项目 | 场景定位 | 推荐体验重点 |
| :--- | :--- | :--- | :--- |
| **`CT-26110`** | **北洄河跨河桥梁水下巡查**（主标杆） | 业主白标 + 渠道报价 + 内部推进 | 跟随 **「北洄河导览 · 4 幕」** 完整走通发前纠错、宽表横向、视频打点截帧与附录导出 |
| `CT-26107` | 湾屿理工近岸水下观测移动实验平台 | 高校课题组汇报 + 分项报价 + 内部协同 | 未知选配项留空挂起、技术参数核实前不写死承诺 |
| `CT-26114` | 砚湖大坝水下检查及进水口杂物清理 | 极简现场协同单 + 渠道结算 + 内部研发商务 | 多版本隔离、发件管线风险定位与快速微信话术导出 |

**推荐体验路线（5 步）**：

1. **首页 `@ /` 检索**：在默认全局项目助手中输入 `/` 体验 `/时间线` 与 `/待办与风险`，或输入 `@` 定向提问；也可切换「整理新项目」粘贴任意行业记录试跑。
2. **进入 `CT-26110` 走完 4 幕导览**：点击工作台画布工具栏右侧的 **「北洄河导览 · 4 幕」**（支持 `Esc` 关闭），体验顶部发件流转管线切换、右侧发前纠错定位与一键修复。
3. **测试补充新进展联动**：打开 **「资料与待办 → 补充新进展」** 解析一条新消息，勾选或取消任意版本卡片、手动纳入原隔离版本或点击 **「+ 手动新增版本」** 原子写入。
4. **体验视频打点与附录下载**：在视频模块点击行尾 **「截帧」** 或底部 **「一键截取全部打点」**（可拖入任意本地 `.mp4/.webm` 原片实截，无原片时自动渲染仿真帧），随后在附录区一键下载 **附录 PDF** / **附录 Word**。
5. **切换 A4 横向、去敏导出与隔离预览**：切换到 **A4 横向** 后点击导出并确认去敏文件名，最后通过 **「预览 → 新窗口打开隔离页」** 查看纯净收件方只读视角。

---

<a id="transparency"></a>

## 透明边界：实际实现 / 预置数据 / 兜底模拟

| 类别 | 具体模块 | 说明 |
| :--- | :--- | :--- |
| **实际实现（实时运行）** | DeepSeek AI 多意图接口 | `/api/ai/{parse,audit,assistant,polish,status}` 由服务端托管 `DEEPSEEK_API_KEY` 实时调用（默认 `deepseek-flash`），含输入裁剪与频控保护 |
| **实际实现（实时运行）** | 附件解析与多格式导出 | 浏览器端真实解析 `.xlsx/.xls/.csv/.txt/.md/.json`；真实生成高清中文 PDF、Word（`.docx`）、微信排版纯文本及内嵌图片的视频附录 PDF/Word |
| **实际实现（实时运行）** | 本地视频播控与实截帧 | 上传本地 `.mp4/.webm` 后通过 `<video>` + `<canvas>` 实现真实跳秒、点位联动与逐帧 JPEG 截取（仅保存在浏览器内存） |
| **实际实现（实时运行）** | 状态持久化与撤销栈 | Zustand `persist` 持久化项目、版本、待办、便签与外发快照；页面级 10 步撤销栈与跨项目待办联动核销实时生效 |
| **实际实现（实时运行）** | 物理隔离只读预览 | `/workspace/[id]?preview=1&version=...` 独立渲染纯净单版本只读视图，不含编辑栏与其他内部版本信息 |
| **预先生成（示例数据）** | 预置 3 个项目与初始历史 | `src/data/seed-projects.ts` 中的 `CT-26110`（北洄河桥梁）、`CT-26107`（湾屿理工）、`CT-26114`（砚湖大坝）种子数据及初始导出历史记录 |
| **模拟 / 兜底部分** | 无 Key / 限流本地兜底 | 当未配置 `DEEPSEEK_API_KEY`、接口超时或触发频控时，自动切换至 `src/lib/ai/local-*-fallback.ts` 确定性规则引擎保障基本可用 |
| **模拟 / 兜底部分** | 未挂载原片时的演示画面 | 用户尚未上传本地 `.mp4` 时，标杆项目展示内置水下 SVG 仿真帧（通用项目展示时间码信息示意卡），截帧时自动光栅化入附录供无素材体验 |
| **模拟 / 兜底部分** | 录音转写示例正文 | 原始赛题仅给出录音文件名示例，示例数据中的录音转写全文为基于上下文还原的演示素材（UI 已显式标注） |

---

<a id="quickstart"></a>

## 本地启动与构建

```bash
# 1. 安装依赖
npm install

# 2. 复制环境变量模板（可选：留空也可通过本地兜底引擎直接体验）
cp .env.local.example .env.local
# 在 .env.local 中填入 DEEPSEEK_API_KEY=...（切勿提交 .env.local 至 Git）

# 3. 启动开发环境
npm run dev
# 访问 http://localhost:3000

# 4. 类型检查、Lint 与生产构建
npx tsc --noEmit && npm run lint && npm run build
npm run start
```

> 环境变量模板详见 [.env.local.example](.env.local.example)，默认模型为 `deepseek-flash`。

---

<a id="adr"></a>

## 工程目录与架构决策

<details>
<summary>📂 <strong>展开查看：项目目录结构与文件分类</strong></summary>

```text
FlowView/
├── Documents/
│   ├── specs/                          # 基线赛题、任务大纲、前端设计与 AI 工程规范文档
│   │   ├── 00_原始赛题与三场景物料基线.md
│   │   ├── 01_FlowView_整体任务大纲.md
│   │   ├── 02_FlowView_前端设计文档.md
│   │   ├── 03_FlowView_AI提示词与工程避坑规范.md
│   │   └── 产品方向与三场景思路规划.md
│   └── ADR/                            # 架构决策与工程避坑记录（ADR-001 ~ ADR-005）
├── public/
│   └── images/
│       └── hero-banner-bg.jpg          # 首页横幅背景图
├── src/
│   ├── app/
│   │   ├── api/ai/                     # 服务端 AI 路由（parse / audit / assistant / polish / status）
│   │   ├── workspace/[id]/page.tsx     # 项目多视角工作台与物理隔离只读预览入口
│   │   ├── globals.css                 # 全局设计变量与样式（避开 oklch 以兼容 PDF 导出）
│   │   ├── icon.svg                    # 应用图标
│   │   ├── layout.tsx                  # 根布局与字体加载
│   │   └── page.tsx                    # 首页（侧栏时间线 + 双模式输入框 + 项目卡片 + 便签）
│   ├── components/
│   │   ├── assistant/                  # 右侧助手、审校、问答、规则设置、补充资料与溯源抽屉
│   │   ├── brand/                      # FlowView 品牌 Logo
│   │   ├── home/                       # 首页横幅、指令菜单、项目卡片、新建弹窗、历史侧栏、故事导览、便签
│   │   ├── ui/                         # shadcn/ui 基础原子组件与滑动玻璃 Tab、AI 分阶段进度条
│   │   └── workspace/                  # 可编辑画布、发件流转管线、视频打点与附录、表格/报价/商机块、导出弹窗
│   ├── data/
│   │   └── seed-projects.ts            # 三场景完整种子数据与初始导出历史
│   ├── lib/
│   │   ├── ai/                         # DeepSeek 客户端、意图提示词路由、频控与本地规则兜底引擎
│   │   ├── domain/                     # 流转管线、紧急度排序、意图匹配、问题修复、角色元信息、视频默认配置
│   │   ├── export/                     # PDF / DOCX / 视频附录 / 微信文本导出、外发去敏命名、Excel 解析
│   │   ├── use-hydrated.ts             # Zustand SSR 水合安全钩子
│   │   └── utils.ts                    # Tailwind 类名合并工具
│   ├── store/
│   │   └── useFlowViewStore.ts         # Zustand 持久化状态管理（含跨项目待办核销与快照恢复）
│   └── types/
│       └── flowview.ts                 # 核心泛化数据模型定义
├── .env.local.example                  # 环境变量示例模板
├── components.json                     # shadcn/ui 配置
├── eslint.config.mjs                   # ESLint 配置
├── next.config.ts                      # Next.js 配置
├── package.json                        # 依赖与脚本
└── tsconfig.json                       # TypeScript 配置
```

</details>

<details>
<summary>🧭 <strong>展开查看：架构决策记录（ADR-001 ~ ADR-005）与工程避坑规范</strong></summary>

开发过程中的关键问题排查与技术取舍沉淀在 `Documents/ADR/`：

- [ADR-001](Documents/ADR/ADR-001-nextjs-scaffold-naming.md)：Next.js 脚手架初始化与目录命名约定
- [ADR-002](Documents/ADR/ADR-002-deepseek-flash-reasoning-and-ratelimit.md)：DeepSeek Flash 推理参数适配、服务端托管 Key 与防刷限流策略
- [ADR-003](Documents/ADR/ADR-003-hero-banner-image-503-fallback.md)：首页横幅底图加载异常与静态资源回退方案
- [ADR-004](Documents/ADR/ADR-004-radix-scrollarea-display-table-clipping.md)：Radix `ScrollArea` 内部 `display: table` 导致的侧栏内容裁切修复
- [ADR-005](Documents/ADR/ADR-005-sheet-scrollarea-and-portal-scroll.md)：`Sheet` 抽屉滚动与 Portal 层叠滚动隔离修复

**四大核心工程避坑约束**：

- **PDF 中文导出防崩溃**：`modern-screenshot` + `jsPDF` 在独立离屏纯 HEX 容器内渲染中文 HTML（规避 Tailwind v4 `oklch()` 解析崩溃），页脚采用纯 ASCII 避开 `jsPDF` 内置字体中文乱码；视频附录按页分块渲染杜绝图片跨页截断。
- **中文 IME 输入光标安全**：表格与正文输入框保持受控轻量化并配合 `isComposing` 判断，避免中文拼音输入过程断字或跳光标。
- **`localStorage` 配额保护**：本地视频 Blob URL 与视频附录 JPEG Data URL 严格保存在页面内存状态中，绝不写入 Zustand `persist`，杜绝 5MB 配额溢出。
- **Word 宽表自适应**：`docx` 导出针对 ≥6 列宽表自动切换横向页面，浏览器端使用 `atob` + `Uint8Array` + `ImageRun` 真实嵌入附录截图。

</details>
