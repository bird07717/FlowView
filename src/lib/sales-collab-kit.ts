import type { Project, ProjectGap, ProjectVersion } from "@/types/flowview";

function extractRecipientTitle(versionName: string, role: ProjectVersion["role"]): string {
  const afterDot = versionName.split("·")[1]?.trim();
  if (afterDot) return afterDot;
  if (role === "client") return "您";
  if (role === "partner") return "合作伙伴";
  return "各位同事";
}

function formatRmb(amount: number): string {
  return `¥${amount.toLocaleString("zh-CN")}`;
}

/**
 * 根据当前项目与受众版本实时状态，生成「零串台、贴合角色身份」的伴随发送话术（配 PDF/Word/分享链接发给对方）。
 */
export function buildOutboundCompanionNote(
  project: Project,
  version: ProjectVersion
): {
  recipientBadge: string;
  guardrailNote: string;
  message: string;
} {
  const recipient = extractRecipientTitle(version.name, version.role);

  if (version.role === "client") {
    const isSample = /样例|样页|示范/.test(version.docTitle);
    const hasVideoIndex = Boolean(version.inspectionRows && version.inspectionRows.length > 0);
    const hasMaskBrand = version.rules.some((r) => r.enabled && r.type === "mask_brand");

    if (project.id === "ct-26107") {
      return {
        recipientBadge: `对外直客 · 发给 ${recipient}`,
        guardrailNote: "已按首台标配 + 二台扩展单列口径生成，不夸大未核实固件能力",
        message: `${recipient}您好，整理了《${version.docTitle}》供课题组参考。考虑到实验室同期还需统筹外置相机预算，方案已按「首台核心套 + 第二台扩展单列」拆分；水池无叠加原片及固件帧级时间戳示例数据我们核对完毕后第一时间同步唐沐同学。`,
      };
    }

    if (project.id === "ct-26114") {
      return {
        recipientBadge: `对外业主 · 发给 ${recipient}`,
        guardrailNote: "极简实用口径：已过滤公司宣传介绍与代理方口头估算金额",
        message: `${recipient}您好，《${version.docTitle}》已整理好（未附多余宣传材料）。单子里列明了入场需现场对照的迎水面旧接缝照片范围与吕师傅对接项，严格遵守资料室档案不外发要求；周四交接班我们不专门打扰，等您定好窗口期我们再配合到场。`,
      };
    }

    return {
      recipientBadge: `对外白标 · 发给 ${recipient}`,
      guardrailNote: hasMaskBrand
        ? "已通过白标防串台校验：零原厂公司名、零产品型号、零报价金额"
        : "已按业主审阅边界过滤内部核价信息",
      message: `${recipient}您好，附件是整理好的《${version.docTitle}》${isSample ? "（当前为一页格式核对样例）" : ""}。${hasVideoIndex ? "表内每处墩位记录均已绑定原始录像时间码，方便汇报时按秒回溯核查，且已调整为横向防截断版式方便直接打印。" : "各项核对要点已按最新沟通范围梳理完毕。"}您看下这种归档格式是否符合要求，确认无误后我们按此标准推进。`,
    };
  }

  if (version.role === "partner") {
    if (version.quoteItems && version.quoteItems.length > 0) {
      const confirmedTotal = version.quoteItems.reduce(
        (sum, item) =>
          sum + (item.unitPrice !== null ? item.unitPrice * item.qty : 0),
        0
      );
      const pendingItems = version.quoteItems.filter((q) => q.unitPrice === null);
      const headerLock = version.quoteHeader
        ? `（抬头已锁定：${version.quoteHeader}）`
        : "";

      return {
        recipientBadge: `渠道专供 · 单独发给 ${recipient}`,
        guardrailNote: "已与业主白标版物理隔离，切勿将本条报价混发至业主群",
        message:
          pendingItems.length > 0
            ? `${recipient}您好，给贵司单独整理的《${version.docTitle}》${headerLock}发您核对：当前已确认项合计 ${formatRmb(confirmedTotal)}；其中「${pendingItems.map((p) => p.name).join("、")}」按咱们约定先行留空挂起，等现场工况/配件确认后我立刻补入重算。给业主看的那份脱敏文件我也已单独拆开，放心转发。`
            : `${recipient}您好，最新《${version.docTitle}》${headerLock}已全部核算完毕，含确认选配项合计 ${formatRmb(confirmedTotal)}（共 ${version.quoteItems.length} 项明细）。本单已与业主审阅版物理隔离，请查收核对。`,
      };
    }

    return {
      recipientBadge: `渠道协同 · 发给 ${recipient}`,
      guardrailNote: "渠道伙伴专属沟通口径，已隔离最终业主视角",
      message: `${recipient}您好，《${version.docTitle}》已按最新沟通边界整理完毕，待确认项均已显式标注留白，方便贵司内部评估核对。`,
    };
  }

  return {
    recipientBadge: `内部流转 · 同步 ${recipient}`,
    guardrailNote: "内部协同口吻：直奔底价核定、排期请示与新商机拆分",
    message: `${recipient}，【${project.code} ${project.name}】最新内部推进单已更新（见《${version.docTitle}》）。重点梳理了当前核价口径差异与新捕获的延伸商机，麻烦帮忙确认一下待核定底价与资源排期，确认后我再对外锁定正式报价。`,
  };
}

/**
 * 针对待确认信息缺口（Gap），遵循「对外绝不瞎承诺、对内高效拉协同」原则，自动拟定追问消息。
 */
export function buildGapFollowUpDraft(
  project: Project,
  gap: ProjectGap
): {
  targetLabel: string;
  targetTone: "internal_biz" | "internal_rd" | "external_confirm";
  draft: string;
} {
  const t = `${gap.text} ${gap.sourceRef}`;

  if (/闫姐|单桥|核定|48\s*万|CRM|差旅|底价|拆单/.test(t)) {
    const isBridge = /望桐|6\.8|单桥/.test(t);
    return {
      targetLabel: "追问商务 · 闫姐",
      targetTone: "internal_biz",
      draft: isBridge
        ? `闫姐，【${project.code} ${project.name}】之前 6.8 万是按望桐+南渡两座桥打包口头估的（未含差旅）。现在客户先只看望桐桥单桥样例，咱们只跑望桐一趟的服务费+往返差旅底价按多少掌握？您核定后我再同步渠道贺工。`
        : `闫姐，同步核对下【${project.code} ${project.name}】商务口径：${gap.text}。我先把对外报价按分阶段拆分稳住客户，内部 CRM 预测金额建议同步下调纠偏。`,
    };
  }

  if (/魏巍|研发|固件|时间戳|Python|机械爪|爪子|悬停|工程/.test(t)) {
    if (/固件|时间戳/.test(t)) {
      return {
        targetLabel: "追问产研 · 魏巍",
        targetTone: "internal_rd",
        draft: `阿巍，跟进下湾屿理工课题组那个需求：展会水池那台 S2 前后两版固件，能不能单独导出每帧精确时间戳（CSV/JSON）？我在给周老师的方案里先没敢写死绝对承诺，麻烦查完发我 3~5 行返回报文样例，博士生急着搭 Python 解析脚本。`,
      };
    }
    if (/爪子|机械爪/.test(t)) {
      return {
        targetLabel: "追问产研 · 研发工程组",
        targetTone: "internal_rd",
        draft: `研发同事好，【${project.code} ${project.name}】水库进水口缠了旧网/杂物，代理商提到咱们展会上演示过的“夹瓶子轻型机械爪”。想请教下那个夹爪能不能处理水下缠绕杂物、水深边界是多少？没确认前我在报价单里先留空不乱承诺。`,
      };
    }
    return {
      targetLabel: "追问产研 · 技术评估",
      targetTone: "internal_rd",
      draft: `研发同事好，【${project.name}】有一项技术边界需核实：${gap.text}。对外文档我已先行留白防过度承诺，麻烦评估后同步下准确口径。`,
    };
  }

  if (/贺旭|贺工|配件|最右列|PDF/.test(t)) {
    return {
      targetLabel: "追问渠道 · 贺旭",
      targetTone: "external_confirm",
      draft: /配件/.test(t)
        ? `贺工，跟您确认下：工程部现场师傅那边提到的 S2 选配附件定下来具体哪款了吗？给沅砺的独立报价单我已留好待补槽位，您一确认型号我马上补入总价发您。`
        : `贺工，关于「${gap.text}」我这边已跟进处理，望桐桥一页样例已标好「样例」并做好横向防截断检查，随时可发您审阅。`,
    };
  }

  return {
    targetLabel: "发送核实确认",
    targetTone: "external_confirm",
    draft: `您好，关于【${project.name}】跟您补充确认一下：${gap.text}。为保证方案准确严谨，该项我们暂作留白处理，待您确认具体参数后第一时间更新补齐。`,
  };
}
