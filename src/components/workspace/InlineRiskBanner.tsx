"use client";

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { AuditIssue } from "@/types/flowview";

export interface AppliedFixRecord {
  issueId: string;
  issueTitle: string;
  targetBlockId?: string;
  beforeText: string;
  afterText: string;
}

interface InlineRiskBannerProps {
  issues: AuditIssue[];
  recentFixes?: AppliedFixRecord[];
  onApplyFix: (issue: AuditIssue) => void;
  onUndoFix?: (issueId: string) => void;
  onClickSource?: (sourceRef: string) => void;
}

export function InlineRiskBanner({
  issues,
  recentFixes = [],
  onApplyFix,
  onUndoFix,
  onClickSource,
}: InlineRiskBannerProps) {
  const active = issues.filter((i) => !i.resolved);
  if (active.length === 0 && recentFixes.length === 0) return null;

  return (
    <div className="mt-2.5 space-y-2">
      {/* Unresolved Issues with Inline Red/Green Diff Preview */}
      {active.map((issue) => {
        const isHigh = issue.severity === "high";
        const isLayout =
          issue.category === "layout_overflow" ||
          issue.suggestedFix === "SWITCH_LANDSCAPE";

        return (
          <div
            key={issue.id}
            className={cn(
              "rounded-xl border p-2.5 text-[11.5px] transition-all",
              isHigh
                ? "border-[#FECACA] bg-[#FEF2F2]/70"
                : "border-[#FDE68A] bg-[#FFFBEB]/75"
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5">
                {isHigh ? (
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
                )}
                <span
                  className={cn(
                    "font-semibold",
                    isHigh ? "text-[#991B1B]" : "text-[#92400E]"
                  )}
                >
                  {issue.title}
                </span>

                {issue.sourceRef && onClickSource ? (
                  <button
                    type="button"
                    onClick={() => onClickSource(issue.sourceRef ?? "")}
                    className="text-[10.5px] text-[#2563EB] underline decoration-dotted opacity-85 hover:opacity-100"
                  >
                    查看溯源依据
                  </button>
                ) : null}
              </div>

              <button
                type="button"
                onClick={() => onApplyFix(issue)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1 rounded-lg border bg-white px-2.5 py-1 text-[11px] font-semibold shadow-2xs transition-colors",
                  isHigh
                    ? "border-[#FCA5A5] text-[#DC2626] hover:border-[#DC2626] hover:bg-[#DC2626] hover:text-white"
                    : "border-[#FCD34D] text-[#B45309] hover:border-[#D97706] hover:bg-[#D97706] hover:text-white"
                )}
              >
                <Sparkles className="h-3 w-3" />
                {isLayout ? "切换 A4 横向" : "采纳脱敏改写"}
              </button>
            </div>

            {/* Red/Green Before -> After Diff Preview */}
            {!isLayout && issue.matchedText ? (
              <div className="mt-2 grid grid-cols-1 gap-1.5 rounded-lg border border-[#E2E8F0]/90 bg-white/95 p-2 text-[11px] sm:grid-cols-[1fr_auto_1fr] sm:items-center">
                <div className="rounded-md bg-[#FEF2F2] px-2 py-1 text-[#B91C1C]">
                  <span className="mr-1.5 font-mono text-[10px] font-bold">
                    − 原句
                  </span>
                  <span className="line-through opacity-90">
                    {issue.matchedText}
                  </span>
                </div>
                <ArrowRight className="hidden h-3.5 w-3.5 text-[#94A3B8] sm:block" />
                <div className="rounded-md bg-[#ECFDF5] px-2 py-1 text-[#047857]">
                  <span className="mr-1.5 font-mono text-[10px] font-bold">
                    + 建议
                  </span>
                  <span className="font-medium">
                    {issue.suggestedFix || "（直接剥离该敏感语句）"}
                  </span>
                </div>
              </div>
            ) : null}
          </div>
        );
      })}

      {/* Recently Applied Fixes with 1-Click Undo */}
      {recentFixes.map((rec) => (
        <div
          key={rec.issueId}
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5]/75 px-3 py-1.5 text-[11px] text-[#065F46]"
        >
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
            <span className="font-semibold">已采纳：{rec.issueTitle}</span>
            <span className="hidden max-w-[220px] truncate text-[#64748B] line-through sm:inline">
              {rec.beforeText}
            </span>
            <span className="hidden text-[#059669] sm:inline">
              ➔ {rec.afterText || "已剥离"}
            </span>
          </div>

          {onUndoFix ? (
            <button
              type="button"
              onClick={() => onUndoFix(rec.issueId)}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#A7F3D0] bg-white px-2 py-0.5 text-[10.5px] font-medium text-[#047857] transition-colors hover:bg-[#D1FAE5]"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              撤回改写
            </button>
          ) : null}
        </div>
      ))}
    </div>
  );
}
