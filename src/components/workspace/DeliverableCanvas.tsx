"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Plus,
  Printer,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { AutoResizeTextarea } from "@/components/workspace/AutoResizeTextarea";
import { InlineRiskBanner } from "@/components/workspace/InlineRiskBanner";
import { InspectionVideoBlock } from "@/components/workspace/InspectionVideoBlock";
import { GenericTableBlock } from "@/components/workspace/GenericTableBlock";
import { QuoteSheetBlock } from "@/components/workspace/QuoteSheetBlock";
import { InternalDealBlock } from "@/components/workspace/InternalDealBlock";
import { cn } from "@/lib/utils";
import type {
  AuditIssue,
  HiddenOpportunity,
  ProjectVersion,
} from "@/types/flowview";

interface DeliverableCanvasProps {
  version: ProjectVersion;
  highlightedBlockId: string | null;
  onPatchVersion: (patch: Partial<ProjectVersion>) => void;
  onApplyIssueFix: (issue: AuditIssue) => void;
  onUpdateOpportunity: (
    oppId: string,
    status: HiddenOpportunity["status"]
  ) => void;
  onClickSource: (sourceRef: string) => void;
}

export function DeliverableCanvas({
  version,
  highlightedBlockId,
  onPatchVersion,
  onApplyIssueFix,
  onUpdateOpportunity,
  onClickSource,
}: DeliverableCanvasProps) {
  const [printCheckMode, setPrintCheckMode] = useState(false);

  const hasWideTable = Boolean(
    (version.inspectionRows && version.inspectionRows.length > 0) ||
      (version.genericTable && version.genericTable.columns.length >= 6)
  );
  const isOverflowing =
    hasWideTable && version.printOrientation === "portrait";

  const issuesFor = (blockId: string) =>
    version.issues.filter((i) => !i.resolved && i.targetBlockId === blockId);

  const hasHighRisk = (blockId: string) =>
    issuesFor(blockId).some((i) => i.severity === "high");

  const blockClass = (blockId: string) =>
    cn(
      "rounded-xl p-2 -mx-2 transition-all duration-300",
      hasHighRisk(blockId)
        ? "border-l-4 border-l-[#DC2626] bg-[#FEF2F2]/40 pl-3"
        : "border-l-4 border-l-transparent hover:bg-[#F8FAFC]/80",
      highlightedBlockId === blockId &&
        "ring-2 ring-[#2563EB] bg-[#EFF6FF]/60"
    );

  const switchToLandscape = () => {
    onPatchVersion({
      printOrientation: "landscape",
      issues: version.issues.map((iss) =>
        iss.category === "layout_overflow" ? { ...iss, resolved: true } : iss
      ),
    });
    toast.success("已切换 A4 横向防截断自适应排版");
  };

  const switchToPortrait = () => {
    onPatchVersion({ printOrientation: "portrait" });
    toast.info("已切换 A4 纵向排版");
  };

  const handleAddSection = () => {
    const idx = version.sections.length + 1;
    onPatchVersion({
      sections: [
        ...version.sections,
        {
          id: `sec-${Date.now().toString(36)}`,
          heading: `补充说明 ${idx}`,
          body: "在此输入补充内容...",
        },
      ],
    });
  };

  return (
    <div className="space-y-4">
      {/* Canvas Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 shadow-xs">
        <div className="flex items-center gap-1 rounded-lg bg-[#F1F5F9] p-1 text-[12px] font-medium">
          <button
            type="button"
            onClick={() => setPrintCheckMode(false)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-all",
              !printCheckMode
                ? "bg-white text-[#0F172A] shadow-xs"
                : "text-[#64748B] hover:text-[#0F172A]"
            )}
          >
            <Edit3 className="h-3.5 w-3.5" />
            交互编辑
          </button>
          <button
            type="button"
            onClick={() => setPrintCheckMode(true)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-all",
              printCheckMode
                ? "bg-white text-[#0F172A] shadow-xs"
                : "text-[#64748B] hover:text-[#0F172A]"
            )}
          >
            <Printer className="h-3.5 w-3.5" />
            A4 打印边界检查
            {isOverflowing ? (
              <span className="rounded-full bg-[#FEF2F2] px-1.5 py-0.5 text-[10px] font-bold text-[#DC2626]">
                溢出
              </span>
            ) : null}
          </button>
        </div>

        <div className="flex items-center gap-2 text-[11px]">
          <div className="flex items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 font-medium">
            <button
              type="button"
              onClick={switchToPortrait}
              className={cn(
                "rounded-md px-2 py-1 transition-colors",
                version.printOrientation === "portrait"
                  ? "bg-white text-[#0F172A] shadow-xs"
                  : "text-[#64748B]"
              )}
            >
              A4 纵向
            </button>
            <button
              type="button"
              onClick={switchToLandscape}
              className={cn(
                "rounded-md px-2 py-1 transition-colors",
                version.printOrientation === "landscape"
                  ? "bg-[#059669] text-white shadow-xs"
                  : "text-[#64748B]"
              )}
            >
              A4 横向防截断
            </button>
          </div>
        </div>
      </div>

      {/* Print Guard Alert Strip */}
      {printCheckMode ? (
        isOverflowing ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-[12px] text-[#991B1B]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#DC2626]" />
              当前宽表在 <strong>A4 竖版（720px）</strong>下最右侧列已越过红色裁切线，打印或导出 PDF 将丢失数据！
            </span>
            <button
              type="button"
              onClick={switchToLandscape}
              className="inline-flex items-center gap-1 rounded-lg bg-[#DC2626] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#B91C1C]"
            >
              <Sparkles className="h-3 w-3" />
              一键切换 A4 横向自适应
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-[12px] font-medium text-[#047857]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {version.printOrientation === "landscape"
              ? "已处于 A4 横向安全框内，全部列宽完整呈现，导出 PDF 零截断。"
              : "当前内容宽度位于 A4 纵向安全边界内，可安心导出打印。"}
          </div>
        )
      ) : null}

      {/* Editable Paper Canvas */}
      <div className="overflow-x-auto pb-4">
        <div
          className={cn(
            "flowview-paper-shadow relative mx-auto rounded-2xl border bg-white p-6 transition-all duration-300 sm:p-8",
            printCheckMode && version.printOrientation === "portrait"
              ? isOverflowing
                ? "max-w-[920px] border-dashed border-[#FCA5A5]"
                : "max-w-[720px] border-dashed border-[#10B981]"
              : printCheckMode && version.printOrientation === "landscape"
                ? "max-w-[1040px] border-dashed border-[#10B981] ring-2 ring-[#ECFDF5]"
                : "max-w-full border-[#E2E8F0]"
          )}
        >
          {/* Portrait A4 Red Cutoff Overlay (720px boundary) */}
          {printCheckMode && isOverflowing ? (
            <div
              className="pointer-events-none absolute top-0 right-0 bottom-0 z-10 hidden border-l-2 border-dashed border-[#DC2626] bg-[#FEF2F2]/55 sm:flex sm:flex-col sm:items-center sm:justify-start sm:pt-14"
              style={{ left: "720px" }}
            >
              <div className="rounded-lg border border-[#FECACA] bg-white/95 px-2.5 py-1.5 text-center text-[11px] font-semibold text-[#DC2626] shadow-xs">
                ⚠️ 超出 A4 竖版边界
                <div className="text-[10px] font-normal text-[#991B1B]">
                  打印将被裁切
                </div>
              </div>
            </div>
          ) : null}

          <div className="space-y-5">
            {/* Header Brand Block */}
            <div data-block-id="docHeaderBrand" className={blockClass("docHeaderBrand")}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-2.5">
                <div className="min-w-[200px] flex-1">
                  <div className="mb-0.5 text-[10px] font-medium tracking-wider text-[#94A3B8] uppercase">
                    页眉来源标识（可点击编辑）
                  </div>
                  <input
                    value={version.docHeaderBrand}
                    onChange={(e) =>
                      onPatchVersion({ docHeaderBrand: e.target.value })
                    }
                    className="w-full bg-transparent text-[12px] font-semibold text-[#334155] outline-none"
                  />
                </div>
                <span className="font-mono-tabular shrink-0 rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[10px] font-medium text-[#64748B]">
                  {version.printOrientation === "landscape"
                    ? "A4 横向"
                    : "A4 纵向"}
                </span>
              </div>
              <InlineRiskBanner
                issues={issuesFor("docHeaderBrand")}
                onApplyFix={onApplyIssueFix}
                onClickSource={onClickSource}
              />
            </div>

            {/* Title & Subtitle Block */}
            <div data-block-id="docTitle" className={blockClass("docTitle")}>
              <AutoResizeTextarea
                value={version.docTitle}
                onChange={(v) => onPatchVersion({ docTitle: v })}
                className="text-[22px] leading-snug font-bold tracking-tight text-[#0F172A] sm:text-[24px]"
                ariaLabel="文档标题"
              />
              <input
                value={version.docSubtitle}
                onChange={(e) =>
                  onPatchVersion({ docSubtitle: e.target.value })
                }
                placeholder="副标题（可选）"
                className="mt-1 w-full bg-transparent text-[13px] text-[#64748B] outline-none"
              />
              <InlineRiskBanner
                issues={issuesFor("docTitle")}
                onApplyFix={onApplyIssueFix}
                onClickSource={onClickSource}
              />
            </div>

            {/* Intro Block */}
            <div data-block-id="introText" className={blockClass("introText")}>
              <div className="rounded-xl border border-[#F1F5F9] bg-[#F8FAFC] p-3.5">
                <div className="mb-1 text-[10px] font-medium text-[#94A3B8]">
                  导语说明块
                </div>
                <AutoResizeTextarea
                  value={version.introText}
                  onChange={(v) => onPatchVersion({ introText: v })}
                  minRows={2}
                  className="text-[13px] leading-relaxed text-[#334155]"
                  ariaLabel="导语说明"
                />
              </div>
              <InlineRiskBanner
                issues={issuesFor("introText")}
                onApplyFix={onApplyIssueFix}
                onClickSource={onClickSource}
              />
            </div>

            {/* Scenario B Inspection Index + Video Anchor Player */}
            {version.inspectionRows && version.inspectionRows.length > 0 ? (
              <div
                data-block-id="inspectionRows"
                className={blockClass("inspectionRows")}
              >
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-[13px] font-semibold text-[#0F172A]">
                    水下巡查影像索引与视频时间轴联动（点击任意行跳秒预览）
                  </h2>
                </div>
                <InspectionVideoBlock
                  rows={version.inspectionRows}
                  onChangeRows={(rows) =>
                    onPatchVersion({ inspectionRows: rows })
                  }
                />
                <InlineRiskBanner
                  issues={issuesFor("inspectionRows")}
                  onApplyFix={onApplyIssueFix}
                  onClickSource={onClickSource}
                />
              </div>
            ) : null}

            {/* Generic Editable Table */}
            {version.genericTable ? (
              <div
                data-block-id="genericTable"
                className={blockClass("genericTable")}
              >
                <GenericTableBlock
                  table={version.genericTable}
                  onChange={(genericTable) => onPatchVersion({ genericTable })}
                />
                <InlineRiskBanner
                  issues={issuesFor("genericTable")}
                  onApplyFix={onApplyIssueFix}
                  onClickSource={onClickSource}
                />
              </div>
            ) : null}

            {/* Channel Quote Sheet */}
            {version.quoteItems && version.quoteItems.length > 0 ? (
              <div
                data-block-id="quoteHeader"
                className={blockClass("quoteHeader")}
              >
                <QuoteSheetBlock
                  quoteHeader={version.quoteHeader}
                  quoteItems={version.quoteItems}
                  wechatReplyDraft={version.wechatReplyDraft}
                  onChangeHeader={(quoteHeader) =>
                    onPatchVersion({ quoteHeader })
                  }
                  onChangeItems={(quoteItems) => onPatchVersion({ quoteItems })}
                  onChangeWechatDraft={(wechatReplyDraft) =>
                    onPatchVersion({ wechatReplyDraft })
                  }
                />
                <InlineRiskBanner
                  issues={issuesFor("quoteHeader")}
                  onApplyFix={onApplyIssueFix}
                  onClickSource={onClickSource}
                />
              </div>
            ) : null}

            {/* Internal Deal Diff & Hidden Opportunities */}
            {version.internalDealBoard ? (
              <div
                data-block-id="internalDealBoard"
                className={blockClass("internalDealBoard")}
              >
                <InternalDealBlock
                  board={version.internalDealBoard}
                  onChangeBoard={(internalDealBoard) =>
                    onPatchVersion({ internalDealBoard })
                  }
                  onUpdateOpportunity={onUpdateOpportunity}
                />
              </div>
            ) : null}

            {/* Editable Sections */}
            <div className="space-y-4">
              {version.sections.map((sec) => (
                <div
                  key={sec.id}
                  data-block-id={sec.id}
                  className={cn("group", blockClass(sec.id))}
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      value={sec.heading}
                      onChange={(e) =>
                        onPatchVersion({
                          sections: version.sections.map((s) =>
                            s.id === sec.id
                              ? { ...s, heading: e.target.value }
                              : s
                          ),
                        })
                      }
                      className="flex-1 bg-transparent text-[14px] font-semibold text-[#0F172A] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onPatchVersion({
                          sections: version.sections.filter(
                            (s) => s.id !== sec.id
                          ),
                        })
                      }
                      aria-label="删除段落"
                      className="rounded p-1 text-[#94A3B8] opacity-0 transition-opacity group-hover:opacity-100 hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <AutoResizeTextarea
                    value={sec.body}
                    onChange={(v) =>
                      onPatchVersion({
                        sections: version.sections.map((s) =>
                          s.id === sec.id ? { ...s, body: v } : s
                        ),
                      })
                    }
                    minRows={2}
                    className="mt-1 text-[13px] leading-relaxed text-[#475569]"
                  />
                  <InlineRiskBanner
                    issues={issuesFor(sec.id)}
                    onApplyFix={onApplyIssueFix}
                    onClickSource={onClickSource}
                  />
                </div>
              ))}

              <button
                type="button"
                onClick={handleAddSection}
                className="inline-flex items-center gap-1 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 text-[11px] font-medium text-[#64748B] hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
              >
                <Plus className="h-3.5 w-3.5" />
                添加正文段落
              </button>
            </div>

            {/* Footer Note */}
            <div data-block-id="footerNote" className={blockClass("footerNote")}>
              <div className="border-t border-[#E2E8F0] pt-3">
                <div className="mb-1 text-[10px] font-medium text-[#94A3B8]">
                  页脚备注块
                </div>
                <AutoResizeTextarea
                  value={version.footerNote}
                  onChange={(v) => onPatchVersion({ footerNote: v })}
                  minRows={1}
                  className="text-[12px] leading-relaxed text-[#64748B]"
                  ariaLabel="页脚备注"
                />
              </div>
              <InlineRiskBanner
                issues={issuesFor("footerNote")}
                onApplyFix={onApplyIssueFix}
                onClickSource={onClickSource}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
