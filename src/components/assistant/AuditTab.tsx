"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Lightbulb,
  Loader2,
  MapPin,
  MessageSquareShare,
  Paperclip,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { buildGapFollowUpDraft } from "@/lib/sales-collab-kit";
import { cn } from "@/lib/utils";
import type { AuditIssue, Project, ProjectVersion } from "@/types/flowview";

interface AuditTabProps {
  project: Project;
  version: ProjectVersion;
  isAuditing: boolean;
  complianceScore: number | null;
  lastSummary: string | null;
  onRunAudit: () => void;
  onLocateIssue: (blockId?: string, label?: string) => void;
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

  const [expandedGapId, setExpandedGapId] = useState<string | null>(null);
  const [customGapDrafts, setCustomGapDrafts] = useState<Record<string, string>>(
    {}
  );
  const [copiedGapId, setCopiedGapId] = useState<string | null>(null);

  return (
    <div className="space-y-3.5">
      {/* Compact single-row compliance bar (frees +110px space) */}
      <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[11.5px] font-semibold text-[#334155]">
                合规评分
              </span>
              <span
                className={cn(
                  "font-mono-tabular text-[15px] font-bold leading-none",
                  displayScore >= 90
                    ? "text-[#059669]"
                    : displayScore >= 65
                      ? "text-[#D97706]"
                      : "text-[#DC2626]"
                )}
              >
                {displayScore}
              </span>
              <span className="font-mono-tabular text-[10px] text-[#94A3B8]">
                /100
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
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
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="xs"
              disabled={isAuditing}
              onClick={onRunAudit}
              title="重新 DeepSeek 语义审校"
              className="h-7 gap-1 border-[#CBD5E1] bg-white px-2 text-[11px] font-medium text-[#334155] hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
            >
              {isAuditing ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <RefreshCw className="h-3 w-3" />
              )}
              {isAuditing ? "审校中" : "重检"}
            </Button>

            {unresolvedIssues.length > 0 ? (
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={onApplyAllFixes}
                className="h-7 gap-1 border-[#BFDBFE] bg-[#EFF6FF] px-2 text-[11px] font-semibold text-[#1D4ED8] hover:border-[#2563EB] hover:bg-[#2563EB] hover:text-white"
              >
                <Sparkles className="h-3 w-3" />
                全修
              </Button>
            ) : null}
          </div>
        </div>

        {lastSummary ? (
          <p className="mt-2 border-t border-[#E2E8F0]/70 pt-1.5 text-[11px] leading-snug text-[#64748B]">
            {lastSummary}
          </p>
        ) : null}
      </div>

      {/* Clean white risk cards with 3px left accent strip (reduces visual noise) */}
      <div className="space-y-2.5">
        {unresolvedIssues.length === 0 ? (
          <div className="flex items-start gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5]/70 p-3 text-[12px] text-[#047857]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <div className="font-semibold">未检测到串台或越界风险</div>
              <p className="mt-0.5 text-[11px] leading-relaxed opacity-90">
                可尝试在左侧输入一句隐晦原厂表述（如“我们研发部刷过固件”），再点击「重检」实测 L2 语义识别。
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
                className="relative overflow-hidden rounded-xl border border-[#E2E8F0] bg-white p-3 pl-3.5 text-[12px] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all hover:border-[#CBD5E1] hover:shadow-xs"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-2.5 bottom-2.5 left-0 w-[3px] rounded-full",
                    isHigh ? "bg-[#DC2626]" : "bg-[#D97706]"
                  )}
                />

                <div className="flex items-start justify-between gap-2">
                  <div
                    className={cn(
                      "flex items-center gap-1.5 font-semibold",
                      isHigh ? "text-[#B91C1C]" : "text-[#B45309]"
                    )}
                  >
                    {isHigh ? (
                      <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
                    )}
                    <span>{iss.title}</span>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded px-1.5 py-0.5 text-[9.5px] font-semibold",
                      isHigh
                        ? "bg-[#FEF2F2] text-[#DC2626]"
                        : "bg-[#FFFBEB] text-[#B45309]"
                    )}
                  >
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

                {!isLayout && iss.matchedText ? (
                  <div className="mt-2 space-y-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2 text-[10.5px]">
                    <div className="rounded bg-[#FEF2F2] px-1.5 py-0.5 text-[#B91C1C]">
                      <span className="mr-1 font-mono font-bold">−</span>
                      <span className="line-through">{iss.matchedText}</span>
                    </div>
                    <div className="rounded bg-[#ECFDF5] px-1.5 py-0.5 font-medium text-[#047857]">
                      <span className="mr-1 font-mono font-bold">+</span>
                      <span>
                        {iss.suggestedFix || "（直接剥离该敏感表述）"}
                      </span>
                    </div>
                  </div>
                ) : null}

                {iss.sourceRef ? (
                  <button
                    type="button"
                    onClick={() => onOpenSource(iss.sourceRef)}
                    className="mt-1.5 inline-flex max-w-full items-center gap-1 truncate text-left text-[10.5px] font-medium text-[#2563EB] hover:underline"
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
                    onClick={() => onLocateIssue(iss.targetBlockId, iss.title)}
                    className="h-6 gap-1 border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-medium text-[#334155] hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                  >
                    <MapPin className="h-3 w-3" />
                    定位画布
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => onApplyFix(iss)}
                    className={cn(
                      "h-6 gap-1 bg-white text-[11px] font-semibold transition-colors",
                      isHigh
                        ? "border-[#FCA5A5] text-[#DC2626] hover:border-[#DC2626] hover:bg-[#DC2626] hover:text-white"
                        : "border-[#FCD34D] text-[#B45309] hover:border-[#D97706] hover:bg-[#D97706] hover:text-white"
                    )}
                  >
                    <Sparkles className="h-3 w-3" />
                    {isLayout ? "切 A4 横向" : "一键脱敏"}
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Gaps & Hidden Opportunities */}
      {project.gaps.length > 0 || pendingOpps.length > 0 ? (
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
                隐藏商机：{opp.title}
              </div>
              <div className="mt-0.5 text-[#6D28D9]">
                预估：{opp.estimatedValue}（切至「内部推进版」可拆立）
              </div>
            </div>
          ))}

          <div className="space-y-2">
            {project.gaps.map((gap) => {
              const followUp = buildGapFollowUpDraft(project, gap);
              const isExpanded = expandedGapId === gap.id && !gap.resolved;
              const draftText = customGapDrafts[gap.id] ?? followUp.draft;

              return (
                <div
                  key={gap.id}
                  className={cn(
                    "rounded-xl border px-2.5 py-2 text-[11px] leading-snug transition-colors",
                    gap.resolved
                      ? "border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8]"
                      : "border-[#FDE68A]/90 bg-[#FFFBEB]/45 text-[#475569]"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <label className="flex flex-1 cursor-pointer items-start gap-2">
                      <input
                        type="checkbox"
                        checked={gap.resolved}
                        onChange={() => onToggleGap(gap.id)}
                        className="mt-0.5 h-3.5 w-3.5 rounded accent-[#059669]"
                      />
                      <span className={cn(gap.resolved && "line-through")}>
                        {gap.text}
                      </span>
                    </label>

                    {!gap.resolved ? (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedGapId((prev) =>
                            prev === gap.id ? null : gap.id
                          )
                        }
                        className={cn(
                          "inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold transition-colors",
                          isExpanded
                            ? "border-[#2563EB] bg-[#2563EB] text-white"
                            : "border-[#DBEAFE] bg-white text-[#1D4ED8] hover:bg-[#EFF6FF]"
                        )}
                        title="对外留白不瞎承诺，对内一键生成核实追问消息"
                      >
                        <MessageSquareShare className="h-2.5 w-2.5" />
                        拟追问
                      </button>
                    ) : null}
                  </div>

                  {isExpanded ? (
                    <div className="mt-2 space-y-1.5 rounded-lg border border-[#DBEAFE] bg-white p-2">
                      <div className="flex items-center justify-between gap-1 text-[10px]">
                        <span className="font-semibold text-[#1D4ED8]">
                          {followUp.targetLabel}（防过度承诺·协同追问）
                        </span>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(draftText);
                              setCopiedGapId(gap.id);
                              toast.success(`已复制「${followUp.targetLabel}」追问话术`);
                              window.setTimeout(
                                () => setCopiedGapId(null),
                                1800
                              );
                            } catch {
                              toast.error("复制失败");
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded bg-[#EFF6FF] px-1.5 py-0.5 font-semibold text-[#2563EB] hover:bg-[#DBEAFE]"
                        >
                          {copiedGapId === gap.id ? (
                            <Check className="h-2.5 w-2.5 text-[#059669]" />
                          ) : (
                            <Copy className="h-2.5 w-2.5" />
                          )}
                          {copiedGapId === gap.id ? "已复制" : "复制追问"}
                        </button>
                      </div>
                      <textarea
                        value={draftText}
                        onChange={(e) =>
                          setCustomGapDrafts((prev) => ({
                            ...prev,
                            [gap.id]: e.target.value,
                          }))
                        }
                        rows={3}
                        className="w-full resize-none rounded border border-[#E2E8F0] bg-[#F8FAFC] p-1.5 text-[11px] leading-relaxed text-[#1E293B] outline-none focus:border-[#2563EB] focus:bg-white"
                      />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
