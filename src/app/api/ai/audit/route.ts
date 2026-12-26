import { NextResponse } from "next/server";
import { callDeepSeekJson, DEEPSEEK_MODEL, hasServerDeepSeekKey } from "@/lib/deepseek";
import {
  blockTextContains,
  collectVersionBlocks,
  runLocalAudit,
} from "@/lib/local-audit-fallback";
import { checkAndConsumeRateLimit, clampInputText } from "@/lib/rate-limit";
import type { AuditIssue, ProjectVersion, SourceMaterial } from "@/types/flowview";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

interface RawAuditResponse {
  complianceScore?: number;
  summary?: string;
  issues?: Array<{
    severity?: "high" | "medium";
    category?: AuditIssue["category"];
    title?: string;
    reason?: string;
    targetBlockId?: string;
    matchedText?: string;
    suggestedFix?: string;
    sourceRef?: string;
  }>;
}

const AUDIT_SYSTEM_PROMPT = `你是 FlowView 的资深 B2B 商务合规与防串台语义审校引擎。
请严格执行 L1–L3 三层审校，并仅返回一个合法的 JSON 对象（不要输出任何 Markdown 解释文字）。

三层审校要求：
- L1 显性敏感词越界：直接违反白标/脱敏/禁价/抬头锁定规则（如出现原厂品牌名“沧汀”“汐眼”、具体金额“6.8万”“16万”、或“企业简介”）。
- L2 隐性身份/商业底牌泄露（最关键！）：即使没出现品牌名或具体数字，只要语义上暴露了原厂身份或渠道底牌——例如在面向业主的白标版中出现“我们研发部刷过固件”“我司自有产线”“给代理商的结算底价”“按两座桥一起打包折算”“内部核价”等表述——必须判定为 semantic_risk 高危越界！
- L3 客户特定沟通禁忌违背：对照原始物料中客户明确反感/禁止的事项及用户新增的自定义规则（如“南渡桥名字别提”“公司介绍别发了”）。
- L4 未核实承诺 / 产品说明书边界越界（overpromise）：严格对照《汐眼 S2 产品说明书》4 条核心事实边界——
  1. 标准包仅包含主机、控制端、照明和可见光相机，能录像、拍照、回看；
  2. 图像声呐、特定相机、定位附件及定制工具按项目实际需求选配（不得当作标准包默认包含）；
  3. 科研用户申请开发资料时，具体能开放哪些数据须以对应配置的固件接口清单为准（未核实固件前严禁承诺“直接导出每帧精确时间戳”等）；
  4. 借测与现场演示须由工程团队统一排期，定制接口或工具须由研发评估（不得跳过排期承诺“下周直接带样机去”或保证非标清理效果）。

硬性输出约束：
1. 每条 issue 的 matchedText **必须是输入内容块中一字不差的原文字串**，严禁改写或脑补，否则前端无法定位替换。
2. suggestedFix 必须是可直接替换 matchedText 的安全、专业、自然中文表述（若为版式溢出问题则填 "SWITCH_LANDSCAPE"）。
3. 必须返回如下 JSON 结构：
{
  "complianceScore": 0-100之间的整数,
  "summary": "一句简明审校结论",
  "issues": [
    {
      "severity": "high" | "medium",
      "category": "brand_leak" | "price_leak" | "header_mismatch" | "layout_overflow" | "semantic_risk" | "overpromise",
      "title": "短标题（6-14字）",
      "reason": "明确指出违规原因与风险后果",
      "targetBlockId": "对应输入块的 id",
      "matchedText": "输入块中一字不差的原文子串",
      "suggestedFix": "安全替换文案或 SWITCH_LANDSCAPE",
      "sourceRef": "对应原始物料或规则依据"
    }
  ]
}`;

export async function POST(req: Request) {
  let body: { version?: ProjectVersion; materials?: SourceMaterial[] };
  try {
    body = (await req.json()) as {
      version?: ProjectVersion;
      materials?: SourceMaterial[];
    };
  } catch {
    return NextResponse.json({ error: "请求 JSON 格式无效" }, { status: 400 });
  }

  const version = body.version;
  const materials = Array.isArray(body.materials) ? body.materials : [];
  if (!version) {
    return NextResponse.json({ error: "缺少 version 参数" }, { status: 400 });
  }

  const rateLimit = checkAndConsumeRateLimit(req);
  if (!rateLimit.allowed) {
    const fallback = runLocalAudit(version, materials);
    return NextResponse.json(
      {
        engine: "local_fallback",
        model: DEEPSEEK_MODEL,
        rateLimited: true,
        error: rateLimit.reason,
        rateLimit,
        ...fallback,
      },
      { status: 429 }
    );
  }

  if (!hasServerDeepSeekKey()) {
    const fallback = runLocalAudit(version, materials);
    return NextResponse.json({
      engine: "local_fallback",
      model: DEEPSEEK_MODEL,
      rateLimit,
      ...fallback,
    });
  }

  const blocks = collectVersionBlocks(version).map((b) => ({
    id: b.id,
    label: b.label,
    text: clampInputText(b.text, 2000),
  }));
  const activeRules = (version.rules ?? [])
    .filter((r) => r.enabled)
    .map((r) => ({
      label: r.label,
      type: r.type,
      description: r.description,
      sourceRef: r.sourceRef,
    }));
  const materialSummary = materials.slice(0, 8).map((m) => ({
    title: m.title,
    content: clampInputText(m.content, 1000),
  }));

  const userPrompt = JSON.stringify(
    {
      versionName: version.name,
      role: version.role,
      notes: clampInputText(version.notes, 800),
      printOrientation: version.printOrientation,
      hasWideTable: Boolean(
        (version.inspectionRows && version.inspectionRows.length > 0) ||
          (version.genericTable && version.genericTable.columns.length >= 6)
      ),
      activeRules,
      blocks,
      materials: materialSummary,
    },
    null,
    2
  );

  try {
    const raw = await callDeepSeekJson<RawAuditResponse>({
      systemPrompt: AUDIT_SYSTEM_PROMPT,
      userPrompt,
      maxTokens: 4096,
      temperature: 0.15,
    });

    const verifiedIssues: AuditIssue[] = [];
    const seen = new Set<string>();

    for (const item of Array.isArray(raw.issues) ? raw.issues : []) {
      const isLayout =
        item.category === "layout_overflow" ||
        item.suggestedFix === "SWITCH_LANDSCAPE";

      if (isLayout) {
        const hasWideTable = Boolean(
          (version.inspectionRows && version.inspectionRows.length > 0) ||
            (version.genericTable && version.genericTable.columns.length >= 6)
        );
        if (!hasWideTable || version.printOrientation === "landscape") continue;
        const key = "layout_overflow";
        if (seen.has(key)) continue;
        seen.add(key);
        verifiedIssues.push({
          id: `ai-iss-${Date.now().toString(36)}-${verifiedIssues.length}`,
          severity: "medium",
          category: "layout_overflow",
          title: item.title || "A4 竖版宽表将被裁切",
          reason:
            item.reason ||
            "当前包含宽表且处于竖版 A4，建议切换为横向排版防止导出截断。",
          targetBlockId: version.inspectionRows?.length
            ? "inspectionRows"
            : "genericTable",
          matchedText: "当前为竖版 A4（宽表超出安全裁切线）",
          suggestedFix: "SWITCH_LANDSCAPE",
          sourceRef: item.sourceRef || "A4 打印防截断规则",
          resolved: false,
        });
        continue;
      }

      const matchedText = (item.matchedText ?? "").trim();
      const matchedBlockId = blockTextContains(version, matchedText);
      if (!matchedBlockId) continue;

      const dedupeKey = `${matchedBlockId}:${matchedText}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      verifiedIssues.push({
        id: `ai-iss-${Date.now().toString(36)}-${verifiedIssues.length}`,
        severity: item.severity === "medium" ? "medium" : "high",
        category: item.category ?? "semantic_risk",
        title: item.title || "语义合规风险",
        reason: item.reason || "检测到与当前版本约束冲突的内容。",
        targetBlockId: matchedBlockId,
        matchedText,
        suggestedFix: item.suggestedFix ?? "",
        sourceRef: item.sourceRef,
        resolved: false,
      });
    }

    // Ensure wide table overflow warning is always deterministic when portrait
    const hasWideTable = Boolean(
      (version.inspectionRows && version.inspectionRows.length > 0) ||
        (version.genericTable && version.genericTable.columns.length >= 6)
    );
    const hasLayoutRule = activeRules.some((r) => r.type === "layout_a4");
    if (
      hasLayoutRule &&
      hasWideTable &&
      version.printOrientation === "portrait" &&
      !seen.has("layout_overflow")
    ) {
      verifiedIssues.push({
        id: `ai-iss-layout-${Date.now().toString(36)}`,
        severity: "medium",
        category: "layout_overflow",
        title: "A4 竖版打印最右列将被截断",
        reason: "当前包含宽表字段且处于竖版 A4，建议切换为横向排版。",
        targetBlockId: version.inspectionRows?.length
          ? "inspectionRows"
          : "genericTable",
        matchedText: "当前为竖版 A4（宽表超出安全裁切线）",
        suggestedFix: "SWITCH_LANDSCAPE",
        sourceRef: "A4 打印防截断规则",
        resolved: false,
      });
    }

    const score =
      typeof raw.complianceScore === "number"
        ? Math.max(0, Math.min(100, Math.round(raw.complianceScore)))
        : Math.max(
            20,
            100 -
              verifiedIssues.filter((i) => i.severity === "high").length * 22 -
              verifiedIssues.filter((i) => i.severity === "medium").length * 10
          );

    return NextResponse.json({
      engine: "deepseek",
      model: DEEPSEEK_MODEL,
      rateLimit,
      complianceScore: verifiedIssues.length === 0 ? Math.max(score, 95) : score,
      summary:
        raw.summary ||
        (verifiedIssues.length === 0
          ? "DeepSeek 三层语义审校通过，未发现串台或隐性越界风险。"
          : `DeepSeek 检测到 ${verifiedIssues.length} 项风险提示，请逐项处理后再导出。`),
      issues: verifiedIssues,
    });
  } catch (error) {
    console.error("[/api/ai/audit] DeepSeek failed, falling back:", error);
    const fallback = runLocalAudit(version, materials);
    return NextResponse.json({
      engine: "local_fallback",
      model: DEEPSEEK_MODEL,
      rateLimit,
      warning: "DeepSeek 推理异常，已自动切入本地确定性规则引擎。",
      ...fallback,
    });
  }
}
