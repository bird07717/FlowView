"use client";

import { AlertTriangle, ShieldAlert, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AuditIssue } from "@/types/flowview";

interface InlineRiskBannerProps {
  issues: AuditIssue[];
  onApplyFix: (issue: AuditIssue) => void;
  onClickSource?: (sourceRef: string) => void;
}

export function InlineRiskBanner({
  issues,
  onApplyFix,
  onClickSource,
}: InlineRiskBannerProps) {
  const active = issues.filter((i) => !i.resolved);
  if (active.length === 0) return null;

  return (
    <div className="mt-2 space-y-1.5">
      {active.map((issue) => {
        const isHigh = issue.severity === "high";
        const isLayout =
          issue.category === "layout_overflow" ||
          issue.suggestedFix === "SWITCH_LANDSCAPE";

        return (
          <div
            key={issue.id}
            className={cn(
              "flex flex-wrap items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11px]",
              isHigh
                ? "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]"
                : "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]"
            )}
          >
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="inline-flex items-center gap-1 font-semibold">
                {isHigh ? (
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
                )}
                {issue.title}
              </span>
              {!isLayout && issue.matchedText ? (
                <span className="max-w-[300px] truncate underline decoration-[#DC2626] decoration-wavy underline-offset-2 opacity-90">
                  「{issue.matchedText}」
                </span>
              ) : null}
              {issue.sourceRef && onClickSource ? (
                <button
                  type="button"
                  onClick={() => onClickSource(issue.sourceRef ?? "")}
                  className="text-[10px] underline opacity-75 hover:opacity-100"
                >
                  溯源
                </button>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => onApplyFix(issue)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors",
                isHigh
                  ? "bg-[#DC2626] text-white hover:bg-[#B91C1C]"
                  : "bg-[#D97706] text-white hover:bg-[#B45309]"
              )}
            >
              <Sparkles className="h-3 w-3" />
              {isLayout ? "一键切 A4 横向" : "一键脱敏替换"}
            </button>
          </div>
        );
      })}
    </div>
  );
}
