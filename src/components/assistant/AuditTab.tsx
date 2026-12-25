"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  Loader2,
  Paperclip,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { AuditIssue, Project, ProjectVersion } from "@/types/flowview";

interface AuditTabProps {
  project: Project;
  version: ProjectVersion;
  isAuditing: boolean;
  complianceScore: number | null;
  lastSummary: string | null;
  onRunAudit: () => void;
  onLocateIssue: (blockId?: string) => void;
  onApplyFix: (issue: AuditIssue) => void;
  onApplyAllFixes: () => void;
  onToggleGap: (gapId: string) => void;
  onOpenSource: (sourceRef?: string) => void;
}

export function AuditTab({
  project,
  version,
  isAuditing,
  complianceScore,
  lastSummary,
  onRunAudit,
  onLocateIssue,
  onApplyFix,
  onApplyAllFixes,
  onToggleGap,
  onOpenSource,
}: AuditTabProps) {
  const unresolvedIssues = version.issues.filter((i) => !i.resolved);
  const highCount = unresolvedIssues.filter((i) => i.severity === "high").length;
  const medCount = unresolvedIssues.length - highCount;

  const displayScore =
    complianceScore ??
    Math.max(20, 100 - highCount * 22 - medCount * 10);

  const openGaps = project.gaps.filter((g) => !g.resolved);
  const pendingOpps =
    project.versions
      .flatMap((v) => v.internalDealBoard?.hiddenOpportunities ?? [])
      .filter((o) => o.status === "pending");

  return (
    <div className="space-y-4">
      {/* Compliance score bar + re-audit trigger */}
      <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
        <div className="flex items-center justify-between text-[12px]">
          <span className="font-semibold text-[#0F172A]">当前版本合规评分</span>
          <span
            className={cn(
              "font-mono-tabular text-[15px] font-bold",
              displayScore >= 90
                ? "text-[#059669]"
                : displayScore >= 65
                  ? "text-[#D97706]"
                  : "text-[#DC2626]"
            )}
          >
            {displayScore} / 100
          </span>
        </div>

        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-500",
              displayScore >= 90
                ? "bg-[#059669]"
                : displayScore >= 65
                  ? "bg-[#D97706]"
                  : "bg-[#DC2626]"
            )}
            style={{ width: `${displayScore}%` }}
          />
        </div>

        {lastSummary ? (
          <p className="mt-2 text-[11px] leading-relaxed text-[#475569]">
            {lastSummary}
          </p>
        ) : null}

        <div className="mt-2.5 flex items-center gap-2">
          <Button
            type="button"
            size="xs"
            disabled={isAuditing}
            onClick={onRunAudit}
            className="h-7 flex-1 gap-1.5 bg-[#0F172A] text-[11px] font-medium text-white hover:bg-[#1E293B]"
          >
            {isAuditing ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <RefreshCw className="h-3 w-3" />
            )}
            {isAuditing ? "三层语义审校中..." : "重新 DeepSeek 语义审校"}
          </Button>
          {unresolvedIssues.length > 0 ? (
            <Button
              type="button"
              size="xs"
              onClick={onApplyAllFixes}
              className="h-7 shrink-0 gap-1 bg-[#2563EB] text-[11px] font-medium text-white hover:bg-[#1D4ED8]"
            >
              <Sparkles className="h-3 w-3" />
              全修
            </Button>
          ) : null}
        </div>
      </div>

      {/* Issues list */}
      <div className="space-y-2.5">
        {unresolvedIssues.length === 0 ? (
          <div className="flex items-start gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-[12px] text-[#047857]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <div className="font-semibold">未检测到串台或越界风险</div>
              <p className="mt-0.5 text-[11px] opacity-90">
                可尝试在左侧输入一句隐晦原厂表述（如“我们研发部刷过固件”），再点击上方重新语义审校测试 L2 识别能力。
              </p>
            </div>
          </div>
        ) : (
          unresolvedIssues.map((iss) => {
            const isHigh = iss.severity === "high";
            const isLayout =
              iss.category === "layout_overflow" ||
              iss.suggestedFix === "SWITCH_LANDSCAPE";

            return (
              <div
                key={iss.id}
                className={cn(
                  "rounded-xl border p-3 text-[12px] transition-all",
                  isHigh
                    ? "border-[#FECACA] bg-[#FEF2F2]"
                    : "border-[#FDE68A] bg-[#FFFBEB]"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={cn(
                      "flex items-center gap-1.5 font-semibold",
                      isHigh ? "text-[#DC2626]" : "text-[#B45309]"
                    )}
                  >
                    {isHigh ? (
                      <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>{iss.title}</span>
                  </div>
                  <span className="shrink-0 rounded bg-white/80 px-1.5 py-0.5 text-[9px] font-semibold text-[#64748B]">
                    {iss.category === "semantic_risk"
                      ? "L2语义"
                      : isLayout
                        ? "版式"
                        : "L1红线"}
                  </span>
                </div>

                <p className="mt-1.5 text-[11px] leading-relaxed text-[#475569]">
                  {iss.reason}
                </p>

                {iss.sourceRef ? (
                  <button
                    type="button"
                    onClick={() => onOpenSource(iss.sourceRef)}
                    className="mt-1.5 inline-flex max-w-full items-center gap-1 truncate text-left text-[10px] font-medium text-[#2563EB] hover:underline"
                  >
                    <Paperclip className="h-2.5 w-2.5 shrink-0" />
                    <span className="truncate">溯源：{iss.sourceRef}</span>
                  </button>
                ) : null}

                <div className="mt-2.5 flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => onLocateIssue(iss.targetBlockId)}
                    className="h-6 bg-white text-[11px] text-[#334155]"
                  >
                    定位画布
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    onClick={() => onApplyFix(iss)}
                    className={cn(
                      "h-6 gap-1 text-[11px] text-white",
                      isHigh
                        ? "bg-[#DC2626] hover:bg-[#B91C1C]"
                        : "bg-[#D97706] hover:bg-[#B45309]"
                    )}
                  >
                    <Sparkles className="h-3 w-3" />
                    {isLayout ? "一键切横向" : "一键AI脱敏"}
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Gaps & Hidden Opportunities */}
      {(project.gaps.length > 0 || pendingOpps.length > 0) ? (
        <div className="space-y-2 border-t border-[#E2E8F0] pt-3">
          <div className="flex items-center justify-between text-[12px] font-semibold text-[#0F172A]">
            <span className="inline-flex items-center gap-1.5">
              <Lightbulb className="h-3.5 w-3.5 text-[#D97706]" />
              缺口与隐藏商机 ({openGaps.length + pendingOpps.length})
            </span>
          </div>

          {pendingOpps.map((opp) => (
            <div
              key={opp.id}
              className="rounded-lg border border-[#DDD6FE] bg-[#F5F3FF] px-3 py-2 text-[11px]"
            >
              <div className="font-semibold text-[#5B21B6]">
                💡 隐藏商机：{opp.title}
              </div>
              <div className="mt-0.5 text-[#6D28D9]">
                预估：{opp.estimatedValue}（切换「内部推进版」可拆立）
              </div>
            </div>
          ))}

          <div className="space-y-1.5">
            {project.gaps.map((gap) => (
              <label
                key={gap.id}
                className={cn(
                  "flex cursor-pointer items-start gap-2 rounded-lg border px-2.5 py-2 text-[11px] leading-snug transition-colors",
                  gap.resolved
                    ? "border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8] line-through"
                    : "border-[#FDE68A] bg-[#FFFBEB]/60 text-[#475569] hover:bg-[#FFFBEB]"
                )}
              >
                <input
                  type="checkbox"
                  checked={gap.resolved}
                  onChange={() => onToggleGap(gap.id)}
                  className="mt-0.5 h-3.5 w-3.5 rounded accent-[#059669]"
                />
                <span className="flex-1">{gap.text}</span>
              </label>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
