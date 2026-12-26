import type {
  HiddenOpportunity,
  Project,
  ProjectGap,
  ProjectVersion,
} from "@/types/flowview";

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

function formatNaturalDeadlineClause(deadline?: string): string {
  if (!deadline) return "您看下整体格式与口径是否符合预期";
  const clean = deadline.trim();
  const timeMatch = clean.match(
    /((?:今|明|后|本|下)?(?:周[一二三四五六日天]|星期[一二三四五六日天]|明天|后天|\d{1,2}月\d{1,2}日)[^，,。发给提]*?(?:\d{1,2}:\d{2}|上午|中午|下午|晚上)?)/
  );
  if (timeMatch?.[1]) {
    const t = timeMatch[1].replace(/[前\s]+$/, "").trim();
    if (t) return `如方便，麻烦您在${t}前协助核对一下`;
  }
  if (clean.includes("前")) {
    return `如方便，麻烦在${clean.replace(/前.*$/, "前")}协助核对一下`;
  }
  return `如方便，麻烦在${clean}前协助核对一下`;
}

/**
 * 根据当前项目与受众版本实时状态，生成贴合角色身份的伴随发送话术（配 PDF/Word/分享链接发给对方）。
 */
export function buildOutboundCompanionNote(
  project: Project,
  version: ProjectVersion
): {
  recipientBadge: string;
  guardrailNote: string;
  hasUnresolvedRisks: boolean;
  unresolvedCount: number;
  message: string;
} {
  const recipient = extractRecipientTitle(version.name, version.role);
  const unresolvedCount = version.issues.filter((i) => !i.resolved).length;
  const hasUnresolvedRisks = unresolvedCount > 0;
  const riskWarningNote = `正文尚有 ${unresolvedCount} 项风险未处理，建议先在「发前纠错」修复后再外发`;

  if (version.role === "client") {
    const isSample = /样例|样页|示范/.test(version.docTitle);
    const hasVideoIndex = Boolean(version.inspectionRows && version.inspectionRows.length > 0);
    const hasMaskBrand = version.rules.some((r) => r.enabled && r.type === "mask_brand");

    if (project.id === "ct-26107") {
      return {
        recipientBadge: `对外直客 · 发给 ${recipient}`,
        guardrailNote: hasUnresolvedRisks
          ? riskWarningNote
          : "已通过发前核对：按首台标配 + 二台扩展单列口径，无越界承诺",
        hasUnresolvedRisks,
        unresolvedCount,
        message: `${recipient}您好，整理了《${version.docTitle}》供课题组参考。考虑到实验室同期还需统筹外置相机预算，方案已按「首台核心套 + 第二台扩展单列」拆分；水池无叠加原片及固件帧级时间戳示例数据我们核对完毕后第一时间同步唐沐同学。`,
      };
    }

    if (project.id === "ct-26114") {
      return {
        recipientBadge: `对外业主 · 发给 ${recipient}`,
        guardrailNote: hasUnresolvedRisks
          ? riskWarningNote
          : "已通过发前核对：已过滤公司宣传介绍与未核实口头估算金额",
        hasUnresolvedRisks,
        unresolvedCount,
        message: `${recipient}您好，《${version.docTitle}》已整理好（未附多余宣传材料）。单子里列明了入场需现场对照的迎水面旧接缝照片范围与吕师傅对接项，严格遵守资料室档案不外发要求；周四交接班我们不专门打扰，等您定好窗口期我们再配合到场。`,
      };
    }

    const sectionNames = version.sections
      .slice(0, 2)
      .map((s) =>
        s.heading.replace(/^[一二三四五六七八九十\d]+[、.\s]*/, "").trim()
      )
      .filter(Boolean);
    const focusClause =
      sectionNames.length > 0
        ? `重点梳理了「${sectionNames.join("、")}」`
        : "各项核对要点已按最新沟通范围梳理完毕";
    const deadlineClause = formatNaturalDeadlineClause(project.deadline);

    return {
      recipientBadge: `对外白标 · 发给 ${recipient}`,
      guardrailNote: hasUnresolvedRisks
        ? riskWarningNote
        : hasMaskBrand
          ? "已通过发前防错核对：零原厂公司名、零产品型号、零报价外露"
          : "已通过发前防错核对：符合当前收件人审阅边界",
      hasUnresolvedRisks,
      unresolvedCount,
      message: `${recipient}您好，附件是整理好的《${version.docTitle}》${isSample ? "（一页格式核对样例）" : ""}。${hasVideoIndex ? "表内关键记录均已绑定原始录像时间码，方便按秒回溯核查，并采用横向 A4 一页版式方便打印。" : `${focusClause}。`}${deadlineClause}，确认无误后我们即按此标准推进。`,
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
        guardrailNote: hasUnresolvedRisks
          ? riskWarningNote
          : "已与业主白标版物理隔离，切勿将本条报价混发至业主群",
        hasUnresolvedRisks,
        unresolvedCount,
        message:
          pendingItems.length > 0
            ? `${recipient}您好，给贵司单独整理的《${version.docTitle}》${headerLock}发您核对：当前已确认项合计 ${formatRmb(confirmedTotal)}；其中「${pendingItems.map((p) => p.name).join("、")}」按咱们约定先行留空挂起，等现场工况/配件确认后我立刻补入重算。给业主看的那份文件我也已单独拆开，放心转发。`
            : `${recipient}您好，最新《${version.docTitle}》${headerLock}已全部核算完毕，含确认选配项合计 ${formatRmb(confirmedTotal)}（共 ${version.quoteItems.length} 项明细）。本单已与业主审阅版物理隔离，请查收核对。`,
      };
    }

    const sectionNames = version.sections
      .slice(0, 2)
      .map((s) =>
        s.heading.replace(/^[一二三四五六七八九十\d]+[、.\s]*/, "").trim()
      )
      .filter(Boolean);
    const openGaps = project.gaps.filter((g) => !g.resolved);

    return {
      recipientBadge: `渠道协同 · 发给 ${recipient}`,
      guardrailNote: hasUnresolvedRisks
        ? riskWarningNote
        : "渠道伙伴专属沟通口径，已隔离最终业主视角",
      hasUnresolvedRisks,
      unresolvedCount,
      message: `${recipient}您好，《${version.docTitle}》已按最新沟通边界整理完毕${sectionNames.length > 0 ? `（涵盖「${sectionNames.join("、")}」）` : ""}。${openGaps.length > 0 ? `其中 ${openGaps.length} 项待确认事项已显式标注留白，` : ""}已与最终客户版物理拆开，方便贵司内部评估核对。`,
    };
  }

  const openGapCount = project.gaps.filter((g) => !g.resolved).length;
  const boardSummary = version.internalDealBoard?.revisedPlan
    ? `当前重点：${version.internalDealBoard.revisedPlan.slice(0, 36)}${version.internalDealBoard.revisedPlan.length > 36 ? "…" : ""}。`
    : "重点梳理了当前口径边界与待核实跟进要点。";

  return {
    recipientBadge: `内部流转 · 同步 ${recipient}`,
    guardrailNote: hasUnresolvedRisks
      ? riskWarningNote
      : "内部协同口吻：直奔底价核定、排期请示与新商机拆分",
    hasUnresolvedRisks,
    unresolvedCount,
    message: `${recipient}，【${project.code} ${project.name}】最新内部推进单已更新（见《${version.docTitle}》）。${boardSummary}${openGapCount > 0 ? `目前还有 ${openGapCount} 项待确认缺口，` : ""}麻烦帮忙确认一下底价与资源排期，确认后我再对外锁定。`,
  };
}

/**
 * 针对待确认信息缺口（Gap），遵循「对外绝不瞎承诺、对内高效拉协同」原则，自动拟定追问消息。
 * 优先从当前项目原始物料中识别真实干系人称呼；新项目无对应人名时自动使用跨行业通用称呼。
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
  const allMaterialText = project.materials.map((m) => m.content).join("\n");
  const hasYan = allMaterialText.includes("闫姐");
  const hasWei = allMaterialText.includes("魏巍");
  const hasHe = allMaterialText.includes("贺旭") || allMaterialText.includes("贺工");

  if (/闫姐|核定|底价|拆单|差旅|CRM|总预算|人天/.test(t)) {
    const bizName = hasYan ? "闫姐" : "商务负责人";
    const isBridge = hasYan && /望桐|6\.8|单桥/.test(t);
    return {
      targetLabel: `追问商务 · ${bizName}`,
      targetTone: "internal_biz",
      draft: isBridge
        ? `闫姐，【${project.code} ${project.name}】之前 6.8 万是按望桐+南渡两座桥打包口头估的（未含差旅）。现在客户先只看望桐桥单桥样例，咱们只跑望桐一趟的服务费+往返差旅底价按多少掌握？您核定后我再同步渠道贺工。`
        : `${bizName}您好，同步核对下【${project.code} ${project.name}】商务口径：${gap.text}。对外版本我已先按稳妥拆分口径处理，麻烦您确认最终底价与预算口径后再更新回填。`,
    };
  }

  if (/魏巍|研发|产研|技术|固件|接口|时间戳|Python|机械爪|爪子|悬停|ERP|漏检|排期|实测/.test(t)) {
    const rdName = hasWei ? "魏巍" : "研发/技术同事";
    if (hasWei && /固件|时间戳/.test(t)) {
      return {
        targetLabel: "追问产研 · 魏巍",
        targetTone: "internal_rd",
        draft: `阿巍，跟进下湾屿理工课题组那个需求：展会水池那台 S2 前后两版固件，能不能单独导出每帧精确时间戳（CSV/JSON）？我在给周老师的方案里先没敢写死绝对承诺，麻烦查完发我 3~5 行返回报文样例，博士生急着搭 Python 解析脚本。`,
      };
    }
    if (/爪子|机械爪/.test(t)) {
      return {
        targetLabel: `追问产研 · ${rdName}`,
        targetTone: "internal_rd",
        draft: `${rdName}您好，【${project.code} ${project.name}】进水口缠了旧网/杂物，代理商提到展会上演示过的轻型机械爪。想请教下那个夹爪能不能处理水下缠绕杂物、水深边界是多少？没确认前我在报价单里先留空不乱承诺。`,
      };
    }
    return {
      targetLabel: `追问产研 · ${rdName}`,
      targetTone: "internal_rd",
      draft: `${rdName}您好，【${project.code} ${project.name}】有一项技术/排期边界需核实：${gap.text}。对外方案我已先行留白防过度承诺，麻烦评估后同步下准确口径与可执行排期。`,
    };
  }

  if (/贺旭|贺工|渠道|配件|代理|最右列|PDF/.test(t)) {
    const partnerName = hasHe ? "贺工" : "合作伙伴";
    return {
      targetLabel: `追问合作方 · ${partnerName}`,
      targetTone: "external_confirm",
      draft: /配件|选配/.test(t)
        ? `${partnerName}您好，跟您确认下之前提到的选配项具体型号或配置定下来了吗？独立报价单我已留好待补槽位，您一确认我马上补入总价发您。`
        : `${partnerName}您好，关于「${gap.text}」我这边已跟进核对，更新版已做好检查并留好确认空间，方便时请核实反馈。`,
    };
  }

  return {
    targetLabel: "发送核实确认",
    targetTone: "external_confirm",
    draft: `您好，关于【${project.name}】跟您补充确认一下：${gap.text}。为保证方案准确严谨，该项我们暂作留白处理，待您确认具体参数后第一时间更新补齐。`,
  };
}

/**
 * 生成可直接粘贴回填至老 CRM 系统跟进记录栏的《商机纠偏与推进摘要》。
 */
export function buildCrmUpdateSummary(
  project: Project,
  version: ProjectVersion
): string {
  const board = version.internalDealBoard;
  const d = new Date();
  const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  const lines: string[] = [
    `【CRM 项目卡更新摘要 · ${project.code}】`,
    `更新日期：${dateStr}`,
    `项目名称：${project.name}`,
  ];

  if (board) {
    lines.push(`原 CRM 口径：${board.originalBaseline}`);
    lines.push(`建议纠偏为：${board.revisedPlan}`);
    lines.push(`核价/依据：${board.pricingAskNote}`);

    const convertedOpps = board.hiddenOpportunities.filter(
      (o) => o.status === "converted"
    );
    const pendingOpps = board.hiddenOpportunities.filter(
      (o) => o.status === "pending"
    );

    if (convertedOpps.length > 0) {
      lines.push("已拆立独立新商机：");
      for (const opp of convertedOpps) {
        lines.push(
          `  • ${opp.title}（预估：${opp.estimatedValue}${opp.convertedProjectId ? ` · 编号 ${opp.convertedProjectId.toUpperCase()}` : ""}）`
        );
      }
    }
    if (pendingOpps.length > 0) {
      lines.push("待评估潜在商机：");
      for (const opp of pendingOpps) {
        lines.push(`  • ${opp.title}（预估：${opp.estimatedValue}）`);
      }
    }
  }

  const openGaps = project.gaps.filter((g) => !g.resolved);
  if (openGaps.length > 0) {
    lines.push("下一步待确认事项：");
    for (const g of openGaps.slice(0, 4)) {
      lines.push(`  - ${g.text}`);
    }
  }

  return lines.join("\n");
}

/**
 * 将「内部核价/商机拆分」捕获的隐藏商机拆立为首页真实的独立跟进项目。
 */
export function buildProjectFromOpportunity(
  parentProject: Project,
  opp: HiddenOpportunity,
  existingIds: Set<string>
): Project {
  const baseCode = `${parentProject.code}-B`;
  let suffixIdx = 0;
  let candidateId = baseCode.toLowerCase();
  let candidateCode = baseCode;
  while (existingIds.has(candidateId)) {
    suffixIdx += 1;
    const letter = String.fromCharCode(66 + suffixIdx); // C, D, E...
    candidateCode = `${parentProject.code}-${letter}`;
    candidateId = candidateCode.toLowerCase();
  }

  const d = new Date();
  const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

  const isEquipmentPurchase = /购机|自购|第二台|设备|标准包|硬件|系统/.test(opp.title);
  // Dynamically inherit company署名 from parent non-client versions instead of hardcoding a brand
  const brandSource = parentProject.versions.find(
    (v) => v.role !== "client" && v.docHeaderBrand.includes("·")
  );
  const orgPrefix = brandSource
    ? brandSource.docHeaderBrand.split("·")[0].trim()
    : "";
  const partnerBrandHeader = orgPrefix
    ? `${orgPrefix} · 商务合作部`
    : "商务合作部 · 方案草稿";
  const internalBrandHeader = orgPrefix
    ? `${orgPrefix} · 内部商机协同单`
    : "内部商机协同单";

  // Try to inherit reference base price if parent partner version already has one matching
  const parentBaseItem = parentProject.versions
    .find((v) => v.role === "partner" && v.quoteItems?.some((q) => q.unitPrice !== null))
    ?.quoteItems?.find((q) => q.unitPrice !== null);

  return {
    id: candidateId,
    code: candidateCode,
    name: opp.title,
    sceneTag: isEquipmentPurchase ? "衍生商机 · 设备" : "衍生商机 · 跟进",
    deadline: "本周内完成首轮核价与推进",
    updatedAt: stamp,
    activeVersionId: `ver-${candidateId}-partner`,
    statusHighlight: {
      tone: "info",
      text: `源自 ${parentProject.code} 拆分 · 待补齐推进`,
    },
    materials: [
      {
        id: `mat-${candidateId}-origin`,
        type: "crm_card",
        title: `衍生商机来源 · 拆自 ${parentProject.code}`,
        timestamp: stamp,
        content: `来源项目：${parentProject.code} ${parentProject.name}\n商机标题：${opp.title}\n预估价值：${opp.estimatedValue}\n原始依据：${opp.evidence}\n\n注：已从原项目内部推进版一键拆立为独立跟进项目，建议补充客户明确配置与交期后发出正式报价。`,
      },
    ],
    gaps: [
      {
        id: `gap-${candidateId}-1`,
        text: "确认本衍生商机的最终客户抬头、选配清单与期望交付时间",
        sourceRef: `拆立自 ${parentProject.code} · 商机卡片`,
        resolved: false,
      },
    ],
    versions: [
      {
        id: `ver-${candidateId}-partner`,
        name: "对外方案/报价版",
        role: "partner",
        tags: ["衍生商机", "待补配置"],
        notes: `围绕「${opp.title}」生成的独立报价/方案视角；未确认的选配附件先保持留空挂起。`,
        docHeaderBrand: partnerBrandHeader,
        docTitle: `${opp.title} · 初步方案与报价单`,
        docSubtitle: `衍生商机编号 ${candidateCode}（拆自 ${parentProject.code}）`,
        introText: `结合前期项目（${parentProject.name}）沟通线索，现将本项需求独立立项跟进。以下为初步配置与预估参考，选配细节待双方确认后正式锁定。`,
        sections: [
          {
            id: `sec-${candidateId}-1`,
            heading: "一、立项背景与原始依据",
            body: `1. 需求依据：${opp.evidence}\n2. 预估规模：${opp.estimatedValue}\n3. 交付边界：未确认的选配项、定制接口或现场实施排期均需相关团队评估确认，暂不作绝对承诺。`,
          },
        ],
        quoteItems: isEquipmentPurchase
          ? [
              {
                id: `q-${candidateId}-std`,
                name: parentBaseItem?.name || `${opp.title.slice(0, 18)} · 核心基础方案`,
                spec: parentBaseItem?.spec || "基础标准配置（待按最终清单确认）",
                qty: 1,
                unitPrice: parentBaseItem?.unitPrice ?? null,
                pendingNote: parentBaseItem?.unitPrice
                  ? undefined
                  : "⏳ 待核定基础配置单价后补入",
              },
              {
                id: `q-${candidateId}-opt`,
                name: "选配/扩展项（待确认）",
                spec: "需客户确认实际工况或需求后再行补入",
                qty: 1,
                unitPrice: null,
                pendingNote: "⏳ 待确认具体选配需求后补入",
              },
            ]
          : undefined,
        footerNote: `衍生商机 ${candidateCode} · 预估范围：${opp.estimatedValue}`,
        printOrientation: "portrait",
        rules: [
          {
            id: `rule-${candidateId}-pending`,
            label: "待定项显式挂起提醒",
            type: "custom_semantic",
            enabled: true,
            description: "在客户确认具体选配与交期前，不得虚构配件型号与承诺排期。",
            sourceRef: `拆立自 ${parentProject.code}`,
          },
        ],
        issues: [],
      },
      {
        id: `ver-${candidateId}-internal`,
        name: "内部推进版 · 内部",
        role: "internal",
        tags: ["内部可见", "核价跟进"],
        notes: "内部跟踪本衍生商机的预算确认、负责人与排期风险。",
        docHeaderBrand: internalBrandHeader,
        docTitle: `${candidateCode} · 内部跟进与推进要点`,
        docSubtitle: `源自母项目 ${parentProject.code} 拆分`,
        introText: `本商机已从「${parentProject.name}」拆分独立管理，避免与原项目金额混记导致预测失真。`,
        sections: [
          {
            id: `sec-${candidateId}-int-1`,
            heading: "一、近期推进动作",
            body: `1. 对齐买方/代理商采购节奏与预算归属。\n2. 涉及定制接口或选配夹具时提前拉研发评估排期。`,
          },
        ],
        footerNote: `内部编号：${candidateCode}-INT · 来源：${parentProject.code}`,
        printOrientation: "portrait",
        rules: [],
        issues: [],
      },
    ],
    chatHistory: [
      {
        id: `msg-${candidateId}-welcome`,
        role: "assistant",
        intent: "query",
        engine: "local_fallback",
        content: `已从「${parentProject.name}」（${parentProject.code}）拆立独立商机「${opp.title}」，预估规模：${opp.estimatedValue}。您可以继续在这里补充最新沟通记录或完善报价单。`,
        timestamp: `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`,
      },
    ],
  };
}
