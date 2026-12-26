"use client";

import { cn } from "@/lib/utils";

interface SampleEngineeringStampProps {
  className?: string;
  compact?: boolean;
}

/**
 * 克制拟真的斜角工程确认章：[样 例 · 仅供版式确认]
 * 纯 HEX 配色，pointer-events-none 不阻挡底部正文编辑。
 */
export function SampleEngineeringStamp({
  className,
  compact = false,
}: SampleEngineeringStampProps) {
  return (
    <div
      aria-label="工程样例印章：仅供版式确认"
      className={cn(
        "pointer-events-none select-none",
        className
      )}
    >
      <div
        className={cn(
          "-rotate-[7deg] rounded-md border-2 border-[#DC2626]/70 bg-[#FEF2F2]/75 text-center shadow-[0_2px_8px_-3px_rgba(220,38,38,0.22)]",
          compact ? "px-2 py-0.5" : "px-3 py-1"
        )}
      >
        <div
          className={cn(
            "border border-dashed border-[#DC2626]/45 rounded-[3px]",
            compact ? "px-1.5 py-0.5" : "px-2.5 py-1"
          )}
        >
          <div
            className={cn(
              "font-bold tracking-[0.22em] text-[#B91C1C]",
              compact ? "text-[10.5px] leading-tight" : "text-[12.5px] leading-tight"
            )}
          >
            样 例 · SAMPLE
          </div>
          <div
            className={cn(
              "mt-0.5 font-semibold tracking-[0.14em] text-[#DC2626]/90",
              compact ? "text-[8.5px]" : "text-[9.5px]"
            )}
          >
            仅供版式确认
          </div>
        </div>
      </div>
    </div>
  );
}
