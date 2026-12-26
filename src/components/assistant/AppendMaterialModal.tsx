"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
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
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { getRoleMeta } from "@/lib/role-meta";
import { cn } from "@/lib/utils";
import type { AppendRippleResult, Project } from "@/types/flowview";

interface AppendMaterialModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: Project;
  initialText?: string;
  onApplyRipple: (rawText: string, result: AppendRippleResult) => void;
}

function getQuickExamplesForProject(
  project: Project
): { label: string; text: string }[] {
  if (project.id === "ct-26107") {
    return [
      {
        label: "示例 1：研发核实固件时间戳 + 禁写死双机交期",
        text: "研发刚确认展会机升级 v2.4 固件后可独立导出每帧 UTC 时间戳 CSV；但双机硬同步线还需定制评估，发给周岚老师课题组的方案里千万别提“保证下月交付双机硬同步”。",
      },
      {
        label: "示例 2：博士生补充实验用途与接口字段要求",
        text: "唐沐补充：水池实验主要用于波浪扰动下目标追踪，Python 接口返回示例需包含 frame_id、utc_ms 和 depth_m 三个字段。",
      },
    ];
  }
  if (project.id === "ct-26114") {
    return [
      {
        label: "示例 1：确认水深 6.5m 渔网工况 + 禁承诺机械爪清网",
        text: "现场补充确认：进水口水深约 6.5 米，缠绕物为废弃尼龙渔网；研发反馈展会轻型夹爪夹不动渔网，给邱主任的协同单里别提能顺带清理渔网，给贺工的清理项继续保持留空待特种工装核价。",
      },
      {
        label: "示例 2：反馈宽表打印丢列需改横向排版",
        text: "补充反馈：上次那种多列宽表竖版打印出来最右边一列没了，后续含宽表版本统一调整为 A4 横向防截断排版。",
      },
    ];
  }
  if (project.id === "ct-26110") {
    return [
      {
        label: "示例 1：确认配件 1.5 万补入渠道价 + 业主页禁提南渡桥",
        text: "刚确认一线作业人员需求：选配确定加一个「水下定位信标附件」（按目录价 1.5 万算进沅砺那份渠道报价里）。另外周一给袁工看的那页样例里，千万别提“南渡桥”三个字，中心这次只批了望桐桥专项经费。",
      },
      {
        label: "示例 2：反馈宽表打印丢列 + 内部核定单桥底价 3.8 万",
        text: "望桐 7 号墩那张表打印出来最右边一列被裁掉了，需调成横向防截断；另外闫姐刚核完单跑望桐桥服务含往返差旅内部底价按 3.8 万掌握（仅内部留底，别放对外版本里）。",
      },
    ];
  }

  // Generic dynamic suggestions for ANY new user/company project
  const openGap = project.gaps.find((g) => !g.resolved);
  const clientVer = project.versions.find((v) => v.role === "client");
  const partnerVer = project.versions.find((v) => v.role === "partner");
  const internalVer = project.versions.find((v) => v.role === "internal");

  const suggestions: { label: string; text: string }[] = [];
  if (openGap) {
    suggestions.push({
      label: `补充待确认项：${openGap.text.slice(0, 16)}${openGap.text.length > 16 ? "…" : ""}`,
      text: `最新沟通已确认「${openGap.text}」：具体参数待双方最终书面核对；${clientVer ? `发给「${clientVer.name}」的版本里请先保持审慎口径勿写死绝对承诺` : "对外版本保持审慎表述"}${internalVer ? `，请同步记录到「${internalVer.name}」跟进。` : "。"}`,
    });
  } else {
    suggestions.push({
      label: "补充最新技术/交付边界确认",
      text: `技术团队刚反馈：核心功能按标准版先交付，定制项仍需评估工期；${clientVer ? `在「${clientVer.name}」中补充分阶段说明，勿提前承诺未定交付日期。` : "请同步更新至各受众版本。"}`,
    });
  }

  suggestions.push({
    label: partnerVer
      ? "补充报价变更与内部底价（自动隔离对外版）"
      : "补充内部核价结论与新增禁提红线",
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
  onApplyRipple,
}: AppendMaterialModalProps) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AppendRippleResult | null>(null);

  useEffect(() => {
    if (open && initialText && initialText.trim()) {
      setText(initialText.trim());
      setResult(null);
    }
  }, [open, initialText]);

  const examples = getQuickExamplesForProject(project);

  const handleAnalyze = async () => {
    if (!text.trim()) {
      toast.warning("请先输入或粘贴需要追加的补充内容");
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/ai/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "append",
          appendedText: text.trim(),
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
      setResult({
        engine: data.engine ?? "local_fallback",
        summary: data.summary ?? "已完成跨视角分发路线规划。",
        newGaps: Array.isArray(data.newGaps) ? data.newGaps : [],
        resolvedGapIds: Array.isArray(data.resolvedGapIds)
          ? data.resolvedGapIds
          : [],
        versionDispatches: Array.isArray(data.versionDispatches)
          ? data.versionDispatches
          : [],
      });
    } catch {
      toast.error("跨视角解析请求失败，请重试");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmDispatch = () => {
    if (!result) return;
    onApplyRipple(text.trim(), result);
    const impactedCount = result.versionDispatches.filter(
      (d) => d.impacted
    ).length;
    setText("");
    setResult(null);
    onOpenChange(false);
    toast.success(
      impactedCount > 0
        ? `已完成跨视角联动分发：同步更新 ${impactedCount} 个受众版本并归档物料`
        : "已将补充内容归档至项目原始物料库"
    );
  };

  const impactedCount =
    result?.versionDispatches.filter((d) => d.impacted).length ?? 0;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!loading) onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-[660px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[16px] font-semibold text-[#0F172A]">
            <GitBranch className="h-4.5 w-4.5 text-[#2563EB]" />
            补充新进展 · 同步更新各版本
          </DialogTitle>
          <DialogDescription className="text-[12px] text-[#64748B]">
            输入新收到的补充要求、客户反馈或内部确认结果，AI 将识别各受众权限边界，生成
            <strong>「一处输入 ➔ 多视角按权限分流更新」</strong>路线图。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3.5 py-1">
          {/* Step 1: User Manual Input */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <label className="text-[12px] font-semibold text-[#334155]">
                1. 输入补充信息或变更要求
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
              placeholder="请输入需要追加的最新进展、补充报价、内部核定结论或某受众版本的禁提要求..."
              className="text-[12.5px] leading-relaxed"
            />

            {/* Optional quick fill test inputs */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-[#94A3B8]">填入测试输入：</span>
              {examples.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => {
                    setText(ex.text);
                    setResult(null);
                  }}
                  className="rounded-full border border-[#DBEAFE] bg-[#EFF6FF]/75 px-2.5 py-0.5 text-[11px] font-medium text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE]"
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>

          {/* Step 2: Visual Cross-View Dispatch Roadmap */}
          {result ? (
            <div className="space-y-3 rounded-2xl border border-[#BFDBFE] bg-gradient-to-b from-[#EFF6FF]/80 via-white to-[#F8FAFC] p-4">
              {/* Roadmap Header Node */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DBEAFE] pb-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#2563EB] text-white">
                    <GitBranch className="h-3 w-3" />
                  </span>
                  <span className="text-[13px] font-bold text-[#0F172A]">
                    2. 跨视角联动分发路线图
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  {result.resolvedGapIds.length > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-0.5 text-[10.5px] font-semibold text-[#047857]">
                      <CheckCircle2 className="h-3 w-3" />
                      核销 {result.resolvedGapIds.length} 项缺口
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
                  return (
                    <div key={dispatch.versionId} className="relative">
                      {/* Horizontal branch connector dot */}
                      <span
                        aria-hidden="true"
                        className={cn(
                          "absolute top-4 -left-[21px] h-2.5 w-2.5 rounded-full border-2 border-white",
                          dispatch.impacted
                            ? "bg-[#2563EB] ring-2 ring-[#BFDBFE]"
                            : "bg-[#CBD5E1]"
                        )}
                      />

                      <div
                        className={cn(
                          "rounded-xl border p-3 transition-all",
                          dispatch.impacted
                            ? "border-[#93C5FD] bg-white shadow-2xs"
                            : "border-[#E2E8F0] bg-[#F8FAFC]/80 opacity-85"
                        )}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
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

                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold",
                              dispatch.impacted
                                ? "bg-[#EFF6FF] text-[#1D4ED8] ring-1 ring-[#BFDBFE]"
                                : "bg-[#F1F5F9] text-[#64748B]"
                            )}
                          >
                            {dispatch.impacted ? (
                              <Sparkles className="h-2.5 w-2.5 text-[#2563EB]" />
                            ) : (
                              <ShieldCheck className="h-3 w-3 text-[#059669]" />
                            )}
                            {dispatch.actionBadge}
                          </span>
                        </div>

                        <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#475569]">
                          {dispatch.changeSummary}
                        </p>

                        {dispatch.newRules.length > 0 ? (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {dispatch.newRules.map((rule) => (
                              <span
                                key={rule.id}
                                className="inline-flex items-center gap-1 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-[10.5px] font-medium text-[#B91C1C]"
                              >
                                + 红线规则：{rule.label}
                              </span>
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
                {impactedCount > 0 ? `（更新 ${impactedCount} 个视角）` : ""}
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
              {loading ? "正在规划多视角分发路线..." : "生成跨视角分发路线图"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
