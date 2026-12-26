"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Link2, ShieldAlert, X } from "lucide-react";
import type { Project } from "@/types/flowview";

interface CrossProjectAlertBarProps {
  projects: Project[];
}

export function CrossProjectAlertBar({ projects }: CrossProjectAlertBarProps) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  const bridgeProject = projects.find((p) => p.id === "ct-26110");
  const damProject = projects.find((p) => p.id === "ct-26114");

  const hasBridgeOverflow = Boolean(
    bridgeProject?.versions.some((v) =>
      v.issues.some((i) => !i.resolved && i.category === "layout_overflow")
    )
  );
  const crossGap = damProject?.gaps.find(
    (g) => !g.resolved && g.linkedProjectId === "ct-26110"
  );

  // Priority 1: Original CT-26114 -> CT-26110 cross-project print overflow clue
  if (bridgeProject && crossGap && hasBridgeOverflow) {
    return (
      <div className="flowview-glass-panel flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#C7D2FE]/90 bg-[#EEF2FF]/70 px-4 py-2.5 text-[12px] text-[#312E81]">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#4F46E5] px-2 py-0.5 text-[10.5px] font-semibold text-white">
            <Link2 className="h-3 w-3" />
            跨项目提醒
          </span>
          <span className="truncate font-medium">
            贺旭在「砚湖水库」沟通中提到：望桐桥 7 号墩 PDF 打印最右列被裁切，请调为横向后再发。
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/workspace/ct-26110?version=ver-b-client&locate=inspectionRows&printCheck=1"
            className="inline-flex items-center gap-1 rounded-lg bg-[#4F46E5] px-3 py-1 text-[11.5px] font-semibold text-white shadow-2xs transition-colors hover:bg-[#4338CA]"
          >
            立即去望桐桥修复
            <ArrowRight className="h-3 w-3" />
          </Link>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="收起跨项目提醒"
            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[#6366F1] transition-colors hover:bg-white/70 hover:text-[#312E81]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }

  // Fallback: concise summary of remaining high-risk drafts across projects
  const riskyProjects = projects.filter((p) =>
    p.versions.some((v) =>
      v.issues.some((i) => !i.resolved && i.severity === "high")
    )
  );
  if (riskyProjects.length === 0) return null;

  const firstRisk = riskyProjects[0];
  const totalHigh = riskyProjects.reduce(
    (sum, p) =>
      sum +
      p.versions.reduce(
        (vSum, v) =>
          vSum +
          v.issues.filter((i) => !i.resolved && i.severity === "high").length,
        0
      ),
    0
  );

  return (
    <div className="flowview-glass-panel flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#FECACA]/85 bg-[#FEF2F2]/70 px-4 py-2.5 text-[12px] text-[#991B1B]">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#DC2626] px-2 py-0.5 text-[10.5px] font-semibold text-white">
          <ShieldAlert className="h-3 w-3" />
          发前待办
        </span>
        <span className="truncate font-medium">
          当前共有 {riskyProjects.length} 个项目、{totalHigh} 处发前风险待处理，建议优先核对「{firstRisk.name}」。
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Link
          href={`/workspace/${firstRisk.id}`}
          className="inline-flex items-center gap-1 rounded-lg border border-[#FCA5A5] bg-white px-3 py-1 text-[11.5px] font-semibold text-[#DC2626] transition-colors hover:bg-[#DC2626] hover:text-white"
        >
          去处理
          <ArrowRight className="h-3 w-3" />
        </Link>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="收起提醒"
          className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[#DC2626]/70 transition-colors hover:bg-white/70 hover:text-[#991B1B]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
