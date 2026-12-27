"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Lightbulb,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AutoResizeTextarea } from "@/components/workspace/AutoResizeTextarea";
import { buildCrmUpdateSummary } from "@/lib/domain/sales-collab-kit";
import { cn } from "@/lib/utils";
import type {
  HiddenOpportunity,
  Project,
  ProjectVersion,
} from "@/types/flowview";

interface InternalDealBlockProps {
  project?: Project;
  version?: ProjectVersion;
  board: NonNullable<ProjectVersion["internalDealBoard"]>;
  readOnly?: boolean;
  onChangeBoard?: (
    board: NonNullable<ProjectVersion["internalDealBoard"]>
  ) => void;
  onUpdateOpportunity?: (
    oppId: string,
    status: HiddenOpportunity["status"]
  ) => void;
  onConvertOpportunity?: (oppId: string) => string | null;
}

export function InternalDealBlock({
  project,
  version,
  board,
  readOnly = false,
  onChangeBoard,
  onUpdateOpportunity,
  onConvertOpportunity,
}: InternalDealBlockProps) {
  const [copiedCrm, setCopiedCrm] = useState(false);

  const handleCopyCrmSummary = async () => {
    if (!project || !version) return;
    const summary = buildCrmUpdateSummary(project, version);
    try {
      await navigator.clipboard.writeText(summary);
      setCopiedCrm(true);
      toast.success("已复制《CRM 项目卡更新摘要》，可直接粘贴回填老系统");
      window.setTimeout(() => setCopiedCrm(false), 1800);
    } catch {
      toast.error("复制失败，请检查剪贴板权限");
    }
  };

  return (
    <div className="space-y-4 rounded-xl border border-[#DDD6FE] bg-[#F5F3FF]/70 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-[13px] font-semibold text-[#5B21B6]">
            内部核价变动对比
          </h3>
          <span className="rounded-full bg-[#EDE9FE] px-2 py-0.5 text-[10px] font-semibold text-[#6D28D9]">
            仅限内部可见
          </span>
        </div>

        {!readOnly && project && version ? (
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => void handleCopyCrmSummary()}
            className="h-7 gap-1 border-[#C4B5FD] bg-white px-2.5 text-[11px] font-semibold text-[#5B21B6] hover:bg-[#EDE9FE]"
          >
            {copiedCrm ? (
              <Check className="h-3 w-3 text-[#059669]" />
            ) : (
              <ClipboardCopy className="h-3 w-3" />
            )}
            {copiedCrm ? "已复制摘要" : "复制 CRM 更新摘要"}
          </Button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-3">
          <div className="mb-1 text-[11px] font-semibold text-[#64748B]">
            原商机 / CRM 基线
          </div>
          {readOnly ? (
            <p className="text-[12px] leading-relaxed text-[#334155]">
              {board.originalBaseline}
            </p>
          ) : (
            <AutoResizeTextarea
              value={board.originalBaseline}
              onChange={(v) =>
                onChangeBoard?.({ ...board, originalBaseline: v })
              }
              minRows={2}
              className="text-[12px] leading-relaxed text-[#334155]"
            />
          )}
        </div>

        <div className="rounded-lg border border-[#C4B5FD] bg-white p-3">
          <div className="mb-1 text-[11px] font-semibold text-[#6D28D9]">
            现场新诉求 / 核价纠偏计划
          </div>
          {readOnly ? (
            <p className="text-[12px] leading-relaxed text-[#0F172A]">
              {board.revisedPlan}
            </p>
          ) : (
            <AutoResizeTextarea
              value={board.revisedPlan}
              onChange={(v) => onChangeBoard?.({ ...board, revisedPlan: v })}
              minRows={2}
              className="text-[12px] leading-relaxed text-[#0F172A]"
            />
          )}
        </div>
      </div>

      <div className="rounded-lg bg-white/70 px-3 py-2 text-[11px] text-[#5B21B6]">
        {board.pricingAskNote}
      </div>

      {board.hiddenOpportunities.length > 0 ? (
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#4C1D95]">
            <Lightbulb className="h-4 w-4 text-[#D97706]" />
            AI 捕获的隐藏延伸商机（{board.hiddenOpportunities.length}）
          </div>

          {board.hiddenOpportunities.map((opp) => (
            <div
              key={opp.id}
              className={cn(
                "rounded-xl border bg-white p-3.5 transition-all",
                opp.status === "converted"
                  ? "border-[#A7F3D0] bg-[#ECFDF5]/60"
                  : opp.status === "dismissed"
                    ? "border-[#E2E8F0] opacity-60"
                    : "border-[#FDE68A]"
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[13px] font-semibold text-[#0F172A]">
                      {opp.title}
                    </span>
                    <span className="font-mono-tabular rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-semibold text-[#B45309]">
                      {opp.estimatedValue}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">
                    依据：{opp.evidence}
                  </p>
                </div>

                {!readOnly ? (
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {opp.status === "converted" ? (
                      <>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-semibold text-[#059669]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          已拆立独立商机
                        </span>
                        {opp.convertedProjectId ? (
                          <Link
                            href={`/workspace/${opp.convertedProjectId}`}
                            className="inline-flex items-center gap-1 rounded-full border border-[#A7F3D0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#047857] transition-colors hover:bg-[#059669] hover:text-white"
                          >
                            前往新商机工作台
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        ) : null}
                      </>
                    ) : (
                      <>
                        <Button
                          type="button"
                          size="xs"
                          onClick={() => {
                            if (onConvertOpportunity) {
                              onConvertOpportunity(opp.id);
                            } else {
                              onUpdateOpportunity?.(opp.id, "converted");
                              toast.success("已确认为独立商机");
                            }
                          }}
                          className="gap-1 bg-[#7C3AED] text-white hover:bg-[#6D28D9]"
                        >
                          <Sparkles className="h-3 w-3" />
                          确认为独立商机
                        </Button>
                        {opp.status !== "dismissed" ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={() =>
                              onUpdateOpportunity?.(opp.id, "dismissed")
                            }
                            className="text-[#64748B]"
                          >
                            暂缓
                          </Button>
                        ) : null}
                      </>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
