"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  GitBranch,
  Loader2,
  MessageSquarePlus,
  Shield,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AiStageProgress } from "@/components/ui/ai-stage-progress";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { getRoleMeta } from "@/lib/role-meta";
import { cn } from "@/lib/utils";
import type {
  AppendRippleResult,
  Project,
  ProjectGap,
  ProjectVersion,
  VersionRippleAction,
} from "@/types/flowview";

interface AppendMaterialModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: Project;
  initialText?: string;
  targetGap?: ProjectGap | null;
  autoAnalyze?: boolean;
  autoAnalyzeNonce?: number;
  onApplyRipple: (rawText: string, result: AppendRippleResult) => void;
}

interface PatchFieldDiff {
  fieldLabel: string;
  beforeText: string;
  afterText: string;
}

function truncateExcerpt(text: string, maxLen = 78): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized) return "（空）";
  return normalized.length > maxLen
    ? `${normalized.slice(0, maxLen)}…`
    : normalized;
}

function summarizePatchDiffs(
  currentVersion: ProjectVersion | undefined,
  dispatch: VersionRippleAction
): PatchFieldDiff[] {
  if (!currentVersion || !dispatch.impacted) return [];
  const diffs: PatchFieldDiff[] = [];
  const patch = dispatch.patch;

  if (patch) {
    if (
      typeof patch.docHeaderBrand === "string" &&
      patch.docHeaderBrand !== currentVersion.docHeaderBrand
    ) {
      diffs.push({
        fieldLabel: "页眉标识",
        beforeText: truncateExcerpt(currentVersion.docHeaderBrand),
        afterText: truncateExcerpt(patch.docHeaderBrand),
      });
    }

    if (
      typeof patch.introText === "string" &&
      patch.introText !== currentVersion.introText
    ) {
      diffs.push({
        fieldLabel: "导语说明",
        beforeText: truncateExcerpt(currentVersion.introText),
        afterText: truncateExcerpt(patch.introText),
      });
    }

    if (Array.isArray(patch.sections) && patch.sections.length > 0) {
      const oldSecMap = new Map(currentVersion.sections.map((s) => [s.id, s]));
      for (const nextSec of patch.sections) {
        const prevSec = oldSecMap.get(nextSec.id);
        if (!prevSec) {
          diffs.push({
            fieldLabel: `新增章节「${nextSec.heading}」`,
            beforeText: "无此章节",
            afterText: truncateExcerpt(nextSec.body),
          });
        } else if (
          prevSec.body !== nextSec.body ||
          prevSec.heading !== nextSec.heading
        ) {
          const addedPart =
            nextSec.body.startsWith(prevSec.body) &&
            nextSec.body.length > prevSec.body.length
              ? nextSec.body.slice(prevSec.body.length).trim()
              : nextSec.body;
          diffs.push({
            fieldLabel: `章节「${nextSec.heading}」`,
            beforeText: truncateExcerpt(prevSec.body),
            afterText: truncateExcerpt(addedPart),
          });
        }
      }
    }

    if (patch.genericTable) {
      const prevRows = currentVersion.genericTable?.rows.length ?? 0;
      const nextRows = patch.genericTable.rows.length;
      diffs.push({
        fieldLabel: `表格「${patch.genericTable.title}」`,
        beforeText: currentVersion.genericTable
          ? `原 ${prevRows} 行明细`
          : "无表格",
        afterText: `更新为 ${nextRows} 行数据（${patch.genericTable.columns.length} 列）`,
      });
    }

    if (Array.isArray(patch.quoteItems)) {
      const prevPending = (currentVersion.quoteItems ?? []).filter(
        (q) => q.unitPrice === null
      ).length;
      const nextPending = patch.quoteItems.filter(
        (q) => q.unitPrice === null
      ).length;
      const nextTotal = patch.quoteItems.reduce(
        (sum, q) => sum + (q.unitPrice !== null ? q.unitPrice * q.qty : 0),
        0
      );
      diffs.push({
        fieldLabel: "分项报价单",
        beforeText: `原 ${currentVersion.quoteItems?.length ?? 0} 项（${prevPending} 项待确认）`,
        afterText: `更新为 ${patch.quoteItems.length} 项（已定合计 ¥${nextTotal.toLocaleString("zh-CN")}，${nextPending} 项待定）`,
      });
    }

    if (patch.internalDealBoard) {
      diffs.push({
        fieldLabel: "内部核价与商机看板",
        beforeText: truncateExcerpt(
          currentVersion.internalDealBoard?.revisedPlan ?? ""
        ),
        afterText: truncateExcerpt(patch.internalDealBoard.revisedPlan),
      });
    }

    if (
      patch.printOrientation &&
      patch.printOrientation !== currentVersion.printOrientation
    ) {
      diffs.push({
        fieldLabel: "A4 打印版式",
        beforeText:
          currentVersion.printOrientation === "portrait" ? "A4 纵向" : "A4 横向",
        afterText:
          patch.printOrientation === "landscape"
            ? "A4 横向防截断"
            : "A4 纵向",
      });
    }

    if (
      typeof patch.footerNote === "string" &&
      patch.footerNote !== currentVersion.footerNote
    ) {
      diffs.push({
        fieldLabel: "页脚备注",
        beforeText: truncateExcerpt(currentVersion.footerNote),
        afterText: truncateExcerpt(patch.footerNote),
      });
    }
  }

  for (const r of dispatch.newRules) {
    diffs.push({
      fieldLabel: "新增防越界规则",
      beforeText: "未配置该禁忌检查",
      afterText: `+ ${r.label}`,
    });
  }

  return diffs;
}

interface SimulatedIncomingMessage {
  id: string;
  sender: string;
  channel: "wechat" | "internal";
  timeBadge: string;
  headline: string;
  text: string;
}

function getQuickExamplesForProject(
  project: Project
): SimulatedIncomingMessage[] {
  if (project.id === "ct-26107") {
    return [
      {
        id: "sim-a-1",
        sender: "魏巍 · 工程研发",
        channel: "internal",
        timeBadge: "12/16 17:40 内部回信",
        headline: "核实 v2.4 固件可导时间戳 CSV · 双机硬同步禁写死交期",
        text: "研发刚确认展会机升级 v2.4 固件后可独立导出每帧 UTC 时间戳 CSV；但双机硬同步线还需定制评估，发给周岚老师课题组的方案里千万别提“保证下月交付双机硬同步”。",
      },
      {
        id: "sim-a-2",
        sender: "唐沐 · 湾屿理工博士生",
        channel: "wechat",
        timeBadge: "12/16 19:05 微信消息",
        headline: "补充波浪扰动实验用途与 Python 返回字段要求",
        text: "唐沐补充：水池实验主要用于波浪扰动下目标追踪，Python 接口返回示例需包含 frame_id、utc_ms 和 depth_m 三个字段。",
      },
    ];
  }
  if (project.id === "ct-26114") {
    return [
      {
        id: "sim-c-1",
        sender: "吕师傅 & 研发协同",
        channel: "wechat",
        timeBadge: "12/23 10:20 现场同步",
        headline: "确认进水口水深 6.5m 缠绕渔网 · 轻型夹爪禁承诺清网",
        text: "现场补充确认：进水口水深约 6.5 米，缠绕物为废弃尼龙渔网；研发反馈展会轻型夹爪夹不动渔网，给邱主任的协同单里别提能顺带清理渔网，给贺工的清理项继续保持留空待特种工装核价。",
      },
      {
        id: "sim-c-2",
        sender: "贺旭 · 沅砺工程",
        channel: "wechat",
        timeBadge: "12/23 11:05 微信消息",
        headline: "补充多列宽表需改 A4 横向排版防打印丢列",
        text: "补充反馈：上次那种多列宽表竖版打印出来最右边一列没了，后续含宽表版本统一调整为 A4 横向排版。",
      },
    ];
  }
  if (project.id === "ct-26110") {
    return [
      {
        id: "sim-b-1",
        sender: "贺旭 · 沅砺工程",
        channel: "wechat",
        timeBadge: "12/18 20:15 晚间微信",
        headline: "干活师傅确认增配定位信标 (+1.5万) · 业主页禁提南渡桥",
        text: "刚确认一线作业人员需求：选配确定加一个「水下定位信标附件」（按目录价 1.5 万算进沅砺那份渠道报价里）。另外周一给袁工看的那页样例里，千万别提“南渡桥”三个字，中心这次只批了望桐桥专项经费。",
      },
      {
        id: "sim-b-2",
        sender: "闫姐 · 商务 & 贺旭反馈",
        channel: "internal",
        timeBadge: "12/19 09:30 内部核价",
        headline: "闫姐核定单跑望桐桥底价 3.8 万 · 修复 7 号墩表打印缺右列",
        text: "望桐 7 号墩那张表打印出来最右边一列被裁掉了，需调成横向完整容纳；另外闫姐刚核完单跑望桐桥服务含往返差旅内部底价按 3.8 万掌握（仅内部留底，别放对外版本里）。",
      },
    ];
  }

  const openGap = project.gaps.find((g) => !g.resolved);
  const clientVer = project.versions.find((v) => v.role === "client");
  const partnerVer = project.versions.find((v) => v.role === "partner");
  const internalVer = project.versions.find((v) => v.role === "internal");

  const suggestions: SimulatedIncomingMessage[] = [];
  if (openGap) {
    suggestions.push({
      id: "sim-gen-1",
      sender: "项目对接最新反馈",
      channel: "wechat",
      timeBadge: "刚刚 · 沟通进展",
      headline: `回填待确认事项：${openGap.text.slice(0, 22)}${openGap.text.length > 22 ? "…" : ""}`,
      text: `最新沟通已确认「${openGap.text}」：具体参数待双方最终书面核对；${clientVer ? `发给「${clientVer.name}」的版本里请先保持审慎口径勿写死绝对承诺` : "对外版本保持审慎表述"}${internalVer ? `，请同步记录到「${internalVer.name}」跟进。` : "。"}`,
    });
  } else {
    suggestions.push({
      id: "sim-gen-1",
      sender: "产研技术评估回执",
      channel: "internal",
      timeBadge: "刚刚 · 内部同步",
      headline: "确认标准版优先交付，定制项需评估排期",
      text: `技术团队刚反馈：核心功能按标准版先交付，定制项仍需评估工期；${clientVer ? `在「${clientVer.name}」中补充分阶段说明，勿提前承诺未定交付日期。` : "请同步更新至各受众版本。"}`,
    });
  }

  suggestions.push({
    id: "sim-gen-2",
    sender: "内部商务核价同步",
    channel: "internal",
    timeBadge: "刚刚 · 商务确认",
    headline: partnerVer
      ? "选配项核定参考价 2 万（仅入合作方版，严禁外露）"
      : "内部实施成本底价留底 + 客户要求先看一页摘要",
    text: partnerVer
      ? `商务刚确认选配项参考价 2 万元（写入「${partnerVer.name}」待复核，严禁泄露至业主对外版）；另外对外沟通中请勿提及未确认的二期总预算。`
      : "内部复核补充：本项目实施成本底价仅限内部留底，严禁出现在给客户的版本里；并补充记录客户希望下周先看一页核心摘要。",
  });

  return suggestions;
}

export function AppendMaterialModal({
  open,
  onOpenChange,
  project,
  initialText,
  targetGap,
  autoAnalyze = false,
  autoAnalyzeNonce,
  onApplyRipple,
}: AppendMaterialModalProps) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AppendRippleResult | null>(null);
  const [selectedVersions, setSelectedVersions] = useState<
    Record<string, boolean>
  >({});
  const [expandedDiffIds, setExpandedDiffIds] = useState<
    Record<string, boolean>
  >({});
  const autoTriggeredNonceRef = useRef<number | null>(null);

  const examples = getQuickExamplesForProject(project);

  const handleAnalyze = useCallback(
    async (overrideText?: string) => {
      const effectiveText = (overrideText ?? text).trim();
      if (!effectiveText) {
        toast.warning("请先输入或粘贴需要追加的补充内容");
        return;
      }
      setLoading(true);
      setResult(null);
      const analysisInput = targetGap
        ? `【回填核销待确认项：${targetGap.text}】\n${effectiveText}`
        : effectiveText;

      try {
        const res = await fetch("/api/ai/parse", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "append",
            appendedText: analysisInput,
            project,
          }),
        });
        const data = (await res.json()) as Partial<AppendRippleResult> & {
          rateLimited?: boolean;
          error?: string;
        };
        if (data.rateLimited && data.error) {
          toast.warning(data.error);
        }

        const dispatches = Array.isArray(data.versionDispatches)
          ? data.versionDispatches
          : [];
        const resolvedSet = new Set(
          Array.isArray(data.resolvedGapIds) ? data.resolvedGapIds : []
        );
        if (targetGap) {
          resolvedSet.add(targetGap.id);
        }

        const nextResult: AppendRippleResult = {
          engine: data.engine ?? "local_fallback",
          summary: data.summary ?? "已完成各版本同步更新方案规划。",
          newGaps: Array.isArray(data.newGaps) ? data.newGaps : [],
          resolvedGapIds: Array.from(resolvedSet),
          versionDispatches: dispatches,
        };
        setResult(nextResult);

        const initChecked: Record<string, boolean> = {};
        const initExpanded: Record<string, boolean> = {};
        dispatches.forEach((d) => {
          initChecked[d.versionId] = d.impacted;
          initExpanded[d.versionId] = d.impacted;
        });
        setSelectedVersions(initChecked);
        setExpandedDiffIds(initExpanded);
      } catch {
        toast.error("新进展解析请求失败，请重试");
      } finally {
        setLoading(false);
      }
    },
    [text, targetGap, project]
  );

  useEffect(() => {
    if (!open) return;
    const trimmedInit = initialText?.trim() ?? "";
    if (trimmedInit) {
      setText(trimmedInit);
    } else if (targetGap) {
      setText("");
    }
    setResult(null);

    if (autoAnalyze && trimmedInit) {
      const nonceKey = autoAnalyzeNonce ?? 0;
      if (autoTriggeredNonceRef.current !== nonceKey) {
        autoTriggeredNonceRef.current = nonceKey;
        void handleAnalyze(trimmedInit);
      }
    }
  }, [open, initialText, targetGap, autoAnalyze, autoAnalyzeNonce, handleAnalyze]);

  const handleConfirmDispatch = () => {
    if (!result) return;
    const filteredDispatches = result.versionDispatches.map((d) => {
      const keep = d.impacted && selectedVersions[d.versionId] !== false;
      if (keep) return d;
      return {
        ...d,
        impacted: false,
        actionBadge: d.impacted ? "已按勾选跳过" : d.actionBadge,
        changeSummary: d.impacted
          ? "您已手动取消勾选此版本，本次不改写该视角文稿。"
          : d.changeSummary,
        newRules: [],
        patch: undefined,
      };
    });

    const resolvedSet = new Set(result.resolvedGapIds);
    if (targetGap) resolvedSet.add(targetGap.id);

    const finalResult: AppendRippleResult = {
      ...result,
      resolvedGapIds: Array.from(resolvedSet),
      versionDispatches: filteredDispatches,
    };

    const recordedContent = targetGap
      ? `【答复待办：${targetGap.text}】\n${text.trim()}`
      : text.trim();

    onApplyRipple(recordedContent, finalResult);
    const impactedCount = filteredDispatches.filter((d) => d.impacted).length;
    setText("");
    setResult(null);
    onOpenChange(false);
    toast.success(
      impactedCount > 0
        ? `已完成联动分发：同步更新 ${impactedCount} 个版本${resolvedSet.size > 0 ? `并核销 ${resolvedSet.size} 项待办` : ""}`
        : resolvedSet.size > 0
          ? `已归档答复并核销 ${resolvedSet.size} 项待办`
          : "已将补充内容归档至项目原始物料库"
    );
  };

  const checkedImpactCount =
    result?.versionDispatches.filter(
      (d) => d.impacted && selectedVersions[d.versionId] !== false
    ).length ?? 0;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!loading) onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-[680px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[16px] font-semibold text-[#0F172A]">
            <GitBranch className="h-4.5 w-4.5 text-[#2563EB]" />
            {targetGap
              ? "填答复并同步更新各版本"
              : "补充新进展 · 同步更新各版本"}
          </DialogTitle>
          <DialogDescription className="text-[12px] text-[#64748B]">
            输入新收到的补充要求、客户反馈或内部确认结果，AI 将识别各受众权限边界，生成
            <strong>「一处输入 ➔ 多视角按权限分流更新」</strong>路线图。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3.5 py-1">
          {targetGap ? (
            <div className="flex items-start gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5]/75 px-3 py-2 text-[12px] text-[#065F46]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
              <div className="min-w-0 flex-1">
                <div className="font-semibold">正在回填核销待确认事项</div>
                <p className="mt-0.5 text-[11.5px] leading-snug text-[#047857]">
                  「{targetGap.text}」
                </p>
              </div>
            </div>
          ) : null}

          {/* Step 1: User Manual Input */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <label className="text-[12px] font-semibold text-[#334155]">
                {targetGap ? "1. 填写核实结果或补充答复" : "1. 输入补充信息或变更要求"}
              </label>
              <span className="text-[11px] text-[#94A3B8]">
                支持自由输入沟通要点、价格确认或新禁忌
              </span>
            </div>

            <Textarea
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (result) setResult(null);
              }}
              rows={3}
              placeholder={
                targetGap
                  ? "请输入已核实的具体答案（如确认价格、技术边界或交期结论），分发后将自动勾选完成该待办并改写对应版本..."
                  : "请输入需要追加的最新进展、补充报价、内部核定结论或某受众版本的禁提要求..."
              }
              className="text-[12.5px] leading-relaxed md:text-[12.5px]"
            />

            {!targetGap ? (
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <MessageSquarePlus className="h-3.5 w-3.5 text-[#2563EB]" />
                    模拟按跟进时间线收到新消息（点击载入）：
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {examples.map((ex) => {
                    const isSelected = text.trim() === ex.text.trim();
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => {
                          setText(ex.text);
                          setResult(null);
                        }}
                        className={cn(
                          "flex cursor-pointer flex-col items-start gap-1 rounded-xl border p-2.5 text-left transition-all",
                          isSelected
                            ? "border-[#2563EB] bg-[#EFF6FF] ring-1 ring-[#93C5FD]"
                            : "border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#93C5FD] hover:bg-white"
                        )}
                      >
                        <div className="flex w-full items-center justify-between gap-1.5">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F172A]">
                            <span
                              className={cn(
                                "inline-block h-1.5 w-1.5 rounded-full",
                                ex.channel === "wechat"
                                  ? "bg-[#10B981]"
                                  : "bg-[#2563EB]"
                              )}
                            />
                            {ex.sender}
                          </span>
                          <span className="font-mono-tabular rounded bg-white px-1.5 py-0.2 text-[10px] text-[#64748B] ring-1 ring-[#E2E8F0]">
                            {ex.timeBadge}
                          </span>
                        </div>
                        <p className="line-clamp-2 text-[11px] leading-snug text-[#475569]">
                          {ex.headline}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>

          {/* Multi-stage progress while analyzing cross-view dispatch */}
          <AiStageProgress
            active={loading}
            stages={[
              "提取最新进展要点与待办核销线索...",
              "评估客户 / 合作方 / 内部版本隔离边界...",
              "生成改前改后字段对比与分发路线图...",
            ]}
          />

          {/* Step 2: Visual Cross-View Dispatch Roadmap */}
          {result ? (
            <div className="space-y-3 rounded-2xl border border-[#BFDBFE] bg-gradient-to-b from-[#EFF6FF]/80 via-white to-[#F8FAFC] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DBEAFE] pb-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#2563EB] text-white">
                    <GitBranch className="h-3 w-3" />
                  </span>
                  <span className="text-[13px] font-bold text-[#0F172A]">
                    2. 各版本按权限同步更新清单（勾选确认改动范围）
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  {result.resolvedGapIds.length > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-0.5 text-[10.5px] font-semibold text-[#047857]">
                      <CheckCircle2 className="h-3 w-3" />
                      核销 {result.resolvedGapIds.length} 项待办
                    </span>
                  ) : null}

                  {result.engine === "deepseek" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[10.5px] font-semibold text-[#1D4ED8]">
                      <Zap className="h-2.5 w-2.5" />
                      DeepSeek Flash 路由
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFFBEB] px-2 py-0.5 text-[10.5px] font-semibold text-[#B45309]">
                      <Shield className="h-2.5 w-2.5" />
                      本地规则路由
                    </span>
                  )}
                </div>
              </div>

              <p className="text-[12px] leading-relaxed text-[#334155]">
                {result.summary}
              </p>

              {/* Visual Flow Spine -> Version Branch Cards */}
              <div className="relative ml-2.5 space-y-2.5 border-l-2 border-[#93C5FD] pl-4">
                {result.versionDispatches.map((dispatch) => {
                  const meta = getRoleMeta(dispatch.role);
                  const currentVer = project.versions.find(
                    (v) => v.id === dispatch.versionId
                  );
                  const diffs = summarizePatchDiffs(currentVer, dispatch);
                  const isChecked =
                    dispatch.impacted &&
                    selectedVersions[dispatch.versionId] !== false;
                  const isDiffExpanded = Boolean(
                    expandedDiffIds[dispatch.versionId]
                  );

                  return (
                    <div key={dispatch.versionId} className="relative">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "absolute top-4 -left-[21px] h-2.5 w-2.5 rounded-full border-2 border-white",
                          isChecked
                            ? "bg-[#2563EB] ring-2 ring-[#BFDBFE]"
                            : "bg-[#CBD5E1]"
                        )}
                      />

                      <div
                        className={cn(
                          "rounded-xl border p-3 transition-all",
                          isChecked
                            ? "border-[#93C5FD] bg-white shadow-2xs"
                            : "border-[#E2E8F0] bg-[#F8FAFC]/80 opacity-80"
                        )}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {dispatch.impacted ? (
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) =>
                                  setSelectedVersions((prev) => ({
                                    ...prev,
                                    [dispatch.versionId]: e.target.checked,
                                  }))
                                }
                                aria-label={`同步更新 ${dispatch.versionName}`}
                                className="h-4 w-4 cursor-pointer rounded accent-[#2563EB]"
                              />
                            ) : null}
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold",
                                meta.bgColor,
                                meta.textColor,
                                meta.borderColor
                              )}
                            >
                              <span
                                className={cn(
                                  "h-1.5 w-1.5 rounded-full",
                                  meta.dotColor
                                )}
                              />
                              {meta.shortLabel}
                            </span>
                            <ArrowRight className="h-3 w-3 text-[#94A3B8]" />
                            <span className="text-[12.5px] font-semibold text-[#0F172A]">
                              {dispatch.versionName}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {dispatch.impacted && diffs.length > 0 ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedDiffIds((prev) => ({
                                    ...prev,
                                    [dispatch.versionId]:
                                      !prev[dispatch.versionId],
                                  }))
                                }
                                className="inline-flex items-center gap-0.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[10.5px] font-medium text-[#475569] hover:border-[#BFDBFE] hover:text-[#1D4ED8]"
                              >
                                {isDiffExpanded ? "收起对比" : `改前/改后 (${diffs.length})`}
                                {isDiffExpanded ? (
                                  <ChevronUp className="h-3 w-3" />
                                ) : (
                                  <ChevronDown className="h-3 w-3" />
                                )}
                              </button>
                            ) : null}
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold",
                                isChecked
                                  ? "bg-[#EFF6FF] text-[#1D4ED8] ring-1 ring-[#BFDBFE]"
                                  : "bg-[#F1F5F9] text-[#64748B]"
                              )}
                            >
                              {isChecked ? (
                                <Sparkles className="h-2.5 w-2.5 text-[#2563EB]" />
                              ) : (
                                <ShieldCheck className="h-3 w-3 text-[#059669]" />
                              )}
                              {dispatch.impacted && !isChecked
                                ? "已取消勾选"
                                : dispatch.actionBadge}
                            </span>
                          </div>
                        </div>

                        <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#475569]">
                          {dispatch.changeSummary}
                        </p>

                        {/* Before vs After Field Diff Preview */}
                        {dispatch.impacted &&
                        isDiffExpanded &&
                        diffs.length > 0 ? (
                          <div className="mt-2.5 space-y-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-[11px]">
                            {diffs.map((diff, idx) => (
                              <div key={idx} className="space-y-1">
                                <div className="font-semibold text-[#334155]">
                                  {diff.fieldLabel}
                                </div>
                                <div className="rounded bg-[#FEF2F2] px-2 py-1 text-[#B91C1C]">
                                  <span className="mr-1 font-mono font-bold">
                                    −
                                  </span>
                                  <span className="line-through">
                                    {diff.beforeText}
                                  </span>
                                </div>
                                <div className="rounded bg-[#ECFDF5] px-2 py-1 font-medium text-[#047857]">
                                  <span className="mr-1 font-mono font-bold">
                                    +
                                  </span>
                                  <span>{diff.afterText}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => onOpenChange(false)}
          >
            取消
          </Button>

          {result ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loading}
                onClick={() => void handleAnalyze()}
                className="text-[12px]"
              >
                重新解析路线
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleConfirmDispatch}
                className="gap-1.5 bg-gradient-to-r from-[#2563EB] to-[#4F46E5] text-white shadow-xs hover:opacity-95"
              >
                <Sparkles className="h-3.5 w-3.5" />
                一键联动分发
                {checkedImpactCount > 0
                  ? `（更新 ${checkedImpactCount} 个视角）`
                  : result.resolvedGapIds.length > 0
                    ? "（归档并核销待办）"
                    : "（仅归档记录）"}
              </Button>
            </>
          ) : (
            <Button
              type="button"
              size="sm"
              disabled={loading || !text.trim()}
              onClick={() => void handleAnalyze()}
              className="gap-1.5 bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <MessageSquarePlus className="h-3.5 w-3.5" />
              )}
              {loading ? "正在分析各版本更新范围..." : "生成各版本更新预览"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
