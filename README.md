<div align="center">

<img src="./src/app/icon.svg" alt="FlowView Logo" width="76" height="76" />

<h1>FlowView</h1>

<p><strong>面向 B2B 销售与交付团队的 AI 多视角项目工作台</strong></p>
<p>一处录入零散记录 · 按收件人权限自动分稿 · 发前防越界纠错 · 防截断专业交付</p>

<p>
  <a href="https://37s9mvacjyhzofm2aui.traesite.cn"><img src="https://img.shields.io/badge/Live_Demo-No_Login-0D9488?style=for-the-badge&logo=rocket&logoColor=white" alt="Live Demo" /></a>
  <a href="#preview"><img src="https://img.shields.io/badge/Screenshots-UI_Preview-2563EB?style=for-the-badge&logo=images&logoColor=white" alt="UI Preview" /></a>
  <a href="#thinking"><img src="https://img.shields.io/badge/Product_Thinking-Trade--offs-4F46E5?style=for-the-badge&logo=target&logoColor=white" alt="Product Thinking" /></a>
  <a href="#quickstart"><img src="https://img.shields.io/badge/Quick_Start-Local_Setup-059669?style=for-the-badge&logo=gnubash&logoColor=white" alt="Quick Start" /></a>
  <a href="./Documents/AI使用与开发过程说明.md"><img src="https://img.shields.io/badge/AI_Dev_Notes-Process_&_Case-7C3AED?style=for-the-badge&logo=gitbook&logoColor=white" alt="AI Dev Notes" /></a>
  <a href="#adr"><img src="https://img.shields.io/badge/ADR_&_Log-70+_Commits-0F172A?style=for-the-badge&logo=bookstack&logoColor=white" alt="ADR and Git Log" /></a>
</p>

<p>
  <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 15" /></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white" alt="React 19" /></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5" /></a>
  <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" /></a>
  <a href="https://zustand-demo.pmnd.rs/"><img src="https://img.shields.io/badge/Zustand-5-4338CA?style=flat-square" alt="Zustand 5" /></a>
  <a href="#transparency"><img src="https://img.shields.io/badge/AI-DeepSeek_Flash-4D6BFE?style=flat-square&logo=openai&logoColor=white" alt="DeepSeek Flash" /></a>
  <a href="#features"><img src="https://img.shields.io/badge/Export-PDF_%7C_DOCX_%7C_WeChat-0D9488?style=flat-square" alt="Export PDF DOCX WeChat" /></a>
  <a href="https://37s9mvacjyhzofm2aui.traesite.cn"><img src="https://img.shields.io/badge/Access-No_Login_Required-16A34A?style=flat-square" alt="No Login Required" /></a>
</p>

<p>
  <a href="https://37s9mvacjyhzofm2aui.traesite.cn"><strong>在线体验（免登录）</strong></a> ·
  <a href="#preview">实机预览</a> ·
  <a href="#thinking">设计取舍</a> ·
  <a href="#guardrails">三大防线</a> ·
  <a href="#features">核心功能</a> ·
  <a href="#demo">场景 B 对照与体验</a> ·
  <a href="#transparency">透明边界</a> ·
  <a href="#quickstart">本地启动</a> ·
  <a href="./Documents/AI使用与开发过程说明.md">AI 开发过程说明</a> ·
  <a href="#adr">目录与 ADR</a>
</p>

</div>

> [!TIP]
> **在线体验地址（免登录直开）**：[https://37s9mvacjyhzofm2aui.traesite.cn](https://37s9mvacjyhzofm2aui.traesite.cn) ｜ **必交研发复盘**：[《AI 使用与开发过程说明》](./Documents/AI使用与开发过程说明.md)  
> 面向「沧汀水下科技」销售林可打造（严格选定 **场景 B：北洄河桥梁巡查 `CT-26110`** 为主攻落地原型）：区别于偏管理监控的“录音转纪要填 CRM”及水土不服的海外二元直销工具，专注解决中国 B2B 渠道销售在 **“原厂—代理商—终端业主—内部团队”多方输出时，易泄密、易乱承诺、易漏事、易打印裁切** 的交付难题。

---

<a id="preview"></a>

## 产品形态与实机界面预览

### 1. 首页 · 全局项目指挥台

<p align="center">
  <img src="./Documents/assets/home.jpg" alt="FlowView 首页全局项目指挥台" width="100%" />
</p>
<p align="center">
  <sub>左侧聚焦跟进紧急度时间线、外发留痕与场景导览；中央提供双模式超级输入框（<strong>全局项目助手 <code>@ /</code></strong> ↔ <strong>整理新项目解析</strong>），下方跨项目提醒条可直接联动关联待办并一键跳转对应项目卡片。</sub>
</p>

### 2. 工作台 · 三栏协同编辑室（`CT-26110` 望桐桥巡查）

<p align="center">
  <img src="./Documents/assets/workspace.png" alt="FlowView 工作台三栏协同编辑室" width="100%" />
</p>
<p align="center">
  <sub>顶部可视化<strong>发件流转路径管线</strong>清晰标注经代理转呈关系与风险分级；中央 A4 画布实时标红敏感词并给出 <strong>7 列宽表纵向裁切红虚线预警</strong>；右侧 <strong>FlowView 助手</strong>逐条给出改写前后对比与原始微信依据溯源。</sub>
</p>

### 3. 核心闭环与三端形态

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
      侧栏紧急度时间线 + 外发留痕 + 随手记便签 + 双模式超级输入框（<code>@ /</code> 全局检索与提问 ↔ 新建项目解析）。
    </td>
    <td width="33%" valign="top">
      <strong>工作台 · 三栏协同编辑室</strong><br /><br />
      顶部发件流转路径管线 + 中央 A4 纵/横可视化交付画布 + 右侧悬浮玻璃 Tab AI 助手（发前纠错 / AI 对话 / 资料与待办）。
    </td>
    <td width="33%" valign="top">
      <strong>收件侧 · 物理隔离只读页</strong><br /><br />
      通过独立参数路径（<code>?preview=1&amp;version=...</code>）渲染纯净单版本只读视图，不含编辑栏与其他内部版本入口。
    </td>
  </tr>
</table>

---

<a id="thinking"></a>

## 问题定义与产品设计取舍

> **为什么这样定义问题？**  
> 在「沧汀水下科技」的拜访材料中，销售林可面对的真正瓶颈并不是“写不出一句话”，而是要在周五/周一截止前，把**零散微信、便签、残缺 Excel 和现场录像**同时拆成发给**业主、渠道代理、内部研发/商务**的多个版本——过程中极易发生**白标稿漏出原厂名与打包价、未核实参数写死承诺、跨项目反馈遗漏、宽表 PDF 右列裁切、照片与视频脱节**等真实业务事故。

| 设计维度 | 我们的取舍（做了什么 vs 刻意不做） | 背后原因 |
| :--- | :--- | :--- |
| **产品边界** | 聚焦 **「单源多视角交付工作台」**，不重做传统 CRM | 销售已有原项目卡/CRM，最缺的是把碎片记录安全拆成可发交付件并防错的「最后一公里」 |
| **场景取舍与泛化底座** | **主攻场景 B（北洄河桥梁巡查）**，保留 A/C 工作台背景且底座零硬编码 | 既完整还原林可并发跟进多项目与 12/22 跨时间微信线索，又支持真实粘贴新记录、上传 `.xlsx/.csv` 或 `.mp4` 建项验证（非静态假原型） |
| **AI 介入方式** | 坚持 **「人在回路」的克制 AI**，拒绝静默覆写正文 | 补充进展需逐版本勾选（未受影响版本默认隔离、手动纳入可微调并触发敏感词预警）；未核价项显式留空挂起；保留 10 步撤销栈 |
| **多媒体与性能** | 采用 **本地零上传视频打点截帧**，内存态严格隔离 | 通过 `<video>` + `<canvas>` 本地跳秒与截取 JPEG，绝不写入 `localStorage`，兼顾隐私安全与 5MB 存储配额稳定 |

---

<a id="guardrails"></a>

## 三大业务硬防线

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
      右侧<strong>发前纠错</strong>将问题逐条定位到画布高亮区域，提供清晰的改写前后对比与原文溯源引用；支持单条采纳、一键全修、段落级撤回，以及工作台级 <strong>10 步撤销栈</strong>，改错随时可退回。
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

## 以林可身份体验场景 B（`CT-26110`）与 3 分钟路线

### 原始线索 → 产品能力逐条映射

| 赛题中的真实线索（北洄河桥梁巡查 · `CT-26110`） | FlowView 对应解法 | 可直接验证的交互 |
| :--- | :--- | :--- |
| 周一 17:00 前给贺工一页样例 | 首页紧急度时间线置顶 + 4 幕导览 | 首页左侧栏直达 `CT-26110`，点击画布工具栏 **「北洄河导览 · 4 幕」** |
| 贺旭 13:49：「公司名先别放，我拿去给袁工看下」 | 白标防泄密语义审校 + 原文溯源 | 右侧「发前纠错」标红页眉/导语原厂名并引用微信依据，一键采纳改写 |
| 袁工：7 号/8 号墩分不清；随记：点照片跳视频那几秒 | 时间码联动 + 关键帧附录下载 | 点击表格时间码跳秒；点行尾 **「截帧」** 或底部批量截帧并下载附录 PDF/Word |
| 贺旭 12/22：「7 号墩那张表打出来最右边一列没了」 | 跨项目待办联动 + A4 横向预警 | 首页跨项目横幅一键跳转，画布红虚线预警后点击 **「切换 A4 横向」** |
| 贺旭 13:52：「机器价单独发我，抬头开沅砺，别放袁工那份里」 | 三方物理隔离 + 去敏导出命名 | 顶部切换「渠道报价版 · 贺旭」查看抬头锁定；外部只读页验证彻底隔离 |
| 随记：「6.8 万算的两座，只跑望桐怎么算？问闫姐」 | 对内待办缺口 + 补充进展联动 | 在「内部推进版 · 闫姐」与「资料与待办 → 补充新进展」模拟核价回填 |

### 全部预置示例项目（免登录直开）

| 项目编号 | 示例项目 | 场景定位 | 推荐体验重点 |
| :--- | :--- | :--- | :--- |
| **`CT-26110`** | **北洄河跨河桥梁水下巡查**（主标杆） | 业主白标 + 渠道报价 + 内部推进 | 跟随 **「北洄河导览 · 4 幕」** 走通发前纠错、宽表横向、视频打点截帧与附录导出 |
| `CT-26107` | 湾屿理工近岸水下观测移动实验平台 | 高校课题组汇报 + 分项报价 + 内部协同 | 未知选配项留空挂起、技术参数核实前不写死承诺 |
| `CT-26114` | 砚湖大坝水下检查及进水口杂物清理 | 极简现场协同单 + 渠道结算 + 内部研发商务 | 跨项目引用望桐桥 7 号墩表、多版本隔离与快速微信话术导出 |

**推荐 5 步快速体验**：
1. 在首页默认全局项目助手中输入 `/` 体验 `/时间线` 与 `/待办与风险`，或切换「整理新项目」粘贴任意行业记录试跑。
2. 进入 **`CT-26110`**，点击画布工具栏右侧 **「北洄河导览 · 4 幕」**（支持 `Esc` 关闭），体验流转管线切换、发前纠错定位与一键修复。
3. 打开 **「资料与待办 → 补充新进展」** 解析一条新消息，测试全版本复选框勾选、手动纳入原隔离版本或 **「+ 手动新增版本」**。
4. 在视频模块点击 **「截帧」** 或 **「一键截取全部打点」**（可拖入本地 `.mp4/.webm` 原片实截），随后下载 **附录 PDF / 附录 Word**。
5. 切换 **A4 横向**，导出并确认去敏文件名，最后通过 **「预览 → 新窗口打开隔离页」** 验证纯净收件方视角。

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

## 工程目录、迭代脉络与架构决策

<details>
<summary>📂 <strong>展开查看：项目目录结构与文件分类</strong></summary>

```text
FlowView/
├── Documents/
│   ├── AI使用与开发过程说明.md         # 赛题必交：产品思路、人机分工、动态路由案例与透明边界
│   ├── assets/                         # README 实机界面截图
│   │   ├── home.jpg
│   │   └── workspace.png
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
<summary>🧭 <strong>展开查看：Git 迭代脉络（70+ 次渐进式提交）、人工纠偏 AI 案例与 ADR</strong></summary>

### Git 迭代脉络（摘要）
- **Phase 0 脚手架与基线**：规格文档入库 → Next.js 15 / Tailwind v4 / shadcn/ui 初始化 → 三场景种子数据与 Zustand Store。
- **Phase 1–2 核心工作台**：Banner 风格首页 → 70/30 三栏编辑室、多视角版本隔离、视频时间码联动与 A4 宽表截断预警。
- **Phase 3–4 AI 路由与产品化**：接入服务端 DeepSeek Flash API → 首页 `@ /` 双模式指令与动态提示词路由 → 跨项目待办联动核销与去敏命名导出。
- **深度打磨与 E2E 闭环**：发件流转路径可视化节点管线 → 端到端巡检修复（意图识别、顶栏裁切、表格溢出、本地兜底泄密）→ 补充资料全版本勾选与手动建版 → 视频打点逐帧截帧并导出内嵌图片附录 PDF/Word → 仓库结构整理与文档收官。

### 人工判断并改进 AI 方案的代表案例（完整复盘见[《AI 使用与开发过程说明》](./Documents/AI使用与开发过程说明.md)）
1. **诊断单一提示词失焦，主导设计「提示词动态路由架构」**：端到端验收发现询问“周一有什么事要做”漏检硬死线，穿透诊断出“大一统 System Prompt 契约冲突 + `deepseek-flash` 全量上下文注意力稀释”，主导抽离 `src/lib/ai/ai-prompt-router.ts` 实现系统功能点显式控制、语义时间词分流与上下文按需裁剪。
2. **砍掉出戏的红色工程斜角印章**：初版方案曾建议在样例纸张右上角加盖鲜红斜角章，实机评审判定脱离严肃工程业主语境、显假出戏，果断移除并收敛为克制的页眉来源标识与导出前去敏文件名核对。
3. **E2E 巡检拦截「本地兜底泄密」与补齐「补充进展全版本手动控制」**：封堵离线兜底解析向对外视角带入敏感摘要的漏洞，并将补充新进展重构为全版本复选框 + 手动纳入敏感词琥珀预警 + 弹窗内原子新建受众版本。

### 架构决策记录（ADR-001 ~ ADR-005）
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
