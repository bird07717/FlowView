"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Layers,
  MapPin,
  Plus,
  Printer,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { HighlightedTextField } from "@/components/workspace/HighlightedTextField";
import {
  InlineRiskBanner,
  type AppliedFixRecord,
} from "@/components/workspace/InlineRiskBanner";
import { InspectionVideoBlock } from "@/components/workspace/InspectionVideoBlock";
import { GenericTableBlock } from "@/components/workspace/GenericTableBlock";
import { QuoteSheetBlock } from "@/components/workspace/QuoteSheetBlock";
import { InternalDealBlock } from "@/components/workspace/InternalDealBlock";
import { MultiViewMatrix } from "@/components/workspace/MultiViewMatrix";
import { cn } from "@/lib/utils";
import type {
  AuditIssue,
  HiddenOpportunity,
  Project,
  ProjectVersion,
} from "@/types/flowview";

interface DeliverableCanvasProps {
  project: Project;
  version: ProjectVersion;
  viewMode: "editor" | "matrix";
  onChangeViewMode: (mode: "editor" | "matrix") => void;
  onSelectVersion: (versionId: string) => void;
  onPreviewVersion: (versionId: string) => void;
  onFixAllVersion: (versionId: string) => void;
  highlightedBlockId: string | null;
  highlightedLabel?: string | null;
  recentFixes?: AppliedFixRecord[];
  onPatchVersion: (patch: Partial<ProjectVersion>) => void;
  onApplyIssueFix: (issue: AuditIssue) => void;
  onUndoIssueFix?: (issueId: string) => void;
  onUpdateOpportunity: (
    oppId: string,
    status: HiddenOpportunity["status"]
  ) => void;
  onClickSource: (sourceRef: string) => void;
  onOpenMaterials?: () => void;
}

export function DeliverableCanvas({
  project,
  version,
  viewMode,
  onChangeViewMode,
  onSelectVersion,
  onPreviewVersion,
  onFixAllVersion,
  highlightedBlockId,
  highlightedLabel,
  recentFixes = [],
  onPatchVersion,
  onApplyIssueFix,
  onUndoIssueFix,
  onUpdateOpportunity,
  onClickSource,
  onOpenMaterials,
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

  const recentFixesFor = (blockId: string) =>
    recentFixes.filter((r) => r.targetBlockId === blockId);

  const hasHighRisk = (blockId: string) =>
    issuesFor(blockId).some((i) => i.severity === "high");

  const isSpotlighting = Boolean(highlightedBlockId);

  const blockClass = (blockId: string) => {
    const isTarget = highlightedBlockId === blockId;
    const isRisk = hasHighRisk(blockId);
    return cn(
      "relative rounded-xl border p-2.5 pl-4 transition-all duration-300",
      isTarget
        ? "flowview-locate-spotlight z-10 border-[#3B82F6]"
        : isRisk
          ? "border-[#FECACA]/75 bg-[#FFFBFB]"
          : "border-transparent hover:border-[#E2E8F0] hover:bg-[#F8FAFC]/60",
      isSpotlighting && !isTarget && "opacity-55"
    );
  };

  const renderBlockAccent = (blockId: string) => {
    const isTarget = highlightedBlockId === blockId;
    const isRisk = hasHighRisk(blockId);
    if (!isTarget && !isRisk) return null;
    return (
      <>
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-3 bottom-3 left-0 w-[3px] rounded-full transition-colors",
            isTarget ? "bg-[#2563EB]" : "bg-[#EF4444]/85"
          )}
        />
        {isTarget ? (
          <span className="flowview-beacon-in pointer-events-none absolute -top-2.5 right-3 z-20 inline-flex items-center gap-1 rounded-full bg-[#2563EB] px-2.5 py-0.5 text-[10.5px] font-semibold text-white shadow-md">
            <MapPin className="h-3 w-3" />
            {highlightedLabel ? `已定位 · ${highlightedLabel}` : "已定位至此"}
          </span>
        ) : null}
      </>
    );
  };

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
    <div className="space-y-3">
      {/* Flat, de-noised fused toolbar with Single-Editor <-> Multi-View Matrix toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex flex-wrap items-center gap-2">
          {/* Primary View Switcher: 单页精编 vs 多视角隔离对照 */}
          <div className="flex items-center gap-1 rounded-lg border border-[#DBEAFE] bg-white p-0.5 text-[12px] font-medium shadow-2xs">
            <button
              type="button"
              onClick={() => onChangeViewMode("editor")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-all",
                viewMode === "editor"
                  ? "bg-[#2563EB] font-semibold text-white shadow-2xs"
                  : "text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
              )}
            >
              <Edit3 className="h-3.5 w-3.5" />
              单页精编
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode("matrix")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-all",
                viewMode === "matrix"
                  ? "bg-gradient-to-r from-[#2563EB] to-[#4F46E5] font-semibold text-white shadow-2xs"
                  : "text-[#1D4ED8] hover:bg-[#EFF6FF]"
              )}
            >
              <Layers className="h-3.5 w-3.5" />
              多视角隔离对照
              <span
                className={cn(
                  "tabular-nums-sans rounded-full px-1.5 py-0.2 text-[10px] font-bold",
                  viewMode === "matrix"
                    ? "bg-white/20 text-white"
                    : "bg-[#EFF6FF] text-[#2563EB]"
                )}
              >
                {project.versions.length}
              </span>
            </button>
          </div>

          {/* A4 Print Boundary Check Toggle (only in Single-Page Editor mode) */}
          {viewMode === "editor" ? (
            <button
              type="button"
              onClick={() => setPrintCheckMode((prev) => !prev)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[12px] font-medium transition-all",
                printCheckMode
                  ? "border-[#93C5FD] bg-[#EFF6FF] text-[#1D4ED8] shadow-2xs"
                  : "border-[#E2E8F0] bg-white/85 text-[#64748B] hover:text-[#0F172A]"
              )}
            >
              <Printer className="h-3.5 w-3.5" />
              A4 打印检查
              {isOverflowing ? (
                <span
                  className="h-1.5 w-1.5 rounded-full bg-[#DC2626]"
                  title="竖版宽表将溢出"
                />
              ) : null}
            </button>
          ) : null}
        </div>

        {viewMode === "editor" ? (
          <div className="flex items-center rounded-lg border border-[#E2E8F0] bg-white/80 p-0.5 text-[11px] font-medium">
            <button
              type="button"
              onClick={switchToPortrait}
              className={cn(
                "rounded-md px-2.5 py-1 transition-colors",
                version.printOrientation === "portrait"
                  ? "bg-[#F1F5F9] text-[#0F172A]"
                  : "text-[#64748B] hover:text-[#0F172A]"
              )}
            >
              A4 纵向
            </button>
            <button
              type="button"
              onClick={switchToLandscape}
              className={cn(
                "rounded-md px-2.5 py-1 transition-colors",
                version.printOrientation === "landscape"
                  ? "bg-[#ECFDF5] font-semibold text-[#047857]"
                  : "text-[#64748B] hover:text-[#0F172A]"
              )}
            >
              A4 横向防截断
            </button>
          </div>
        ) : null}
      </div>

      {viewMode === "matrix" ? (
        <MultiViewMatrix
          project={project}
          activeVersionId={version.id}
          onEnterEditVersion={(versionId) => {
            onSelectVersion(versionId);
            onChangeViewMode("editor");
          }}
          onPreviewVersion={onPreviewVersion}
          onFixAllVersion={onFixAllVersion}
          onOpenMaterials={onOpenMaterials}
        />
      ) : (
        <>
          {/* Print Guard Alert Strip */}
      {printCheckMode ? (
        isOverflowing ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-[12px] text-[#991B1B]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#DC2626]" />
              当前宽表在 <strong>A4 竖版（720px）</strong>下最右侧列已越过红色裁切线，导出 PDF 将丢失数据。
            </span>
            <button
              type="button"
              onClick={switchToLandscape}
              className="inline-flex items-center gap-1 rounded-lg border border-[#FCA5A5] bg-white px-3 py-1 text-[11px] font-semibold text-[#DC2626] transition-colors hover:bg-[#DC2626] hover:text-white"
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
                超出 A4 竖版边界
                <div className="text-[10px] font-normal text-[#991B1B]">
                  打印将被裁切
                </div>
              </div>
            </div>
          ) : null}

          <div className="space-y-4">
            {/* Header Brand Block */}
            <div data-block-id="docHeaderBrand" className={blockClass("docHeaderBrand")}>
              {renderBlockAccent("docHeaderBrand")}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-2">
                <div className="min-w-[200px] flex-1">
                  <div className="mb-0.5 text-[10px] font-medium tracking-wider text-[#94A3B8]">
                    页眉来源标识
                  </div>
                  <HighlightedTextField
                    value={version.docHeaderBrand}
                    onChange={(docHeaderBrand) =>
                      onPatchVersion({ docHeaderBrand })
                    }
                    issues={issuesFor("docHeaderBrand")}
                    multiline={false}
                    ariaLabel="页眉来源标识"
                    className="text-[12.5px] font-semibold text-[#334155]"
                  />
                </div>
                <span className="tabular-nums-sans shrink-0 rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[10.5px] font-medium text-[#64748B]">
                  {version.printOrientation === "landscape"
                    ? "A4 横向"
                    : "A4 纵向"}
                </span>
              </div>
              <InlineRiskBanner
                issues={issuesFor("docHeaderBrand")}
                recentFixes={recentFixesFor("docHeaderBrand")}
                onApplyFix={onApplyIssueFix}
                onUndoFix={onUndoIssueFix}
                onClickSource={onClickSource}
              />
            </div>

            {/* Title & Subtitle Block */}
            <div data-block-id="docTitle" className={blockClass("docTitle")}>
              {renderBlockAccent("docTitle")}
              <HighlightedTextField
                value={version.docTitle}
                onChange={(v) => onPatchVersion({ docTitle: v })}
                issues={issuesFor("docTitle")}
                minRows={1}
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
                recentFixes={recentFixesFor("docTitle")}
                onApplyFix={onApplyIssueFix}
                onUndoFix={onUndoIssueFix}
                onClickSource={onClickSource}
              />
            </div>

            {/* Intro Block */}
            <div data-block-id="introText" className={blockClass("introText")}>
              {renderBlockAccent("introText")}
              <div className="mb-1 text-[10px] font-medium text-[#94A3B8]">
                导语说明
              </div>
              <HighlightedTextField
                value={version.introText}
                onChange={(v) => onPatchVersion({ introText: v })}
                issues={issuesFor("introText")}
                minRows={2}
                className="text-[13.5px] leading-[1.75] text-[#334155]"
                ariaLabel="导语说明"
              />
              <InlineRiskBanner
                issues={issuesFor("introText")}
                recentFixes={recentFixesFor("introText")}
                onApplyFix={onApplyIssueFix}
                onUndoFix={onUndoIssueFix}
                onClickSource={onClickSource}
              />
            </div>

            {/* Scenario B Inspection Index + Video Anchor Player */}
            {version.inspectionRows && version.inspectionRows.length > 0 ? (
              <div
                data-block-id="inspectionRows"
                className={blockClass("inspectionRows")}
              >
                {renderBlockAccent("inspectionRows")}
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
                {renderBlockAccent("genericTable")}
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
                {renderBlockAccent("quoteHeader")}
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
                {renderBlockAccent("internalDealBoard")}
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
            <div className="space-y-3">
              {version.sections.map((sec) => (
                <div
                  key={sec.id}
                  data-block-id={sec.id}
                  className={cn("group", blockClass(sec.id))}
                >
                  {renderBlockAccent(sec.id)}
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
                  <HighlightedTextField
                    value={sec.body}
                    onChange={(v) =>
                      onPatchVersion({
                        sections: version.sections.map((s) =>
                          s.id === sec.id ? { ...s, body: v } : s
                        ),
                      })
                    }
                    issues={issuesFor(sec.id)}
                    minRows={2}
                    className="mt-1 text-[13px] leading-[1.75] text-[#475569]"
                  />
                  <InlineRiskBanner
                    issues={issuesFor(sec.id)}
                    recentFixes={recentFixesFor(sec.id)}
                    onApplyFix={onApplyIssueFix}
                    onUndoFix={onUndoIssueFix}
                    onClickSource={onClickSource}
                  />
                </div>
              ))}

              <button
                type="button"
                onClick={handleAddSection}
                className="inline-flex items-center gap-1 rounded-lg border border-dashed border-[#CBD5E1] bg-transparent px-3 py-1.5 text-[11px] font-medium text-[#64748B] hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
              >
                <Plus className="h-3.5 w-3.5" />
                添加正文段落
              </button>
            </div>

            {/* Footer Note */}
            <div data-block-id="footerNote" className={blockClass("footerNote")}>
              {renderBlockAccent("footerNote")}
              <div className="border-t border-[#E2E8F0] pt-3">
                <div className="mb-1 text-[10px] font-medium text-[#94A3B8]">
                  页脚备注
                </div>
                <HighlightedTextField
                  value={version.footerNote}
                  onChange={(v) => onPatchVersion({ footerNote: v })}
                  issues={issuesFor("footerNote")}
                  minRows={1}
                  className="text-[12px] leading-relaxed text-[#64748B]"
                  ariaLabel="页脚备注"
                />
              </div>
              <InlineRiskBanner
                issues={issuesFor("footerNote")}
                recentFixes={recentFixesFor("footerNote")}
                onApplyFix={onApplyIssueFix}
                onUndoFix={onUndoIssueFix}
                onClickSource={onClickSource}
              />
            </div>
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
}
