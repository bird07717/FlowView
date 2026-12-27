import { isSampleStampEnabled } from "@/lib/export/export-naming";
import type { Project, ProjectVersion } from "@/types/flowview";

export type DeliveryHopKind =
  | "sender"
  | "relay"
  | "client"
  | "partner"
  | "internal";

export interface DeliveryRouteHop {
  label: string;
  detail?: string;
  isRecipient?: boolean;
  stepRole?: string; // 如 "出稿发起" | "代理转呈" | "最终收件" | "渠道独享" | "内部协同"
  edgeLabel?: string; // 指向当前节点的连接线动作文案，如 "先交代理" | "白标转呈" | "独立直发" | "内部流转"
  kind?: DeliveryHopKind;
  targetVersionId?: string; // 若该节点对应本项目的另一个版本，点击可直接切换
  targetVersionHint?: string; // 如 "切至渠道版" | "看内部版" | "切至对外版"
}

export interface DeliveryEnvelopeInfo {
  hops: DeliveryRouteHop[];
  compactRouteText: string;
  timingNote: string;
  guardrailPills: string[];
  channelHint: string;
}

function extractRecipientAfterDot(versionName: string): string | null {
  const parts = versionName.split("·");
  if (parts.length >= 2) {
    const tail = parts[parts.length - 1].trim();
    if (tail && tail !== "内部") return tail;
  }
  return null;
}

/**
 * 构建当前版本的「收件人人际流转信封头」数据：
 * 既对预置三场景还原真实人物流转链路，也对任意跨行业新建项目动态推导收件路径与防错红线。
 */
/**
 * 为流转管线节点自动挂载「一键直切对应版本」目标，确保所有预置与新建项目通用且永不空跳。
 */
function attachHopVersionTargets(
  project: Project,
  currentVersion: ProjectVersion,
  hops: DeliveryRouteHop[]
): DeliveryRouteHop[] {
  const others = project.versions.filter((v) => v.id !== currentVersion.id);
  if (others.length === 0) return hops;

  return hops.map((hop) => {
    if (hop.isRecipient) return hop;

    if (hop.kind === "relay") {
      const partnerVer =
        others.find(
          (v) =>
            v.role === "partner" &&
            hop.label &&
            v.name.includes(hop.label)
        ) ?? others.find((v) => v.role === "partner");
      if (partnerVer) {
        return {
          ...hop,
          targetVersionId: partnerVer.id,
          targetVersionHint: "切至渠道版",
        };
      }
      return hop;
    }

    if (hop.kind === "sender") {
      if (currentVersion.role !== "internal") {
        const internalVer = others.find((v) => v.role === "internal");
        if (internalVer) {
          return {
            ...hop,
            targetVersionId: internalVer.id,
            targetVersionHint: "看内部版",
          };
        }
      } else {
        const outwardVer =
          others.find((v) => v.role === "client") ??
          others.find((v) => v.role === "partner");
        if (outwardVer) {
          return {
            ...hop,
            targetVersionId: outwardVer.id,
            targetVersionHint:
              outwardVer.role === "client" ? "切至对外版" : "切至渠道版",
          };
        }
      }
    }

    return hop;
  });
}

function buildDeliveryEnvelopeRaw(
  project: Project,
  version: ProjectVersion
): DeliveryEnvelopeInfo {
  const sampleOn = isSampleStampEnabled(version);

  // 场景二（北洄河跨河桥梁水下巡查 CT-26110）精准三方关系
  if (project.id === "ct-26110") {
    if (version.id === "ver-b-client" || version.role === "client") {
      return {
        hops: [
          {
            label: "林可",
            detail: "我方销售出稿",
            stepRole: "出稿发起",
            kind: "sender",
          },
          {
            label: "贺旭",
            detail: "沅砺工程 · 中转",
            stepRole: "代理转呈",
            edgeLabel: "先交代理",
            kind: "relay",
          },
          {
            label: "袁工",
            detail: "澄浦市桥梁养护中心",
            stepRole: "最终收件",
            edgeLabel: "白标转呈",
            kind: "client",
            isRecipient: true,
          },
        ],
        compactRouteText: "贺旭（沅砺工程）➔ 转呈 袁工（澄浦桥管科）",
        timingNote: "周一 17:00 前 · 1 页确认样例",
        guardrailPills: [
          "隐去沧汀品牌",
          "禁带任何报价",
          sampleOn ? "页眉标注「版式确认样页」" : "正式交付稿",
          version.printOrientation === "landscape"
            ? "A4 横向 1 页防缺列"
            : "注意宽表右列防裁切",
        ],
        channelHint: "经代理商转呈终端业主",
      };
    }
    if (version.id === "ver-b-partner" || version.role === "partner") {
      return {
        hops: [
          {
            label: "林可",
            detail: "渠道商务出稿",
            stepRole: "出稿发起",
            kind: "sender",
          },
          {
            label: "贺旭",
            detail: "沅砺工程（自留 · 勿转业主）",
            stepRole: "渠道独享",
            edgeLabel: "独立直发",
            kind: "partner",
            isRecipient: true,
          },
        ],
        compactRouteText: "单独发给 贺旭（沅砺工程 · 勿与袁工样页混发）",
        timingNote: "先报 S2 标准包 · 待晚间补配件",
        guardrailPills: [
          "抬头锁定：沅砺工程",
          "与业主样页物理隔离",
          "待定选配件显式留空",
        ],
        channelHint: "渠道独立设备报价",
      };
    }
    return {
      hops: [
        {
          label: "林可",
          detail: "销售经办",
          stepRole: "信息汇总",
          kind: "sender",
        },
        {
          label: "闫姐 / 销售主管",
          detail: "内部商务拆单核价",
          stepRole: "内部协同",
          edgeLabel: "内部流转",
          kind: "internal",
          isRecipient: true,
        },
      ],
      compactRouteText: "内部协同 ➔ 闫姐（商务拆单核价）& 新商机台账",
      timingNote: "外发前核定单双桥服务差价",
      guardrailPills: [
        "6.8 万两桥拆望桐单桥",
        "差旅成本核算",
        "拆分沅砺自购 S2 新商机",
      ],
      channelHint: "仅限内部商务协同",
    };
  }

  // 场景一（湾屿理工 CT-26107）
  if (project.id === "ct-26107") {
    if (version.role === "client") {
      return {
        hops: [
          {
            label: "林可",
            detail: "我方销售出稿",
            stepRole: "出稿发起",
            kind: "sender",
          },
          {
            label: "周岚老师 / 唐沐",
            detail: "湾屿理工海洋实验室",
            stepRole: "最终收件",
            edgeLabel: "直发课题组",
            kind: "client",
            isRecipient: true,
          },
        ],
        compactRouteText: "直发课题组群 ➔ 周岚老师（负责人）& 唐沐（博士生）",
        timingNote: project.deadline || "2027 春季学期采购立项跟进",
        guardrailPills: [
          "首台单算 · 第二台单列",
          "预留实验室买相机预算",
          "接口以研发核实清单为准",
        ],
        channelHint: "高校课题组直客沟通",
      };
    }
    return {
      hops: [
        {
          label: "林可",
          detail: "销售经办",
          stepRole: "诉求汇总",
          kind: "sender",
        },
        {
          label: "魏巍 / 产研团队",
          detail: "工程固件核查 & 样机排期",
          stepRole: "内部协同",
          edgeLabel: "内部流转",
          kind: "internal",
          isRecipient: true,
        },
      ],
      compactRouteText: "内部协同 ➔ 魏巍（工程团队）& CRM 商机纠偏",
      timingNote: "核实无 OSD 原片与时间戳导出能力",
      guardrailPills: [
        "纠偏 48 万满额填报",
        "查展会机两版固件时间戳",
        "协调学校水池演示排期",
      ],
      channelHint: "仅限内部产研与商务协同",
    };
  }

  // 场景三（砚湖大坝 CT-26114）
  if (project.id === "ct-26114") {
    if (version.role === "client") {
      return {
        hops: [
          {
            label: "林可",
            detail: "我方对接",
            stepRole: "出稿发起",
            kind: "sender",
          },
          {
            label: "邱主任 / 吕师傅",
            detail: "砚湖水库运行中心",
            stepRole: "最终收件",
            edgeLabel: "直发运行中心",
            kind: "client",
            isRecipient: true,
          },
        ],
        compactRouteText: "直发 邱主任 ➔ 分派运行班吕师傅准备资料室旧片",
        timingNote: "明天下午前发出 · 周四交接班免跑现场",
        guardrailPills: [
          "不附公司宣传介绍",
          "严禁提及 16 万口头估算",
          "旧片仅资料室现场查阅",
        ],
        channelHint: "业主现场协同清单",
      };
    }
    if (version.role === "partner") {
      return {
        hops: [
          {
            label: "林可",
            detail: "渠道对接",
            stepRole: "出稿发起",
            kind: "sender",
          },
          {
            label: "贺旭",
            detail: "沅砺工程（渠道初版估算）",
            stepRole: "渠道独享",
            edgeLabel: "独立直发",
            kind: "partner",
            isRecipient: true,
          },
        ],
        compactRouteText: "单独发给 贺旭（沅砺工程 · 周五中午前参考数）",
        timingNote: "周五 12:00 前 · 清理项暂留空",
        guardrailPills: [
          "抬头锁定：沅砺工程",
          "杂物清理缺水深必须留空",
          "同步望桐桥横向 PDF 已修",
        ],
        channelHint: "渠道初版分项估算",
      };
    }
    return {
      hops: [
        {
          label: "林可",
          detail: "销售经办",
          stepRole: "风险汇总",
          kind: "sender",
        },
        {
          label: "研发 / 内部商务",
          detail: "机械爪边界评估 & 16 万纠偏",
          stepRole: "内部协同",
          edgeLabel: "内部流转",
          kind: "internal",
          isRecipient: true,
        },
      ],
      compactRouteText: "内部协同 ➔ 研发（评估夹爪负载）& 商务风控",
      timingNote: "拿到水深与维修框架清单后再锁总价",
      guardrailPills: [
        "核实夹瓶子爪能否清旧网",
        "补齐进水口水深实况",
        "纠偏邱主任未知的 16 万估算",
      ],
      channelHint: "仅限内部产研评估",
    };
  }

  // 通用跨行业项目自适应推导（不绑死任何特定公司）
  const recipient = extractRecipientAfterDot(version.name);
  const isChannelScene = /渠道|代理|转呈|转交|三方/.test(
    `${project.sceneTag} ${version.notes}`
  );
  const pillsFromTags =
    version.tags.length > 0
      ? version.tags.slice(0, 3)
      : version.rules
          .filter((r) => r.enabled)
          .slice(0, 3)
          .map((r) => r.label);

  if (version.role === "client") {
    const hops: DeliveryRouteHop[] = isChannelScene
      ? [
          {
            label: "我方销售",
            detail: "出稿人",
            stepRole: "出稿发起",
            kind: "sender",
          },
          {
            label: "合作方转呈",
            detail: "渠道中转",
            stepRole: "代理转呈",
            edgeLabel: "先交合作方",
            kind: "relay",
          },
          {
            label: recipient || "客户收件人",
            detail: "终端客户",
            stepRole: "最终收件",
            edgeLabel: "白标转呈",
            kind: "client",
            isRecipient: true,
          },
        ]
      : [
          {
            label: "我方销售",
            detail: "出稿人",
            stepRole: "出稿发起",
            kind: "sender",
          },
          {
            label: recipient || "客户收件人",
            detail: "客户对外交付",
            stepRole: "最终收件",
            edgeLabel: "对外直发",
            kind: "client",
            isRecipient: true,
          },
        ];

    return {
      hops,
      compactRouteText: isChannelScene
        ? `经合作方转呈 ➔ ${recipient || "终端客户"}`
        : `直接发送 ➔ ${recipient || "客户收件人"}`,
      timingNote: project.deadline || "对外正式交付前核对",
      guardrailPills:
        pillsFromTags.length > 0
          ? pillsFromTags
          : ["隔离内部底价", "核实承诺边界"],
      channelHint: isChannelScene ? "经渠道转呈终端客户" : "客户对外交付件",
    };
  }

  if (version.role === "partner") {
    const targetName =
      recipient || version.quoteHeader || "合作方对接人";
    return {
      hops: [
        {
          label: "我方商务",
          detail: "渠道报价",
          stepRole: "出稿发起",
          kind: "sender",
        },
        {
          label: targetName,
          detail: "合作方独享 · 勿混发终端客户",
          stepRole: "渠道独享",
          edgeLabel: "独立直发",
          kind: "partner",
          isRecipient: true,
        },
      ],
      compactRouteText: `单独发送 ➔ ${targetName}（合作方沟通口径）`,
      timingNote: project.deadline || "商务报价核对",
      guardrailPills:
        pillsFromTags.length > 0
          ? pillsFromTags
          : ["锁定合作方抬头", "待确认项留空挂起"],
      channelHint: "合作方专属报价/协同",
    };
  }

  return {
    hops: [
      {
        label: "我方销售",
        detail: "记录整理",
        stepRole: "信息汇总",
        kind: "sender",
      },
      {
        label: recipient || "内部产研 / 商务团队",
        detail: "内部协同与核价",
        stepRole: "内部协同",
        edgeLabel: "内部流转",
        kind: "internal",
        isRecipient: true,
      },
    ],
    compactRouteText: `内部流转 ➔ ${recipient || "产研评估与商务核价"}`,
    timingNote: "内部风险与排期对齐",
    guardrailPills:
      pillsFromTags.length > 0
        ? pillsFromTags
        : ["保留真实成本与缺口", "禁止直接外发客户"],
    channelHint: "仅限内部团队可见",
  };
}

export function buildDeliveryEnvelope(
  project: Project,
  version: ProjectVersion
): DeliveryEnvelopeInfo {
  const info = buildDeliveryEnvelopeRaw(project, version);
  return {
    ...info,
    hops: attachHopVersionTargets(project, version, info.hops),
  };
}
