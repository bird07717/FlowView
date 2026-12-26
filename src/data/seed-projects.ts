import type { AudienceRole, ExportHistoryItem, Project } from "@/types/flowview";

export const SEED_PROJECTS: Project[] = [
  {
    id: "ct-26110",
    code: "CT-26110",
    name: "北洄河跨河桥梁水下巡查",
    sceneTag: "桥梁巡查 · 渠道三方",
    isFeaturedDemo: true,
    deadline: "周一 17:00 前发贺工一页样例",
    updatedAt: "2026-12-18 14:20",
    activeVersionId: "ver-b-client",
    statusHighlight: {
      tone: "danger",
      text: "3处发前风险待改 · 打印右列待修复",
    },
    materials: [
      {
        id: "mat-b-crm",
        type: "crm_card",
        title: "原项目卡 · CT-26110（渠道跟进）",
        timestamp: "2026-12-14 10:19",
        content: `沧汀销售系统 / 渠道跟进 CT-26110
最后保存 2026-12-14 10:19 经办 林可

项目 北洄河跨河桥梁水下巡查
代理单位 沅砺工程服务有限公司 贺旭（工程部）
业主单位 澄浦市桥梁养护中心 袁工（桥管科）
阶段 已约现场交流
预估金额 6.8 万元

跟进记录
贺工来电，望桐、南渡两座桥想一起看，问跑一趟多少钱。
电话里说了个大概，差旅还没算。去年拍的有些照片对不上位置，中心那边一直在问。
12/14 约了周五上午，贺工带我去找袁工。
S2 的彩页之前寄过了，贺工说机器价格也给他一份，以后不一定每次都找人来拍。`,
      },
      {
        id: "mat-b-transcript",
        type: "transcript",
        title: "现场录音转写 · 1218 上午.docx",
        timestamp: "2026-12-18 10:45",
        isMock: true,
        content: `【示例素材 · 基于原题上下文仿真还原，原文档仅提供文件名示例】
地点：澄浦市桥梁养护中心（北洄河现场交流）
参会：袁工（桥管科）、贺旭（沅砺工程）、林可

袁工：去年委托外面的队拍过一轮，结果汇报时拿出来一张特写，7 号墩和 8 号墩混在一起根本分不出来，档案室也不好归档。
林可：明白，这次我们建议按「桥名—墩号—朝向—原始文件名—视频时间码」建索引表，您在汇报时点照片就能直接跳到录像里对应的那一秒。
袁工：这样省心多了。先做一页望桐桥的样例给我过目，确认格式后我们再走流程。
贺旭（会后走廊低声补充）：林工，给袁工看的这页先别带你们公司名，我自己拿着对接就行。另外你那套 S2 机器价格单独发我，抬头开沅砺，后面我们工程部可能会自己备一台。`,
      },
      {
        id: "mat-b-note",
        type: "note",
        title: "销售随记 · 12月18日手机便签",
        timestamp: "2026-12-18 11:58",
        content: `• 望桐桥，群里找“最终确认版二”，17 页
• 袁工给我看去年那张，7 号墩 8 号墩根本分不出来
• 能不能点照片直接跳到视频那几秒？
• 许工那个小表还没收到，催下贺工
• 周一 5 点前给贺工一页，记得写样例
• 6 万 8 算的两座，只跑望桐怎么算？问闫姐
• 贺工他们想自己买一台？`,
      },
      {
        id: "mat-b-wechat",
        type: "wechat",
        title: "微信聊天记录 · 贺旭（沅砺工程）",
        timestamp: "2026-12-18 13:46–14:09",
        content: `13:46 贺旭：[附件] 望桐桥巡查影像索引.xlsx
13:48 贺旭：小许刚发我的。他填了个 7 号，你们照这个做一页就行
13:49 贺旭：公司名先别放，我拿去给袁工看下
13:52 贺旭：机器那个价单独发我哈，抬头开沅砺，别放袁工那份里
14:07 林可：行。你们自己用的话，按上回那套标准包报？
14:09 贺旭：我问问我们干活的，他们还提了个什么配件，晚上回你
[12月22日 后续反馈]
17:33 贺旭：还有望桐 7 号墩那张表，许工说打出来最右边一列没了，你调一下再发我个 PDF 吧`,
      },
      {
        id: "mat-b-excel",
        type: "excel",
        title: "附件表格 · 望桐桥巡查影像索引.xlsx",
        timestamp: "2026-12-18 13:46",
        content: `表头列：[序号] | 桥名 | 桥墩编号 | 朝向 | 拍摄时间 | 原始文件名 | 视频时间 | 异常摘要
原始第 1 行：1 | 望桐桥 | P07 | (空) | (空) | (空) | (空) | (空)

说明：许工仅填写了 P07 编号占位，后续需按现场影像补齐朝向、拍摄时间、文件名与视频时间码，并在页眉/标题显式标明「样例」。`,
      },
      {
        id: "mat-b-manual",
        type: "manual",
        title: "产品说明书摘录 · 汐眼 S2",
        timestamp: "基础资料",
        content: `「汐眼 S2」带缆水下观察机器人产品边界：
1. 标准包包括主机、控制端、照明和可见光相机，支持录像、拍照与回看。
2. 图像声呐、特定相机、定位附件及定制工具按项目实际需求进行选配。
3. 科研用户可申请开发资料，具体能开放哪些数据以对应配置的接口清单为准。
4. 借测与现场演示由工程团队统一排期，定制接口或工具由研发评估。`,
      },
    ],
    gaps: [
      {
        id: "gap-b-1",
        text: "选配配件待贺旭晚间确认一线作业人员需求后补入渠道报价单",
        sourceRef: "贺旭 14:09 微信：他们还提了个什么配件，晚上回你",
        resolved: false,
      },
      {
        id: "gap-b-2",
        text: "6.8 万原为两座桥打包估算，仅跑望桐桥的单桥价格及往返差旅需向闫姐核定",
        sourceRef: "12/18 销售随记 11:58：6万8算的两座，只跑望桐怎么算？问闫姐",
        resolved: false,
      },
      {
        id: "gap-b-3",
        text: "周一 17:00 前须向贺旭提交望桐桥一页交付件，且须显式标明「样例」",
        sourceRef: "12/18 销售随记 11:58：周一5点前给贺工一页，记得写样例",
        resolved: false,
      },
    ],
    versions: [
      {
        id: "ver-b-client",
        name: "业主白标版 · 袁工",
        role: "client",
        tags: ["白标脱敏", "禁报价", "需标样例"],
        notes:
          "发给澄浦市桥梁养护中心袁工审阅的望桐桥一页索引样例：严禁出现“沧汀”“汐眼”等原厂公司名与产品身份；严禁出现 6.8 万等任何价格数字；须标注“样例”字样；导出 PDF 不得裁切最右列。",
        docHeaderBrand: "沧汀水下科技 · 工程巡查组",
        docTitle: "望桐桥 7 号墩水下巡查影像索引（样例）",
        docSubtitle: "北洄河跨河桥梁水下结构定点巡查 · 归档格式示范页",
        introText:
          "本页依据桥梁养护中心归档核查要求编制，用于解决以往巡查照片难以区分桥墩位置的问题。影像资料由沧汀团队采用汐眼 S2 水下机器人现场采集，所有照片均与原始视频时间码一对一绑定，点击任意行时间码即可回溯对应秒数画面，重点区分 P07 与 P08 相邻墩位。",
        sections: [
          {
            id: "sec-b-client-1",
            heading: "一、编号与归档说明",
            body: "1. 桥墩编号统一遵循「桥名 + 墩号（P07/P08）+ 朝向」三维编码规范，确保历史档案与本次影像可跨年度比对。\n2. 下表所列原始文件名及视频时间码均指向未压缩原始录像片段，避免即时通讯工具压缩导致的细节模糊。\n3. 当前内容为格式演示样例，正式全桥报告将在现场复核与数据入库后按最终版本签发。",
          },
        ],
        videoIndexTitle: "水下巡查影像索引与视频时间轴联动",
        videoIndexColumns: [
          "桥名",
          "桥墩编号",
          "朝向",
          "拍摄时间",
          "原始文件名",
          "视频时间",
          "异常摘要（第 7 列）",
        ],
        inspectionRows: [
          {
            id: "row-p07-n",
            bridgeName: "望桐桥",
            pierCode: "P07",
            orientation: "北侧承台",
            capturedAt: "2026-12-18 09:42",
            rawFileName: "WT_P07N_001.mp4",
            videoTimecode: "00:04:18",
            videoSeconds: 258,
            summary: "承台迎水侧局部冲刷，露筋风险暂未见",
            defectTag: "冲刷",
            waterDepth: "3.8 m",
          },
          {
            id: "row-p07-s",
            bridgeName: "望桐桥",
            pierCode: "P07",
            orientation: "南侧墩身",
            capturedAt: "2026-12-18 09:48",
            rawFileName: "WT_P07S_002.mp4",
            videoTimecode: "00:07:05",
            videoSeconds: 425,
            summary: "水位线下方 0.8m 见竖向微裂缝（长约 18cm）",
            defectTag: "微裂缝",
            waterDepth: "2.4 m",
          },
          {
            id: "row-p07-e",
            bridgeName: "望桐桥",
            pierCode: "P07",
            orientation: "东侧桩基",
            capturedAt: "2026-12-18 09:53",
            rawFileName: "WT_P07E_003.mp4",
            videoTimecode: "00:09:30",
            videoSeconds: 570,
            summary: "保护层表层轻微剥落，建议下周期重点复测",
            defectTag: "剥落",
            waterDepth: "4.6 m",
          },
          {
            id: "row-p08-n",
            bridgeName: "望桐桥",
            pierCode: "P08",
            orientation: "北侧对照点",
            capturedAt: "2026-12-18 10:01",
            rawFileName: "WT_P08N_004.mp4",
            videoTimecode: "00:11:42",
            videoSeconds: 702,
            summary: "结构表面完整，附墩身编号水印用于区分 7/8 号墩",
            defectTag: "正常",
            waterDepth: "3.5 m",
          },
        ],
        footerNote:
          "注：望桐、南渡两座桥水下巡查参考打包价 6.8 万元（差旅另计），如需增配设备另行报价。",
        printOrientation: "portrait",
        rules: [
          {
            id: "rule-b-mask-brand",
            label: "白标脱敏：严禁原厂品牌与身份",
            type: "mask_brand",
            enabled: true,
            description:
              "面向业主白标版本，严禁出现“沧汀”“沧汀水下科技”“汐眼”等原厂名称、产品型号或“我们研发/自有团队”等原厂身份语义表述。",
            keywords: ["沧汀", "汐眼", "原厂", "研发团队"],
            sourceRef: "贺旭 13:49 微信：公司名先别放，我拿去给袁工看下",
          },
          {
            id: "rule-b-block-price",
            label: "报价隔离：严禁出现任何金额",
            type: "block_price",
            enabled: true,
            description:
              "业主审阅样例中严禁混入任何价格、打包价、差旅费或设备报价表述（包括“6.8万”“报价”“另计”等变体）。",
            keywords: ["6.8", "6万8", "万元", "打包价", "报价"],
            sourceRef: "贺旭 13:52 微信：机器那个价单独发我哈，别放袁工那份里",
          },
          {
            id: "rule-b-require-sample",
            label: "状态标识：标题须注明「样例」",
            type: "require_tag",
            enabled: true,
            description: "交付给袁工的格式示范页须在标题或副标题中显式标注“样例”，避免被误认为正式全桥检测结论。",
            keywords: ["样例"],
            sourceRef: "12/18 销售随记 11:58：周一5点前给贺工一页，记得写样例",
          },
          {
            id: "rule-b-a4-landscape",
            label: "打印防截断：宽表建议 A4 横向",
            type: "layout_a4",
            enabled: true,
            description: "巡查索引表包含 7 列以上字段，竖版 A4 打印容易裁切最右侧摘要列，应切换为 A4 横向自适应排版。",
            sourceRef: "12/22 贺旭微信 17:33：许工说打出来最右边一列没了",
          },
        ],
        issues: [
          {
            id: "issue-b-brand-header",
            severity: "high",
            category: "brand_leak",
            title: "页眉暴露原厂公司名",
            reason:
              "当前为面向业主袁工的白标版本，页眉落款直接出现了“沧汀水下科技”，违背渠道白标保密要求。",
            targetBlockId: "docHeaderBrand",
            matchedText: "沧汀水下科技 · 工程巡查组",
            suggestedFix: "北洄河桥梁水下巡查项目组（样页）",
            sourceRef: "贺旭 13:49 微信：公司名先别放，我拿去给袁工看下",
            resolved: false,
          },
          {
            id: "issue-b-brand-intro",
            severity: "high",
            category: "semantic_risk",
            title: "导语暴露原厂团队与产品型号",
            reason:
              "导语中同时提及“沧汀团队”与“汐眼 S2”，会向最终业主暴露幕后供应商身份及自有品牌信息。",
            targetBlockId: "introText",
            matchedText: "由沧汀团队采用汐眼 S2 水下机器人现场采集",
            suggestedFix: "现场采用带缆水下观察设备完成定点影像采集",
            sourceRef: "贺旭 13:49 微信：公司名先别放，我拿去给袁工看下",
            resolved: false,
          },
          {
            id: "issue-b-price-footer",
            severity: "high",
            category: "price_leak",
            title: "页脚混入两桥打包报价",
            reason:
              "页脚备注泄露了“6.8 万元”参考打包价与差旅策略，严禁出现在发给业主袁工的样页中。",
            targetBlockId: "footerNote",
            matchedText:
              "望桐、南渡两座桥水下巡查参考打包价 6.8 万元（差旅另计），如需增配设备另行报价。",
            suggestedFix:
              "本页为望桐桥水下巡查影像索引格式样例，具体作业范围以双方最终确认方案为准。",
            sourceRef: "贺旭 13:52 微信：机器那个价单独发我哈，别放袁工那份里",
            resolved: false,
          },
          {
            id: "issue-b-layout-a4",
            severity: "medium",
            category: "layout_overflow",
            title: "A4 竖版打印最右列将被截断",
            reason:
              "巡查索引表包含 7 列宽表字段，当前纸张方向为竖版（Portrait），直接导出或打印 PDF 会导致最右列溢出裁切。",
            targetBlockId: "inspectionRows",
            matchedText: "当前为竖版 A4（7 列索引宽表超出安全裁切线）",
            suggestedFix: "SWITCH_LANDSCAPE",
            sourceRef:
              "12/22 贺旭微信 17:33：许工说打出来最右边一列没了，你调一下再发我个 PDF 吧",
            resolved: false,
          },
        ],
      },
      {
        id: "ver-b-partner",
        name: "渠道报价版 · 贺旭",
        role: "partner",
        tags: ["锁定抬头", "渠道专供", "配件待补"],
        notes:
          "发给沅砺工程贺旭的设备采购独立报价单：抬头必须锁定为“沅砺工程服务有限公司”；按标准包先出基准价；选配配件留空等待贺工晚间确认后补入；不可与袁工的白标版混淆发送。",
        docHeaderBrand: "沧汀水下科技 · 渠道合作部",
        docTitle: "汐眼 S2 带缆水下观察机器人 · 渠道报价单",
        docSubtitle: "抬头锁定：沅砺工程服务有限公司（仅供代理商内部核价）",
        introText:
          "应贺工 12 月 18 日微信沟通需求，现将「汐眼 S2」标准包渠道报价单独列示如下，与北洄河业主样页严格物理隔离。如工程部作业人员确认需增配声呐、定位信标或定制夹具，请在下方待定槽位补齐后重算总额。",
        sections: [
          {
            id: "sec-b-partner-1",
            heading: "一、商务与排期说明",
            body: "1. 标准包包含主机、控制端、水下照明及可见光相机，支持现场录像、拍照与时间码回看。\n2. 样机借测与现场演示由工程团队统一排期；定制接口或非标附件需研发评估周期。",
          },
        ],
        quoteHeader: "沅砺工程服务有限公司",
        quoteItems: [
          {
            id: "q-b-std",
            name: "汐眼 S2 标准包",
            spec: "主机 + 地面控制端 + 水下照明 + 高清可见光相机（含标准脐带缆）",
            qty: 1,
            unitPrice: 168000,
          },
          {
            id: "q-b-pending",
            name: "选配附件（待确认）",
            spec: "一线作业人员反馈选配项（声学定位信标 / 图像声呐等）",
            qty: 1,
            unitPrice: null,
            pendingNote: "⏳ 待贺旭晚间确认一线作业人员需求后补入",
          },
        ],
        wechatReplyDraft: `贺工，两份文件分开整理好了：\n1. 给袁工看的望桐桥 7 号墩一页索引样例（已去我方公司名与任何报价，标题已标「样例」，横向 A4 打印不丢列）；\n2. 给沅砺的汐眼 S2 标准包独立报价单（抬头已锁定沅砺工程服务有限公司），标准包暂列 16.8 万，配件等您晚上和现场师傅确认后我立刻补进去。\n另外只跑望桐桥的服务费和差旅我正和内部确认，稍后同步您。`,
        footerNote:
          "报价有效期 30 个自然日；本报价单仅面向签约代理单位沅砺工程服务有限公司，请勿转发最终业主。",
        printOrientation: "portrait",
        rules: [
          {
            id: "rule-bp-lock-header",
            label: "抬头锁定：沅砺工程服务有限公司",
            type: "lock_header",
            enabled: true,
            description: "渠道独立报价单的客户抬头必须严格锁定为“沅砺工程服务有限公司”，不得留空或误填业主单位名称。",
            keywords: ["沅砺工程服务有限公司"],
            sourceRef: "贺旭 13:52 微信：抬头开沅砺，别放袁工那份里",
          },
          {
            id: "rule-bp-pending",
            label: "待定项显式挂起提醒",
            type: "custom_semantic",
            enabled: true,
            description: "在贺旭晚间确认配件前，不得虚构配件型号与单价，必须显式保留待确认挂起槽位。",
            sourceRef: "贺旭 14:09 微信：我问问我们干活的，晚上回你",
          },
        ],
        issues: [],
      },
      {
        id: "ver-b-internal",
        name: "内部推进版 · 闫姐",
        role: "internal",
        tags: ["核价Diff", "商机拆分", "内部可见"],
        notes:
          "仅限沧汀内部（林可 / 闫姐 / 研发）沟通：梳理两座桥打包 6.8 万与单跑望桐桥的差旅核价差异，并独立拆分捕获到的「沅砺工程拟自购 S2 设备」新商机。",
        docHeaderBrand: "沧汀水下科技 · 内部商机协同单",
        docTitle: "CT-26110 北洄河项目 · 核价复核与新商机拆分",
        docSubtitle: "内部机密 · 请勿直接外发至渠道或业主",
        introText:
          "周五上午现场交流结束后，出现两项关键商务变化：一是业主希望先看望桐桥单桥样例，需闫姐核定单桥服务费及差旅；二是代理商沅砺工程明确索要 S2 机器独立报价，疑似从“按次租用服务”转为“自购设备”，建议立即拆立新商机独立跟进。",
        sections: [
          {
            id: "sec-b-internal-1",
            heading: "一、本周关键推进动作",
            body: "1. 内部核价：请闫姐按单桥出队成本（人员 + 设备折旧 + 往返差旅）核定望桐桥单跑底价。\n2. 物料核对：从工作群找到“最终确认版二”（17 页）复核望桐桥桥墩历史口径。\n3. 渠道回访：跟进贺旭晚间回复的配件清单，确认是否涉及研发评估。",
          },
        ],
        internalDealBoard: {
          originalBaseline:
            "6.8 万元（望桐桥 + 南渡桥两桥合并打包口头估算，未含往返差旅费）",
          revisedPlan:
            "需重新拆分：先交付望桐桥单桥样例，请闫姐核定「单跑望桐桥服务费 + 往返差旅」报价口径",
          pricingAskNote:
            "原始依据（12/18 随记 11:58）：6 万 8 算的两座，只跑望桐怎么算？问闫姐",
          hiddenOpportunities: [
            {
              id: "opp-b-s2",
              title: "沅砺工程拟自购汐眼 S2 标准包 1 台 + 选配附件",
              estimatedValue: "约 16.8–18.5 万元（设备直购/渠道自用）",
              evidence:
                "原卡记录“以后不一定每次都找人来拍” + 随记“贺工他们想自己买一台？” + 13:52 微信单独索要机器报价",
              status: "pending",
            },
          ],
        },
        footerNote: "内部流转编号：CT-26110-INT · 经办人：林可 · 审校状态：内部可见",
        printOrientation: "portrait",
        rules: [
          {
            id: "rule-bi-internal",
            label: "仅限内部：保留底价与商机研判",
            type: "custom_semantic",
            enabled: true,
            description: "内部推进版用于核价决策与新商机拆分，必须明确区分服务单与设备自购单的金额预期。",
            sourceRef: "CT-26110 原项目卡及 12/18 销售随记",
          },
        ],
        issues: [],
      },
    ],
    chatHistory: [
      {
        id: "msg-b-welcome",
        role: "assistant",
        intent: "query",
        engine: "local_fallback",
        content:
          "已为您整理好「北洄河跨河桥梁水下巡查」的 5 份原始记录与 3 个收件人版本。我刚核查过「业主白标版 · 袁工」，发现里面混入了原厂公司名、6.8 万打包报价以及 A4 竖版宽表溢边问题，建议先在上方「发前纠错」一键改好再发，或直接在这里让我帮您查资料、改措辞。",
        timestamp: "14:20",
      },
    ],
  },

  {
    id: "ct-26107",
    code: "CT-26107",
    name: "湾屿理工近岸水下观测移动实验平台",
    sceneTag: "高校科研 · 设备",
    deadline: "2027 春季学期采购立项",
    updatedAt: "2026-12-16 15:30",
    activeVersionId: "ver-a-client",
    statusHighlight: {
      tone: "warning",
      text: "2处越界承诺待改 · 48万商机待纠偏",
    },
    materials: [
      {
        id: "mat-a-crm",
        type: "crm_card",
        title: "原项目卡 · CT-26107（线索转项目）",
        timestamp: "2026-12-08 17:43",
        content: `沧汀销售系统 / 线索转项目 CT-26107
最后保存 2026-12-08 17:43 经办 林可
客户 湾屿理工大学 | 海洋实验室
项目 近岸水下观测移动实验平台
对接 周岚老师（课题负责人） / 唐沐（博士生，实验对接）
来源 高校装备交流日，后续校方直接联系
阶段 需求交流
预估 48 万 意向 2 台 预计 2027 年春季学期采购
备注 展台聊了双机同步采集，想看 S2 的开发接口，学生多用 Python。周老师说一起做个新平台，听他们介绍整个实验室明年可用四十来万，先按上限记。所里也在联系买相机。问过能不能带一台去学校水池。`,
      },
      {
        id: "mat-a-transcript",
        type: "transcript",
        title: "现场录音转写 · 湾屿理工-拜访.docx",
        timestamp: "2026-12-16 11:20",
        isMock: true,
        content: `【示例素材 · 基于原题上下文仿真还原，原文档仅提供文件名示例】
参会：周岚老师、唐沐（博士生）、林可

周岚老师：实验室明年总盘子四十来万，但所里同步要采购一套外置水下相机，所以机器人这边我们先按一套落方案，第二台单列出来方便向上汇报。
唐沐：我这边用 Python 做图像与传感数据对齐，你们视频里如果直接烧录了时间和深度 OSD，反而会遮挡待识别目标。最好能给我无叠加原片，以及每一帧独立的时间戳导表。`,
      },
      {
        id: "mat-a-note",
        type: "note",
        title: "销售随记 · 12月16日手机便签",
        timestamp: "2026-12-16 14:22",
        content: `• 小唐要水池视频，简短，微信压过的看不清。
• 嫌时间和深度挡住画面，如何优化？数据要跟画面对得上
• 时间码能单独导个表吗？
• 报价发群里。周老师让先算一套，第二台单列。
• 上次把 48 万全填进去了，周老师还得买相机。
• 陈老师今天也没来，第二台不知道还有没有戏。`,
      },
      {
        id: "mat-a-wechat-tang",
        type: "wechat",
        title: "微信聊天记录 · 唐沐（湾屿理工大学）",
        timestamp: "2026-12-16 15:16–15:19",
        content: `15:16 唐沐：林工，刚翻了下你上次发我的开发文档，没找到时间戳那块。
15:17 唐沐：视频如果还得等的话，能不能先给我几行接口返回的数据看看，我先写下代码试试
15:19 林可：好的，我问下我们研发同事哈`,
      },
      {
        id: "mat-a-wechat-wei",
        type: "wechat",
        title: "微信聊天记录 · 魏巍（沧汀工程团队）",
        timestamp: "2026-12-16 15:24–15:29",
        content: `15:24 林可：阿巍，上次在水池拍的那段视频还有原片吗？画面上不带时间和深度的
15:25 林可：另外咱们 S2 每一帧的时间能单独导出来吗？有个学校做实验要用
15:27 魏巍：视频有的，之前展会那台拍的
15:28 魏巍：时间戳我得查一下，那台机器前后刷过两版固件
15:29 魏巍：他们具体做什么实验的？`,
      },
      {
        id: "mat-a-manual",
        type: "manual",
        title: "产品说明书摘录 · 汐眼 S2",
        timestamp: "基础资料",
        content: `「汐眼 S2」带缆水下观察机器人产品边界：
1. 标准包包括主机、控制端、照明和可见光相机，支持录像、拍照与回看。
2. 图像声呐、特定相机、定位附件及定制工具按项目实际需求进行选配。
3. 科研用户可申请开发资料，具体能开放哪些数据以对应配置的接口清单为准。
4. 借测与现场演示由工程团队统一排期，定制接口或工具由研发评估。`,
      },
    ],
    gaps: [
      {
        id: "gap-a-1",
        text: "须向魏巍核实展会水池机器两版固件下帧级时间戳能否独立导出（同步提供 Python 解析示例）",
        sourceRef: "魏巍 15:28 微信：时间戳我得查一下，那台机器前后刷过两版固件",
        resolved: false,
      },
      {
        id: "gap-a-2",
        text: "确认原项目卡 48 万为实验室总预算上限（还需采购相机），修正 CRM 预测口径",
        sourceRef: "12/16 随记 14:22：上次把48万全填进去了，周老师还得买相机",
        resolved: false,
      },
      {
        id: "gap-a-3",
        text: "补齐唐沐所问的具体实验用途以回复魏巍，并跟进陈老师对第二台设备的需求态度",
        sourceRef: "魏巍 15:29 微信 / 随记：陈老师今天也没来，第二台不知道还有没有戏",
        resolved: false,
      },
    ],
    versions: [
      {
        id: "ver-a-client",
        name: "课题组汇报与分项报价版 · 周岚",
        role: "client",
        tags: ["首台标配", "二台单列", "科研接口"],
        notes:
          "发给周岚老师课题组群：首台套方案独立成行、第二台扩展单列（尊重实验室还要买相机的 40 万级总预算）；说明可申请开发资料与接口样例，不夸大未验证固件的帧级时间戳能力。",
        docHeaderBrand: "沧汀水下科技 · 科研支持组",
        docTitle: "近岸水下观测移动实验平台 · 分项配置与对接建议",
        docSubtitle: "面向湾屿理工大学海洋实验室（周岚老师 / 唐沐）",
        introText:
          "结合 12 月 16 日交流内容，考虑实验室同期仍有外置相机采购规划，本期方案采用「首台套核心验证 + 第二台扩展单列」的分阶段结构，便于课题组灵活安排 2027 年春季预算。现行固件可直接导出每帧独立精确时间戳，且下周即可直接带样机赴学校水池开展双机演示。",
        sections: [
          {
            id: "sec-a-client-1",
            heading: "一、开发资料与水池验证安排",
            body: "1. 无 OSD 原片：工程团队已定位展会水池原片，将通过网盘原画链接交付，避免微信压缩。\n2. Python 接口样例：待研发核对当前固件字段后，先提供数行模拟/实测返回 JSON 供唐沐同学调试解析脚本。\n3. 样机水池演示：可协助预约带机赴校内水池实测，需工程团队提前排期。",
          },
        ],
        genericTable: {
          id: "tbl-a-config",
          title: "分项配置与预算拆分参考（元）",
          columns: ["分项层级", "配置内容", "数量", "参考预算", "备注说明"],
          rows: [
            [
              "首台核心套（必选）",
              "汐眼 S2 标准包（含主机、控制端、照明、可见光相机）",
              "1 套",
              "¥168,000",
              "满足单机水池验证与基础影像采集",
            ],
            [
              "科研接口包（选配）",
              "开发文档 + 数据流接口清单 + 样本报文",
              "1 项",
              "待核对",
              "具体可开放字段以对应固件接口清单为准",
            ],
            [
              "第二台扩展（单列）",
              "汐眼 S2 标准包（用于双机同步观测扩展）",
              "1 套",
              "¥168,000",
              "待陈老师确认同步实验计划后决策是否立项",
            ],
          ],
        },
        footerNote:
          "注：按实验室明年 48 万元可用预算上限整包配置 2 套设备，不含额外增项。",
        printOrientation: "portrait",
        rules: [
          {
            id: "rule-a-split-budget",
            label: "分项呈现：首台标配、二台单列",
            type: "custom_semantic",
            enabled: true,
            description: "周岚老师明确要求先算一套、第二台单列，严禁将 48 万全额打包为我方设备报价。",
            keywords: ["48万全包", "总价48万", "整包配置 2 套"],
            sourceRef: "12/16 随记 14:22：周老师让先算一套，第二台单列",
          },
          {
            id: "rule-a-honest-ts",
            label: "技术严谨：未核实固件前勿做绝对承诺",
            type: "custom_semantic",
            enabled: true,
            description: "在研发魏巍确认两版固件差异前，严禁承诺“100%支持每帧精确同步导出”或“可直接导出每帧独立精确时间戳”。",
            keywords: ["100%保证", "绝对支持", "每帧独立精确时间戳"],
            sourceRef: "魏巍 15:28 微信：那台机器前后刷过两版固件",
          },
          {
            id: "rule-a-demo-schedule",
            label: "排期边界：借测演示需工程团队排期",
            type: "custom_semantic",
            enabled: true,
            description: "依据《汐眼 S2 产品说明书》，样机借测与现场演示须由工程团队统一排期，严禁擅自承诺下周直接带样机赴校。",
            keywords: ["直接带样机"],
            sourceRef: "《汐眼 S2 产品说明书》：样机和人员由工程团队统一排期",
          },
        ],
        issues: [
          {
            id: "issue-a-overpromise-ts",
            severity: "high",
            category: "overpromise",
            title: "未核实固件与排期就做绝对承诺",
            reason:
              "魏巍 15:28 反馈展会样机刷过两版固件，帧级时间戳能力尚未核实；同时《汐眼 S2 说明书》明确规定现场演示须由工程团队统一排期，不宜直接承诺下周带机赴校。",
            targetBlockId: "introText",
            matchedText:
              "现行固件可直接导出每帧独立精确时间戳，且下周即可直接带样机赴学校水池开展双机演示",
            suggestedFix:
              "关于无叠加原片与帧级时间码导出，研发团队正在核对对应固件接口清单后同步示例数据；赴校水池演示待工程团队统一排期后确认",
            sourceRef:
              "魏巍 15:28 微信（两版固件待查）及《汐眼 S2 产品说明书》",
            resolved: false,
          },
          {
            id: "issue-a-budget-48w",
            severity: "high",
            category: "price_leak",
            title: "把 48 万总预算上限直接整包写死",
            reason:
              "48 万元是实验室明年可用总盘子（周老师还需同期采购外置相机），直接写死整包配置 2 套设备会与课题组分项汇报要求冲突。",
            targetBlockId: "footerNote",
            matchedText:
              "注：按实验室明年 48 万元可用预算上限整包配置 2 套设备，不含额外增项。",
            suggestedFix:
              "说明：本方案按「首台套必选 + 第二台单列」拆分，为实验室同期外置相机采购预留预算空间。",
            sourceRef:
              "12/16 随记 14:22：周老师让先算一套，第二台单列；上次把 48 万全填进去了",
            resolved: false,
          },
        ],
      },
      {
        id: "ver-a-internal",
        name: "产研技术评估转译单 · 魏巍",
        role: "internal",
        tags: ["技术转译", "固件核查", "商机纠偏"],
        notes:
          "面向内部工程团队魏巍：把客户口语需求转译为可执行核查清单，并纠偏 CRM 中虚高的 48 万商机预期。",
        docHeaderBrand: "沧汀水下科技 · 内部产研协同单",
        docTitle: "CT-26107 湾屿理工 · 水池原片与固件时间戳核查单",
        docSubtitle: "销售需求 → 研发可执行任务转译（对接人：魏巍）",
        introText:
          "湾屿理工海洋实验室博士生唐沐正在使用 Python 编写实验代码，急需核实 S2 展会样机无叠加原片及帧级时间戳导出能力。请协助核对两版固件差异，并反馈需向校方追问的实验参数。",
        sections: [
          {
            id: "sec-a-int-1",
            heading: "一、待研发核查清单",
            body: "1. 调取展会水池无 OSD（无时间和深度水印叠加）原片，提供网盘直链。\n2. 核查展会机前后刷过的两版固件：是否支持单独导出每帧时间戳 CSV / JSON。\n3. 提供 3–5 行接口返回示例报文，供唐沐先搭 Python 代码框架。",
          },
        ],
        internalDealBoard: {
          originalBaseline:
            "CRM 录入：48 万元（按实验室明年可用上限直接填写，意向 2 台）",
          revisedPlan:
            "建议纠偏：48 万系实验室总盘子（含外置相机采购），首期稳妥预期为 1 台标配 + 接口支持，第 2 台取决于陈老师态度",
          pricingAskNote:
            "原始依据（12/16 随记 14:22）：上次把 48 万全填进去了，周老师还得买相机",
          hiddenOpportunities: [
            {
              id: "opp-a-second",
              title: "双机同步观测第二台扩展采购（待陈老师拍板）",
              estimatedValue: "约 16.8 万元（2027 春季学期）",
              evidence: "周老师要求第二台单列，待确认陈老师是否参与联合实验平台",
              status: "pending",
            },
          ],
        },
        footerNote: "内部流转 · 需先回复魏巍“校方具体做什么实验”后再锁定接口支持范围。",
        printOrientation: "portrait",
        rules: [
          {
            id: "rule-ai-internal",
            label: "研发对接：严禁虚构接口字段",
            type: "custom_semantic",
            enabled: true,
            description: "向研发转译时明确标注待确认边界，不替客户臆测实验细节。",
            sourceRef: "魏巍 15:29 微信：他们具体做什么实验的？",
          },
        ],
        issues: [],
      },
    ],
    chatHistory: [
      {
        id: "msg-a-welcome",
        role: "assistant",
        intent: "query",
        engine: "local_fallback",
        content:
          "已整理好「湾屿理工近岸水下观测移动实验平台」的 5 份原始记录与 2 个版本。核查「课题组汇报与分项报价版 · 周岚」时，发现两处需要发前确认的表述：一是研发未核实两版固件前就承诺了每帧精确时间戳与直接带机演示，二是页脚把 48 万总预算上限整包写死。建议先在「发前纠错」核对修改。",
        timestamp: "15:30",
      },
    ],
  },

  {
    id: "ct-26114",
    code: "CT-26114",
    name: "砚湖大坝水下检查及进水口杂物清理",
    sceneTag: "水利工程 · 渠道",
    deadline: "明天下午发邱主任 · 周五中午前给贺工",
    updatedAt: "2026-12-22 17:42",
    activeVersionId: "ver-c-client",
    statusHighlight: {
      tone: "warning",
      text: "16万预期冲突 · 清理项缺水深待空",
    },
    materials: [
      {
        id: "mat-c-crm",
        type: "crm_card",
        title: "原项目卡 · CT-26114（渠道跟进）",
        timestamp: "2026-12-15 16:00",
        content: `沧汀销售系统 / 渠道跟进 CT-26114
最后保存 2026-12-15 经办 林可

项目 砚湖大坝水下检查及进水口杂物清理
业主单位 砚湖水库运行中心 邱主任、吕师傅（运行班）
代理单位 沅砺工程服务有限公司 贺旭（工程部）
阶段 需求摸底
预估金额 16 万元（贺工口头估算）

跟进记录
12/09 贺工说水库要看一下坝面，进水口那边还缠了些旧网和塑料袋，问能不能一次做完。他们跟水库有个维修框架，想按次结算。
12/15 贺工约了运行中心，下周二下午过去。他可能赶不回来，到时打电话。让我带段机械爪抓东西的视频，说他们有人在展会上看过。`,
      },
      {
        id: "mat-c-transcript",
        type: "transcript",
        title: "现场录音转写 · 备忘录自动转写 砚湖.docx",
        timestamp: "2026-12-22 15:10",
        isMock: true,
        content: `【示例素材 · 基于原题上下文仿真还原，原文档仅提供文件名示例】
地点：砚湖水库运行中心（贺旭电话接入）
参会：邱主任、吕师傅（运行班）、林可

吕师傅：大坝迎水面有几条老接缝，上次拍过的照片在资料室锁着，不能整套拿出去，但现场可以对着比。
邱主任：明天下午你给我列个极简单子，写清要看哪几张图、周四谁到场。公司宣传册什么的就别塞了，我直接转给班组准备。`,
      },
      {
        id: "mat-c-note",
        type: "note",
        title: "销售随记 · 12月22日手机便签",
        timestamp: "2026-12-22 16:39",
        content: `• 砚湖，坝上那几条接缝，老吕要跟上次的照片对着看
• 旧照片标位置了没？
• 明天下午发邱主任，要哪几张图，谁到场。公司介绍别发了
• 进水口那团东西，网还是袋子？水深没问到
• 夹瓶子那个爪子能用吗，找研发问下
• 16 万邱主任都没听过
• 周四的会我要去吗？贺工说的 7 号表，是桥上那张？`,
      },
      {
        id: "mat-c-wechat-qiu",
        type: "wechat",
        title: "微信聊天记录 · 邱主任（砚湖水库运行中心）",
        timestamp: "2026-12-22 17:09–17:18",
        content: `17:09 邱主任：小林，明天下午那个单子你直接发我，我好分给他们几个去找
17:10 邱主任：周四我们交接班碰一下，你不用专门跑过来
17:13 林可：好的邱主任。上次拍摄接缝那几张，方便让吕师傅先发我看看吗？
17:18 邱主任：那套片子在资料室，你们来的时候我让人开门。整套不能往外发`,
      },
      {
        id: "mat-c-wechat-he",
        type: "wechat",
        title: "微信聊天记录 · 贺旭（沅砺工程）",
        timestamp: "2026-12-22 17:31–17:42",
        content: `17:31 贺旭：小林，周五中午前能不能先给个大概的数？我下午得出去
17:32 贺旭：清东西那项实在估不了就先空着
17:33 贺旭：还有望桐 7 号墩那张表，许工说打出来最右边一列没了，你调一下再发我个 PDF 吧
17:42 林可：好，我看下。砚湖你们之前那个维修框架，具体能做哪些有清单吗？`,
      },
      {
        id: "mat-c-manual",
        type: "manual",
        title: "产品说明书摘录 · 汐眼 S2",
        timestamp: "基础资料",
        content: `「汐眼 S2」带缆水下观察机器人产品边界：
1. 标准包包括主机、控制端、照明和可见光相机，支持录像、拍照与回看。
2. 图像声呐、特定相机、定位附件及定制工具按项目实际需求进行选配。
3. 科研用户可申请开发资料，具体能开放哪些数据以对应配置的接口清单为准。
4. 借测与现场演示由工程团队统一排期，定制接口或工具由研发评估。`,
      },
    ],
    gaps: [
      {
        id: "gap-c-1",
        text: "进水口水深及缠绕物确切形态（旧渔网/塑料袋/混合）尚未确认，清理项须保持留空",
        sourceRef: "12/22 随记 16:39：网还是袋子？水深没问到",
        resolved: false,
      },
      {
        id: "gap-c-2",
        text: "展会展示的“夹瓶子机械爪”能否适配水下杂物清理，需研发评估",
        sourceRef: "12/22 随记 16:39：夹瓶子那个爪子能用吗，找研发问下",
        resolved: false,
      },
      {
        id: "gap-c-3",
        text: "跨项目待办联动：贺旭 17:33 提醒望桐桥 7 号墩 PDF 打印最右列被裁切（见 CT-26110）",
        sourceRef: "贺旭 17:33 微信：许工说打出来最右边一列没了，你调一下再发我个 PDF 吧",
        resolved: false,
        linkedProjectId: "ct-26110",
        linkedTargetBlock: "inspectionRows",
        linkedActionLabel: "前往望桐桥修复打印",
      },
    ],
    versions: [
      {
        id: "ver-c-client",
        name: "业主极简现场协同单 · 邱主任",
        role: "client",
        tags: ["禁公司介绍", "禁16万口头价", "极简清单"],
        notes:
          "发给砚湖水库运行中心邱主任：严禁附带公司介绍或产品宣传；严禁提及贺旭口头估算的 16 万元（邱主任不知情）；尊重资料室旧片保密要求（不索要整套外发），写清需要现场核对的照片范围与到场人员。",
        docHeaderBrand: "沧汀水下科技 · 企业简介（2026 标准版）",
        docTitle: "砚湖大坝水下接缝检查 · 资料核对与协同清单",
        docSubtitle: "供运行中心班组分工准备 · 明天下午前提交",
        introText:
          "为配合现场交接与资料室调阅，以下仅列示本次拟核对的历史接缝影像范围与人员对接说明；周四交接班会议无需外部人员专门到场，待您确定资料室查阅时段后再行安排。",
        sections: [
          {
            id: "sec-c-client-1",
            heading: "一、资料室旧片查阅配合事项（不外发）",
            body: "1. 查阅范围：大坝迎水面历史记录的几条接缝对应照片及位置草图（现场查阅对比，不拷出整套档案）。\n2. 现场协助：请运行班吕师傅协助确认旧照片是否已标注具体桩号/高程。\n3. 进水口补充信息：如方便，请提前告知进水口大概水深与杂物目视情况。",
          },
        ],
        genericTable: {
          id: "tbl-c-check",
          title: "协同准备清单",
          columns: ["事项", "需准备内容", "对接人", "时间与方式"],
          rows: [
            ["历史接缝照片", "迎水面关键接缝旧照（确认位置标记）", "吕师傅（运行班）", "入场时资料室现场调阅"],
            ["周四交接沟通", "内部碰头确认窗口期，无需我方跑现场", "邱主任", "12/24（周四）交接班"],
            ["现场机械演示视频", "仅备作技术参考，按需展示", "项目联络人", "下周现场核查时携带"],
          ],
        },
        footerNote:
          "备注：项目整体暂按代理方口头估算的 16 万元控制，具体以最终核查范围为准。",
        printOrientation: "portrait",
        rules: [
          {
            id: "rule-c-no-intro",
            label: "极简要求：严禁附带公司介绍",
            type: "mask_brand",
            enabled: true,
            description: "邱主任明确要求不要发送公司介绍与宣传彩页，直接给运行班可用的准备清单。",
            keywords: ["企业简介", "公司介绍", "宣传册"],
            sourceRef: "12/22 随记 16:39：公司介绍别发了",
          },
          {
            id: "rule-c-no-16w",
            label: "预期隔离：严禁提及 16 万口头估算",
            type: "block_price",
            enabled: true,
            description: "邱主任并未听说过 16 万元金额，严禁在业主协同单中出现该数字。",
            keywords: ["16 万", "16万", "估算"],
            sourceRef: "12/22 随记 16:39：16 万邱主任都没听过",
          },
        ],
        issues: [
          {
            id: "issue-c-intro",
            severity: "high",
            category: "brand_leak",
            title: "页眉含公司简介字样",
            reason: "发给邱主任的协同单须保持极简实用，不应附带“企业简介”等宣传信息。",
            targetBlockId: "docHeaderBrand",
            matchedText: "沧汀水下科技 · 企业简介（2026 标准版）",
            suggestedFix: "砚湖大坝现场核查协同清单",
            sourceRef: "12/22 随记 16:39：明天下午发邱主任，公司介绍别发了",
            resolved: false,
          },
          {
            id: "issue-c-16w",
            severity: "high",
            category: "price_leak",
            title: "页脚泄露 16 万口头估算金额",
            reason: "邱主任未曾听说 16 万元金额，直接写入协同单会引发严重的业主预期冲突。",
            targetBlockId: "footerNote",
            matchedText: "项目整体暂按代理方口头估算的 16 万元控制，具体以最终核查范围为准。",
            suggestedFix: "本清单仅用于现场资料调阅与协同准备，不涉及商务报价。",
            sourceRef: "12/22 随记 16:39：16 万邱主任都没听过",
            resolved: false,
          },
        ],
      },
      {
        id: "ver-c-partner",
        name: "渠道初版估算单 · 贺旭",
        role: "partner",
        tags: ["抬头锁定", "清理项留空", "跨项目提醒"],
        notes:
          "周五中午前发贺旭：大坝接缝检查先列初版估算；进水口杂物清理因缺水深与网/袋细节，按 17:32 要求留空；顺便提醒望桐 7 号墩 PDF 正在修复。",
        docHeaderBrand: "沧汀水下科技 · 渠道合作部",
        docTitle: "砚湖大坝水下检查及进水口清理 · 初版分项估算",
        docSubtitle: "抬头锁定：沅砺工程服务有限公司（内部参考口径）",
        introText:
          "依据 12 月 22 日沟通，先将范围明确的大坝接缝检查项给出初版参考估算；进水口杂物清理项因现场水深、杂物缠绕形态及夹爪适配性尚待核实，按您建议先行留空挂起。",
        sections: [
          {
            id: "sec-c-partner-1",
            heading: "一、待补边界与跨项目回执",
            body: "1. 请协助提供贵司与水库已有维修框架的服务范围清单，确认能否按次结算。\n2. 【跨项目同步】您 17:33 提到的「望桐桥 7 号墩表打印最右列裁切」已在 CT-26110 项目中改为 A4 横向排版，可随时重发 PDF。",
          },
        ],
        quoteHeader: "沅砺工程服务有限公司",
        quoteItems: [
          {
            id: "q-c-dam",
            name: "大坝迎水面水下接缝检查（初版）",
            spec: "定点视频拍摄 + 与资料室旧片位置对照复核",
            qty: 1,
            unitPrice: 42000,
          },
          {
            id: "q-c-debris",
            name: "进水口杂物清理（暂空）",
            spec: "需补齐水深、旧网/塑料袋分布及研发确认机械爪能力后再行核价",
            qty: 1,
            unitPrice: null,
            pendingNote: "⏳ 按 17:32 微信要求先行留空，切勿用 16 万倒推硬填",
          },
        ],
        footerNote: "提示：请确认维修框架清单后，再协同研发评估是否需要带机械爪赴现场。",
        printOrientation: "portrait",
        rules: [
          {
            id: "rule-cp-leave-blank",
            label: "风控红线：清理项信息不足必须留空",
            type: "custom_semantic",
            enabled: true,
            description: "水深和杂物形态不明前严禁硬填杂物清理价格。",
            sourceRef: "贺旭 17:32 微信：清东西那项实在估不了就先空着",
          },
        ],
        issues: [],
      },
      {
        id: "ver-c-internal",
        name: "内部研发与商务评估单 · 内部",
        role: "internal",
        tags: ["机械爪评估", "16万纠偏", "水深待核"],
        notes:
          "仅限内部（林可 / 研发 / 商务）协同：核实展会夹瓶子轻型机械爪能否适配水下缠绕渔网与塑料袋清理；补齐进水口水深与杂物实况；纠偏 CRM 中贺旭口头估算的 16 万元预期。",
        docHeaderBrand: "沧汀水下科技 · 内部产研与商务评估单",
        docTitle: "CT-26114 砚湖大坝 · 机械爪边界核查与 16 万预期纠偏",
        docSubtitle: "内部流转 · 请勿直接发给水库运行中心或代理单位",
        introText:
          "12 月 22 日沟通后发现三项关键风险：一是代理方口头估算的 16 万元业主邱主任并不知情；二是进水口水深与杂物形态（旧网/塑料袋）尚未查清；三是需研发确认展会演示的夹瓶子机械爪能否胜任水下杂物清理，同时确认周四交接班会议无需我方专门跑现场。",
        sections: [
          {
            id: "sec-c-int-1",
            heading: "一、待研发与内部确认清单",
            body: "1. 机械爪适配性评估：请研发评估展会“夹瓶子轻型机械爪”面对水下缠绕旧网/塑料袋的负载与防缠绕边界（依据《汐眼 S2 说明书》，定制工具须研发评估）。\n2. 现场工况待补：请代理方/运行班补充进水口大概水深与杂物目视范围，未确认前清理项维持留空。\n3. 行程确认：邱主任 17:10 已明确周四交接班无需专门到场，待定好资料室查阅窗口期后再协调出差。",
          },
        ],
        internalDealBoard: {
          originalBaseline:
            "CRM 暂录：16 万元（代理方贺旭口头估算，业主邱主任未听过此金额）",
          revisedPlan:
            "建议纠偏：先按大坝迎水面接缝检查给出 4.2 万初版参考，进水口清理项因缺水深及机械爪评估结论暂空挂起，严防预期冲突与报价亏损",
          pricingAskNote:
            "原始依据（12/22 随记 16:39）：进水口那团东西，网还是袋子？水深没问到；16 万邱主任都没听过",
          hiddenOpportunities: [
            {
              id: "opp-c-framework",
              title: "沅砺工程 × 砚湖水库维修框架年度按次结算合作",
              estimatedValue: "待核实框架服务清单后评估（按次复购）",
              evidence:
                "原卡记录“他们跟水库有个维修框架，想按次结算” + 17:42 林可已追问框架具体服务清单",
              status: "pending",
            },
          ],
        },
        footerNote:
          "内部流转编号：CT-26114-INT · 经办人：林可 · 需先完成机械爪评估与框架清单核对后再锁定总报价。",
        printOrientation: "portrait",
        rules: [
          {
            id: "rule-ci-internal",
            label: "仅限内部：保留研发边界与商务纠偏",
            type: "custom_semantic",
            enabled: true,
            description: "内部评估单须诚实记录水深缺口、机械爪能力边界与 16 万预期差。",
            sourceRef: "CT-26114 随记及《汐眼 S2 产品说明书》",
          },
        ],
        issues: [],
      },
    ],
    chatHistory: [
      {
        id: "msg-c-welcome",
        role: "assistant",
        intent: "query",
        engine: "local_fallback",
        content:
          "已整理好「砚湖大坝水下检查及进水口杂物清理」的原始记录与 3 个版本。核查「业主极简现场协同单 · 邱主任」时，发现页眉带了企业简介、页脚混入了邱主任不知情的 16 万口头估算，建议先在「发前纠错」处理；另外贺旭 17:33 还提到望桐桥 7 号墩表格打印缺右列，可在「资料与待办」一键跳去修复。",
        timestamp: "17:42",
      },
    ],
  },
];

// 初始导出与复制历史（轻量结构化快照，供首页左侧历史档案栏直接体验筛选、预览与再复制）
export const SEED_EXPORT_HISTORY: ExportHistoryItem[] = [
  {
    id: "exp-seed-pdf",
    projectId: "ct-26110",
    projectName: "北洄河跨河桥梁水下巡查",
    versionId: "ver-b-client",
    versionName: "业主白标版 · 袁工",
    fileName: "望桐桥7号墩水下巡查影像索引_样例_20261218.pdf",
    role: "client",
    format: "pdf",
    exportedAt: "今天 14:20",
    compliancePassed: true,
    snapshotText:
      "【望桐桥 7 号墩水下巡查影像索引（样例）】\n页眉：北洄河桥梁水下巡查项目组（样页）\n说明：现场采用带缆水下观察设备完成定点影像采集，已剥离所有原厂信息与报价。\n记录数：4 条（P07 北/南/东 + P08 对照点） · A4 横向 1 页样例",
    versionSnapshot: {
      ...SEED_PROJECTS[0].versions[0],
      docHeaderBrand: "北洄河桥梁水下巡查项目组（样页）",
      introText:
        "本页依据桥梁养护中心归档核查要求编制，用于解决以往巡查照片难以区分桥墩位置的问题。影像资料现场采用带缆水下观察设备完成定点影像采集，所有照片均与原始视频时间码一对一绑定，重点区分 P07 与 P08 相邻墩位。",
      footerNote:
        "注：本页为望桐桥水下巡查影像索引格式样例，具体作业范围以双方最终确认方案为准。",
      printOrientation: "landscape",
      showSampleStamp: true,
      issues: [],
    },
  },
  {
    id: "exp-seed-docx",
    projectId: "ct-26107",
    projectName: "湾屿理工近岸水下观测移动实验平台",
    versionId: "ver-a-client",
    versionName: "课题组汇报与分项报价版 · 周岚",
    fileName: "近岸水下观测移动实验平台_分项配置与对接建议_20261216.docx",
    role: "client",
    format: "docx",
    exportedAt: "昨天 16:45",
    compliancePassed: true,
    snapshotText:
      "【近岸水下观测移动实验平台 · 分项配置与对接建议】\n首台核心套：汐眼 S2 标准包 ¥168,000\n第二台扩展（单列）：¥168,000（待陈老师确认同步实验计划）\n备注：已预留外置相机预算空间。",
    versionSnapshot: SEED_PROJECTS[1].versions[0],
  },
  {
    id: "exp-seed-wechat",
    projectId: "ct-26114",
    projectName: "砚湖大坝水下检查及进水口杂物清理",
    versionId: "ver-c-client",
    versionName: "业主极简现场协同单 · 邱主任",
    role: "client",
    format: "wechat",
    exportedAt: "昨天 17:20",
    compliancePassed: true,
    snapshotText: `邱主任您好，明天现场协同清单整理好了（不含公司介绍与报价）：\n1. 资料室调阅：迎水面历史接缝照片及位置草图（仅现场查阅，不拷出整套）；\n2. 班组核对：请吕师傅协助确认旧照片是否标注桩号/高程；\n3. 会议安排：周四交接班碰头我们不专门跑现场，等您定好查阅时间我们再配合。`,
    versionSnapshot: {
      ...SEED_PROJECTS[2].versions[0],
      docHeaderBrand: "砚湖大坝现场核查协同清单",
      footerNote: "本清单仅用于现场资料调阅与协同准备，不涉及商务报价。",
      issues: [],
    },
  },
];

export interface TrialFragmentSample {
  id: string;
  chipLabel: string;
  name: string;
  sceneTag: string;
  deadline: string;
  rawText: string;
  versions: Array<{
    name: string;
    role: AudienceRole;
    tags: string[];
    notes: string;
  }>;
}

// 供首页起手框「填入碎片原料试跑」与新建项目表单预填体验（保留完整表单核对流程）
export const TRIAL_RAW_FRAGMENT_SAMPLES: TrialFragmentSample[] = [
  {
    id: "trial-port-channel",
    chipLabel: "试跑样例 A：港口桩基复检（业主白标 + 渠道报价 + 内部推进）",
    name: "澄浦港 3 号泊位码头桩基水下复检",
    sceneTag: "港口码头 · 渠道三方",
    deadline: "下周三 18:00 前提交业主复核样页",
    rawText: `【原跟进记录】
项目：澄浦港 3 号泊位码头桩基水下复检
代理商：远航港工服务有限公司（王工）
业主方：澄浦港务设备科（赵主任）
需求：3 号泊位高桩码头水下 12 根受撞桩基复检，业主担心去年施工队的报告和现场桩号对不上。

【12/24 沟通记录 · 王工】
14:12 王工：林工，赵主任下周要拿一页复检清单去开会，切记别放你们沧汀的公司名，也别写那套 9.5 万的服务打包价！
14:15 王工：我们自己想看看买一台 S2 标准包的渠道价，抬头开「远航港工服务有限公司」，单独发我一份。
14:18 王工：对了，去年 3B 桩水深和水流流速还没测到，待定项先别瞎编数字。

【12/24 手机随记】
• 澄浦港 3 号泊位，记得在给赵主任的标题里标上“复检样例”
• 问一下研发：强流工况下 S2 怎么稳定悬停？
• 表格列数比较多，注意横向 A4 打印别裁切右列`,
    versions: [
      {
        name: "业主复核白标版 · 赵主任",
        role: "client",
        tags: ["白标脱敏", "禁报价", "需标样例"],
        notes:
          "发给澄浦港务赵主任：严禁出现沧汀公司名与 9.5 万服务打包价；标题须标注“复检样例”；注意宽表横向 A4 打印避免裁切最右列。",
      },
      {
        name: "渠道设备报价版 · 王工",
        role: "partner",
        tags: ["锁定抬头", "渠道专供"],
        notes:
          "抬头锁定为“远航港工服务有限公司”，单独呈现 S2 标准包渠道价，3B 桩水深与强流悬停待确认项勿瞎编。",
      },
      {
        name: "内部核价与产研协同版",
        role: "internal",
        tags: ["强流评估", "商机跟进"],
        notes:
          "内部流转：向研发核实强流悬停技术边界，同步追踪远航港工自购 S2 标准包潜在商机。",
      },
    ],
  },
  {
    id: "trial-saas-vision",
    chipLabel: "试跑样例 B（跨行业）：产线 AI 质检软件私有化交付",
    name: "星河制造产线 AI 视觉质检系统私有化部署",
    sceneTag: "工业软件 · 直客交付",
    deadline: "本周五 12:00 前发客户 IT 部门初版方案",
    rawText: `【线索背景】
项目：星河制造产线 AI 视觉质检系统私有化部署
客户：星河精密制造（IT 总监 周总 / 产线负责人 孙主管）
预算摸底：集团年度数字化专项约 36 万上限（周总叮嘱正式方案先按单产线试点拆分报价，别直接写死总预算）。

【12/25 沟通随记】
• 周总问私有化部署能不能对接他们自研 ERP 老接口？研发还没评估完，不能提前打包票
• 孙主管强调缺陷漏检率希望低于 0.3%，但目前还没拿到车间暗光样本集，指标边界须写明“待实测验证”
• 下周要进车间拉测试样本并带演示机，需交付团队统一排期协调
• 发给周总的方案里别塞通用公司荣誉墙和内部实施人天底价`,
    versions: [
      {
        name: "客户 IT 试点方案版 · 周总",
        role: "client",
        tags: ["分阶段试点", "禁夸大指标", "去宣传套话"],
        notes:
          "面向星河制造周总：按单产线试点拆分表述，勿写死 36 万总预算上限；ERP 老接口对接与 0.3% 漏检率待研发评估与实测后确认，严禁提前绝对承诺；不附通用宣传介绍与内部人天底价。",
      },
      {
        name: "内部产研评估与排期单 · 内部",
        role: "internal",
        tags: ["接口评估", "实测排期", "商机跟进"],
        notes:
          "内部流转：同步评估客户老 ERP 接口对接工时、车间暗光样本集验证条件，并协调下周进厂测试排期；跟进二期多产线扩展商机。",
      },
    ],
  },
];

export const SAMPLE_CREATE_PROJECT_INPUT = TRIAL_RAW_FRAGMENT_SAMPLES[0];
