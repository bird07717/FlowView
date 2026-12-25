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
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      {active.map((issue) => {
        const isHigh = issue.severity === "high";
        const isLayout =
          issue.category === "layout_overflow" ||
          issue.suggestedFix === "SWITCH_LANDSCAPE";

        return (
          <div
            key={issue.id}
            className={cn(
              "inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border py-0.5 pr-1 pl-2.5 text-[11px]",
              isHigh
                ? "border-[#FECACA] bg-[#FEF2F2]/75 text-[#B91C1C]"
                : "border-[#FDE68A] bg-[#FFFBEB]/80 text-[#92400E]"
            )}
          >
            <span className="inline-flex items-center gap-1 font-medium">
              {isHigh ? (
                <ShieldAlert className="h-3 w-3 shrink-0 text-[#DC2626]" />
              ) : (
                <AlertTriangle className="h-3 w-3 shrink-0 text-[#D97706]" />
              )}
              <span className="truncate">{issue.title}</span>
            </span>

            {issue.sourceRef && onClickSource ? (
              <button
                type="button"
                onClick={() => onClickSource(issue.sourceRef ?? "")}
                className="text-[10px] underline decoration-dotted opacity-70 hover:opacity-100"
              >
                溯源
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => onApplyFix(issue)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1 rounded-full border bg-white px-2 py-0.5 text-[10.5px] font-semibold transition-colors",
                isHigh
                  ? "border-[#FCA5A5] text-[#DC2626] hover:border-[#DC2626] hover:bg-[#DC2626] hover:text-white"
                  : "border-[#FCD34D] text-[#B45309] hover:border-[#D97706] hover:bg-[#D97706] hover:text-white"
              )}
            >
              <Sparkles className="h-2.5 w-2.5" />
              {isLayout ? "切横向" : "一键脱敏"}
            </button>
          </div>
        );
      })}
    </div>
  );
}
