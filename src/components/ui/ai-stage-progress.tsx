"use client";

import { useEffect, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface AiStageProgressProps {
  active: boolean;
  stages: string[];
  intervalMs?: number;
  compact?: boolean;
  className?: string;
}

export function AiStageProgress({
  active,
  stages,
  intervalMs = 1500,
  compact = false,
  className,
}: AiStageProgressProps) {
  const [stageIdx, setStageIdx] = useState(0);

  useEffect(() => {
    if (!active) {
      setStageIdx(0);
      return;
    }
    setStageIdx(0);
    if (stages.length <= 1) return;

    const timer = window.setInterval(() => {
      setStageIdx((prev) => (prev < stages.length - 1 ? prev + 1 : prev));
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [active, stages.length, intervalMs]);

  if (!active || stages.length === 0) return null;

  const pct = Math.round(((stageIdx + 1) / stages.length) * 92);
  const currentLabel = stages[stageIdx] ?? stages[0];

  return (
    <div
      className={cn(
        "flowview-tab-enter rounded-xl border border-[#BFDBFE] bg-gradient-to-r from-[#EFF6FF] via-white to-[#EEF2FF] text-[#1E40AF]",
        compact ? "px-3 py-2" : "px-3.5 py-2.5",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="relative flex h-4 w-4 shrink-0 items-center justify-center">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2563EB]" />
          </span>
          <span
            className={cn(
              "truncate font-medium",
              compact ? "text-[11.5px]" : "text-[12px]"
            )}
          >
            {currentLabel}
          </span>
        </div>
        <span className="font-mono-tabular inline-flex shrink-0 items-center gap-1 rounded-full bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-[#2563EB]">
          <Sparkles className="h-2.5 w-2.5" />
          {stageIdx + 1}/{stages.length}
        </span>
      </div>

      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#DBEAFE]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#6366F1] transition-all duration-700"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
