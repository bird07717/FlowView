"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckSquare,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Lightbulb,
  MessageSquarePlus,
  MessageSquareShare,
  MessageSquareText,
  Mic,
  NotebookPen,
  Paperclip,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MessageCraftToolbar } from "@/components/workspace/MessageCraftToolbar";
import { buildGapFollowUpDraft } from "@/lib/domain/sales-collab-kit";
import { cn } from "@/lib/utils";
import type { Project, ProjectGap, SourceMaterial } from "@/types/flowview";

interface MaterialsGapsTabProps {
  project: Project;
  onOpenAppend: () => void;
  onAnswerGap?: (gap: ProjectGap) => void;
  onOpenSource: (sourceRef?: string) => void;
  onToggleGap: (gapId: string) => void;
  onJumpToVersion?: (versionId: string) => void;
}

function getMaterialIcon(type: SourceMaterial["type"]) {
  switch (type) {
    case "excel":
      return <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-[#059669]" />;
    case "wechat":
      return <MessageSquareText className="h-3.5 w-3.5 shrink-0 text-[#0284C7]" />;
    case "transcript":
      return <Mic className="h-3.5 w-3.5 shrink-0 text-[#7C3AED]" />;
    case "note":
      return <NotebookPen className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />;
    case "manual":
      return <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#4F46E5]" />;
    default:
      return <FileText className="h-3.5 w-3.5 shrink-0 text-[#475569]" />;
  }
}

export function MaterialsGapsTab({
  project,
  onOpenAppend,
  onAnswerGap,
  onOpenSource,
  onToggleGap,
  onJumpToVersion,
}: MaterialsGapsTabProps) {
  const [expandedGapId, setExpandedGapId] = useState<string | null>(null);
  const [customGapDrafts, setCustomGapDrafts] = useState<Record<string, string>>(
    {}
  );
  const [copiedGapId, setCopiedGapId] = useState<string | null>(null);

  const openGapsCount = project.gaps.filter((g) => !g.resolved).length;
  const pendingOpps = project.versions.flatMap((v) =>
    (v.internalDealBoard?.hiddenOpportunities ?? [])
      .filter((o) => o.status === "pending")
      .map((opp) => ({ opp, versionId: v.id, versionName: v.name }))
  );

  return (
    <div className="space-y-4">
      {/* Primary Actions */}
      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          size="sm"
          onClick={onOpenAppend}
          title="录入新消息或变更，自动同步更新各收件人版本"
          className="h-8 gap-1.5 rounded-lg bg-gradient-to-r from-[#2563EB] to-[#4F46E5] px-2.5 text-[11.5px] font-semibold text-white shadow-2xs hover:opacity-95"
        >
          <MessageSquarePlus className="h-3.5 w-3.5" />
          补充新进展
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onOpenSource()}
          className="h-8 gap-1.5 rounded-lg border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-[11.5px] font-medium text-[#334155] hover:border-[#CBD5E1] hover:bg-white"
        >
          <Paperclip className="h-3.5 w-3.5 text-[#64748B]" />
          原始记录 ({project.materials.length})
        </Button>
      </div>

      {/* Pending Hidden Opportunities */}
      {pendingOpps.length > 0 ? (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#0F172A]">
            <Lightbulb className="h-3.5 w-3.5 text-[#7C3AED]" />
            <span>发现新商机 ({pendingOpps.length})</span>
          </div>

          {pendingOpps.map(({ opp, versionId, versionName }) => (
            <div
              key={opp.id}
              className="rounded-xl border border-[#DDD6FE] bg-[#F5F3FF]/80 p-3 text-[11.5px]"
            >
              <div className="font-semibold text-[#5B21B6]">{opp.title}</div>
              <div className="mt-0.5 text-[11px] text-[#6D28D9]">
                预估：{opp.estimatedValue}
              </div>
              {onJumpToVersion ? (
                <button
                  type="button"
                  onClick={() => onJumpToVersion(versionId)}
                  className="mt-2 inline-flex items-center gap-1 rounded-md border border-[#C4B5FD] bg-white px-2 py-0.5 text-[10.5px] font-semibold text-[#6D28D9] transition-colors hover:bg-[#EDE9FE]"
                >
                  前往「{versionName}」处理
                  <ArrowRight className="h-2.5 w-2.5" />
                </button>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}

      {/* Gaps & Follow-Up Drafts */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[12px] font-semibold text-[#0F172A]">
          <span>待确认事项 ({openGapsCount})</span>
          <span className="text-[10.5px] font-normal text-[#94A3B8]">
            对外先留白，对内可追问
          </span>
        </div>

        {project.gaps.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-3 text-center text-[11px] text-[#64748B]">
            暂无待确认缺口
          </div>
        ) : (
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
                      <div className="flex shrink-0 items-center gap-1">
                        {onAnswerGap ? (
                          <button
                            type="button"
                            onClick={() => onAnswerGap(gap)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-semibold text-[#047857] transition-colors hover:border-[#059669] hover:bg-[#059669] hover:text-white"
                            title="已确认答案？点击录入进展、改稿并核销该待办"
                          >
                            <CheckSquare className="h-2.5 w-2.5" />
                            填答复
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedGapId((prev) =>
                              prev === gap.id ? null : gap.id
                            )
                          }
                          className={cn(
                            "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold transition-colors",
                            isExpanded
                              ? "border-[#2563EB] bg-[#2563EB] text-white"
                              : "border-[#DBEAFE] bg-white text-[#1D4ED8] hover:bg-[#EFF6FF]"
                          )}
                          title="对外留白不瞎承诺，对内一键生成核实追问消息"
                        >
                          <MessageSquareShare className="h-2.5 w-2.5" />
                          拟追问
                        </button>
                      </div>
                    ) : null}
                  </div>

                  {!gap.resolved && gap.linkedProjectId ? (
                    <div className="mt-2 pl-5.5">
                      <Link
                        href={`/workspace/${gap.linkedProjectId}?version=ver-b-client&locate=${encodeURIComponent(gap.linkedTargetBlock ?? "")}&printCheck=1`}
                        className="inline-flex items-center gap-1 rounded-full border border-[#C7D2FE] bg-[#EEF2FF] px-2.5 py-1 text-[10.5px] font-semibold text-[#4338CA] transition-colors hover:border-[#818CF8] hover:bg-[#4F46E5] hover:text-white"
                      >
                        <ExternalLink className="h-3 w-3" />
                        <span>{gap.linkedActionLabel || "前往关联项目处理"}</span>
                        <ArrowRight className="h-2.5 w-2.5" />
                      </Link>
                    </div>
                  ) : null}

                  {isExpanded ? (
                    <div className="mt-2 space-y-1.5 rounded-lg border border-[#DBEAFE] bg-white p-2">
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                        <span className="font-semibold text-[#1D4ED8]">
                          {followUp.targetLabel}
                        </span>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(draftText);
                              setCopiedGapId(gap.id);
                              toast.success(
                                `已复制「${followUp.targetLabel}」追问话术`
                              );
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
                      <MessageCraftToolbar
                        kind="followup"
                        project={project}
                        gap={gap}
                        compact
                        onResult={(nextMsg) =>
                          setCustomGapDrafts((prev) => ({
                            ...prev,
                            [gap.id]: nextMsg,
                          }))
                        }
                      />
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
        )}
      </div>

      {/* Original Project Materials List */}
      <div className="space-y-2 border-t border-[#E2E8F0] pt-3">
        <div className="flex items-center justify-between text-[12px] font-semibold text-[#0F172A]">
          <span>原始项目记录 ({project.materials.length})</span>
          <button
            type="button"
            onClick={() => onOpenSource()}
            className="text-[10.5px] font-medium text-[#2563EB] hover:underline"
          >
            全部展开
          </button>
        </div>

        <div className="space-y-1.5">
          {project.materials.map((mat) => (
            <button
              key={mat.id}
              type="button"
              onClick={() => onOpenSource(mat.id)}
              className="flex w-full items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-left transition-colors hover:border-[#BFDBFE] hover:bg-[#EFF6FF]/60"
            >
              {getMaterialIcon(mat.type)}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-[11.5px] font-medium text-[#1E293B]">
                    {mat.title}
                  </span>
                  {mat.isMock ? (
                    <span className="shrink-0 rounded bg-[#FFFBEB] px-1 py-0.2 text-[9.5px] font-medium text-[#B45309]">
                      示例素材
                    </span>
                  ) : null}
                </div>
                <div className="font-mono-tabular text-[10px] text-[#94A3B8]">
                  {mat.timestamp}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
