"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  FileCheck2,
  Film,
  Layers,
  MapPin,
  Plus,
  Printer,
  Receipt,
  RotateCcw,
  Scissors,
  Sparkles,
  Stamp,
  Table2,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { GlassSlidingTabs } from "@/components/ui/glass-sliding-tabs";
import { HighlightedTextField } from "@/components/workspace/HighlightedTextField";
import { InlineBlockPolishBar } from "@/components/workspace/InlineBlockPolishBar";
import {
  InspectionVideoBlock,
  type SharedLocalVideo,
} from "@/components/workspace/InspectionVideoBlock";
import { GenericTableBlock } from "@/components/workspace/GenericTableBlock";
import { QuoteSheetBlock } from "@/components/workspace/QuoteSheetBlock";
import { InternalDealBlock } from "@/components/workspace/InternalDealBlock";
import { MultiViewMatrix } from "@/components/workspace/MultiViewMatrix";
import { DeliveryEnvelopeBar } from "@/components/workspace/DeliveryEnvelopeBar";
import {
  estimateA4PageCount,
  formatEngineeringHeaderMeta,
  isSampleStampEnabled,
} from "@/lib/export/export-naming";
import {
  createCompactVideoStarterRows,
  DEFAULT_VIDEO_INDEX_COLUMNS,
  DEFAULT_VIDEO_INDEX_TITLE,
  hasWideVideoIndex,
} from "@/lib/domain/video-index-defaults";
import { cn } from "@/lib/utils";
import type {
  AuditIssue,
  HiddenOpportunity,
  Project,
  ProjectVersion,
  VideoAppendixFrame,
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
  aiFlashTrigger?: { nonce: number; blockIds: string[] } | null;
  forcePrintCheckNonce?: number;
  localVideo?: SharedLocalVideo | null;
  onMountLocalVideo?: (file: File) => void;
  onClearLocalVideo?: () => void;
  appendixFrames?: VideoAppendixFrame[];
  onChangeAppendixFrames?: (frames: VideoAppendixFrame[]) => void;
  latestUndoLabel?: string | null;
  onUndoProjectAction?: () => void;
  toolbarExtra?: React.ReactNode;
  isDirty?: boolean;
  onGoToAudit?: () => void;
  onPatchVersion: (
    patch: Partial<ProjectVersion>,
    opts?: { skipDirty?: boolean; undoLabel?: string }
  ) => void;
  onSelectIssue?: (issue: AuditIssue) => void;
  onUpdateOpportunity: (
    oppId: string,
    status: HiddenOpportunity["status"]
  ) => void;
  onConvertOpportunity?: (oppId: string) => string | null;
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
  aiFlashTrigger,
  forcePrintCheckNonce,
  localVideo,
  onMountLocalVideo,
  onClearLocalVideo,
  appendixFrames,
  onChangeAppendixFrames,
  latestUndoLabel = null,
  onUndoProjectAction,
  toolbarExtra,
  isDirty = false,
  onGoToAudit,
  onPatchVersion,
  onSelectIssue,
  onUpdateOpportunity,
  onConvertOpportunity,
  onOpenMaterials,
}: DeliverableCanvasProps) {
  const [printCheckMode, setPrintCheckMode] = useState(false);
  const [aiFlashedBlocks, setAiFlashedBlocks] = useState<Record<string, boolean>>(
    {}
  );
  const [blockUndoMap, setBlockUndoMap] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!forcePrintCheckNonce) return;
    setPrintCheckMode(true);
  }, [forcePrintCheckNonce]);

  const triggerAiFlash = (blockIds: string[]) => {
    if (blockIds.length === 0) return;
    setAiFlashedBlocks((prev) => {
      const next = { ...prev };
      blockIds.forEach((id) => {
        next[id] = true;
      });
      return next;
    });
    window.setTimeout(() => {
      setAiFlashedBlocks((prev) => {
        const next = { ...prev };
        blockIds.forEach((id) => {
          delete next[id];
        });
        return next;
      });
    }, 1650);
  };

  useEffect(() => {
    if (!aiFlashTrigger || aiFlashTrigger.blockIds.length === 0) return;
    triggerAiFlash(aiFlashTrigger.blockIds);
  }, [aiFlashTrigger]);

  const undoKeyFor = (blockId: string) => `${version.id}:${blockId}`;
  const materialsSummary = project.materials
    .slice(0, 4)
    .map((m) => `${m.title}：${m.content.slice(0, 220)}`)
    .join("\n");

  const hasWideVideo = hasWideVideoIndex(version);
  const hasWideGenericTable = Boolean(
    version.genericTable && version.genericTable.columns.length >= 6
  );
  const hasWideTable = Boolean(hasWideVideo || hasWideGenericTable);
  const isOverflowing =
    hasWideTable && version.printOrientation === "portrait";
  const overflowingRightColName = hasWideVideo
    ? (version.videoIndexColumns ?? DEFAULT_VIDEO_INDEX_COLUMNS)[5] || "视频时间码"
    : hasWideGenericTable
      ? version.genericTable!.columns[
          version.genericTable!.columns.length - 1
        ] || "最右列"
      : "最右列";
  const sampleStampOn = isSampleStampEnabled(version);
  const headerMeta = formatEngineeringHeaderMeta(version, project.updatedAt);
  const estimatedPages = estimateA4PageCount(version);

  const toggleSampleStamp = () => {
    const next = !sampleStampOn;
    onPatchVersion({ showSampleStamp: next }, { skipDirty: true });
    toast.success(
      next
        ? "已标记为「版式确认样页」（页眉状态与外发文件名同步生效）"
        : "已切换为「正式交付文件」"
    );
  };

  const issuesFor = (blockId: string) =>
    version.issues.filter((i) => !i.resolved && i.targetBlockId === blockId);

  const isSpotlighting = Boolean(highlightedBlockId);

  const blockClass = (blockId: string) => {
    const isTarget = highlightedBlockId === blockId;
    const isAiFlashing = Boolean(aiFlashedBlocks[blockId]);
    return cn(
      "group/block relative rounded-xl border p-2.5 pl-4 transition-all duration-300",
      isTarget
        ? "flowview-locate-spotlight z-10 border-[#3B82F6]"
        : isAiFlashing
          ? "flowview-ai-flash"
          : "border-transparent hover:border-[#E2E8F0] hover:bg-[#F8FAFC]/60",
      isSpotlighting && !isTarget && "opacity-55"
    );
  };

  const renderBlockAccent = (blockId: string) => {
    const isTarget = highlightedBlockId === blockId;
    if (!isTarget) return null;
    return (
      <>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 bottom-3 left-0 w-[3px] rounded-full bg-[#2563EB] transition-colors"
        />
        <span className="flowview-beacon-in pointer-events-none absolute -top-2.5 right-3 z-20 inline-flex items-center gap-1 rounded-full bg-[#2563EB] px-2.5 py-0.5 text-[10.5px] font-semibold text-white shadow-md">
          <MapPin className="h-3 w-3" />
          {highlightedLabel ? `已定位 · ${highlightedLabel}` : "已定位至此"}
        </span>
      </>
    );
  };

  const switchToLandscape = () => {
    onPatchVersion(
      {
        printOrientation: "landscape",
        issues: version.issues.map((iss) =>
          iss.category === "layout_overflow" ? { ...iss, resolved: true } : iss
        ),
      },
      { skipDirty: true }
    );
    toast.success("已切换为 A4 横向纸张，宽表全部列均已完整落入纸面");
  };

  const switchToPortrait = () => {
    onPatchVersion({ printOrientation: "portrait" }, { skipDirty: true });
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
      {/* Minimal Glass Sliding Switcher: 编辑文稿 vs 对比全部版本 */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <GlassSlidingTabs
          value={viewMode}
          onValueChange={onChangeViewMode}
          variant="accent"
          size="md"
          ariaLabel="工作台视图切换"
          options={[
            {
              value: "editor",
              label: (
                <>
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>编辑文稿</span>
                </>
              ),
            },
            {
              value: "matrix",
              label: (
                <>
                  <Layers className="h-3.5 w-3.5" />
                  <span>对比全部版本</span>
                </>
              ),
              badge: (
                <span
                  className={cn(
                    "tabular-nums-sans rounded-full px-1.5 text-[10px] leading-4 font-bold transition-colors",
                    viewMode === "matrix"
                      ? "bg-white/25 text-white"
                      : "bg-[#EFF6FF] text-[#2563EB]"
                  )}
                >
                  {project.versions.length}
                </span>
              ),
            },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2">
          {toolbarExtra}
          {latestUndoLabel && onUndoProjectAction ? (
            <button
              type="button"
              onClick={onUndoProjectAction}
              title={`一键撤销上一步：${latestUndoLabel}`}
              className="inline-flex h-7 items-center gap-1 rounded-full border border-[#CBD5E1] bg-white/95 px-2.5 text-[11px] font-medium text-[#334155] shadow-2xs transition-colors hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
            >
              <RotateCcw className="h-3 w-3" />
              <span className="max-w-[120px] truncate">
                撤销 · {latestUndoLabel}
              </span>
            </button>
          ) : null}

          {viewMode === "editor" ? (
            <GlassSlidingTabs
              value={version.printOrientation}
              onValueChange={(next) =>
                next === "landscape" ? switchToLandscape() : switchToPortrait()
              }
              variant="crystal"
              size="xs"
              ariaLabel="A4 纸张方向切换"
              options={[
                {
                  value: "portrait",
                  label: (
                    <span
                      className={cn(
                        isOverflowing && "font-semibold text-[#DC2626]"
                      )}
                    >
                      A4 纵向{isOverflowing ? " · 缺列" : ""}
                    </span>
                  ),
                },
                {
                  value: "landscape",
                  label: (
                    <span
                      className={cn(
                        version.printOrientation === "landscape" &&
                          "font-semibold text-[#047857]"
                      )}
                    >
                      A4 横向 (宽表1页)
                    </span>
                  ),
                },
              ]}
            />
          ) : null}
        </div>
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
          {/* 收件人人际流转信封头（仅编辑态展示，3 秒看懂发给谁、经谁转呈与防错要求） */}
          <DeliveryEnvelopeBar
            project={project}
            version={version}
            onSelectVersion={onSelectVersion}
            onFocusFirstIssue={(issue) => {
              onSelectIssue?.(issue);
              if (issue.targetBlockId) {
                const el = document.querySelector(
                  `[data-block-id="${issue.targetBlockId}"]`
                );
                el?.scrollIntoView({ behavior: "smooth", block: "center" });
              }
            }}
          />

          {/* Print Guard Alert Strip */}
          {printCheckMode ? (
            isOverflowing ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-[12px] text-[#991B1B]">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-[#DC2626]" />
                  当前宽表在 <strong>A4 纵向纸张</strong>下右侧「{overflowingRightColName}」等列已超出纸面边界，打印或导出 PDF 将缺失右列。
                </span>
                <button
                  type="button"
                  onClick={switchToLandscape}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#FCA5A5] bg-white px-3 py-1 text-[11px] font-semibold text-[#DC2626] transition-colors hover:bg-[#DC2626] hover:text-white"
                >
                  <Sparkles className="h-3 w-3" />
                  切换 A4 横向完整容纳
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-[12px] font-medium text-[#047857]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {version.printOrientation === "landscape"
                  ? `已采用 A4 横向纸张，全部列宽完整落入安全区，预计占 ${estimatedPages} 页 A4。`
                  : `当前内容宽度位于 A4 纵向安全边界内，预计占 ${estimatedPages} 页 A4。`}
              </div>
            )
          ) : null}

          {/* Physical A4 Paper Canvas with smooth Portrait <-> Landscape width transition */}
          <div className="overflow-x-auto pb-4">
            <div
              className={cn(
                "flowview-paper-shadow relative mx-auto rounded-2xl border bg-white transition-all duration-500 ease-out",
                version.printOrientation === "landscape"
                  ? printCheckMode
                    ? "max-w-full border-dashed border-[#10B981] p-5 ring-2 ring-[#ECFDF5] sm:px-6 sm:py-7"
                    : "max-w-full border-[#E2E8F0] p-5 sm:px-6 sm:py-7"
                  : isOverflowing
                    ? "max-w-[760px] border-dashed border-[#FCA5A5] p-5 sm:px-9 sm:py-8"
                    : printCheckMode
                      ? "max-w-[760px] border-dashed border-[#10B981] p-5 sm:px-9 sm:py-8"
                      : "max-w-[760px] border-[#E2E8F0] p-5 sm:px-9 sm:py-8"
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
                {/* Header Brand Block + Document Status Switch + Compact A4 Status Pill */}
                <div
                  data-block-id="docHeaderBrand"
                  className={blockClass("docHeaderBrand")}
                >
                  {renderBlockAccent("docHeaderBrand")}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-2">
                    <div className="min-w-[200px] flex-1">
                      <div className="mb-0.5 flex flex-wrap items-center gap-2 text-[10px] font-medium tracking-wider text-[#94A3B8]">
                        <span>页眉来源标识</span>
                        <span className="tabular-nums-sans text-[#64748B]">
                          · {headerMeta.docStatusLabel} · {headerMeta.dateText} · 预计 {estimatedPages} 页
                        </span>
                      </div>
                      <HighlightedTextField
                        value={version.docHeaderBrand}
                        onChange={(docHeaderBrand) =>
                          onPatchVersion({ docHeaderBrand })
                        }
                        issues={issuesFor("docHeaderBrand")}
                        multiline={false}
                        ariaLabel="页眉来源标识"
                        onClickHighlight={onSelectIssue}
                        className="text-[12.5px] font-semibold text-[#334155]"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={toggleSampleStamp}
                        title="切换页眉文档性质标识（版式确认样页 / 正式交付文件，导出与预览页眉同步生效）"
                        className={cn(
                          "inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium shadow-2xs transition-all hover:shadow-xs active:scale-[0.99]",
                          sampleStampOn
                            ? "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#DBEAFE]"
                            : "border-[#CBD5E1] bg-white text-[#64748B] hover:border-[#94A3B8] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                        )}
                      >
                        <Stamp className="h-3.5 w-3.5" />
                        <span>{sampleStampOn ? "文档：样页" : "文档：正式稿"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPrintCheckMode((prev) => !prev)}
                        aria-expanded={printCheckMode}
                        title="点击展开 A4 打印边界检查与纵/横向排版切换"
                        className={cn(
                          "tabular-nums-sans inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium shadow-2xs transition-all hover:shadow-xs active:scale-[0.99]",
                          printCheckMode
                            ? "border-[#93C5FD] bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#DBEAFE]"
                            : isOverflowing
                              ? "border-[#FECACA] bg-[#FEF2F2] text-[#DC2626] hover:border-[#FCA5A5] hover:bg-[#FEE2E2]"
                              : version.printOrientation === "landscape"
                                ? "border-[#A7F3D0] bg-white text-[#047857] hover:bg-[#ECFDF5]"
                                : "border-[#CBD5E1] bg-white text-[#334155] hover:border-[#93C5FD] hover:bg-[#F8FAFC] hover:text-[#1D4ED8]"
                        )}
                      >
                        <Printer className="h-3.5 w-3.5" />
                        <span>
                          {printCheckMode
                            ? "收起纸张检查"
                            : isOverflowing
                              ? "A4 竖版 · 右列超界"
                              : version.printOrientation === "landscape"
                                ? "A4 横向 · 1页容纳"
                                : "A4 纵向 · 纸张检查"}
                        </span>
                        {printCheckMode ? (
                          <ChevronUp className="h-3 w-3 opacity-80" />
                        ) : (
                          <ChevronDown className="h-3 w-3 opacity-75" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Title & Subtitle Block */}
                <div data-block-id="docTitle" className={blockClass("docTitle")}>
                  {renderBlockAccent("docTitle")}
                  <HighlightedTextField
                    value={version.docTitle}
                    onChange={(v) => onPatchVersion({ docTitle: v })}
                    issues={issuesFor("docTitle")}
                    minRows={1}
                    onClickHighlight={onSelectIssue}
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
                </div>

                {/* Intro Block */}
                <div
                  data-block-id="introText"
                  className={blockClass("introText")}
                >
                  {renderBlockAccent("introText")}
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-medium text-[#94A3B8]">
                      导语说明
                    </span>
                    <InlineBlockPolishBar
                      blockId="introText"
                      blockLabel="导语说明"
                      text={version.introText}
                      version={version}
                      materialsSummary={materialsSummary}
                      canUndo={typeof blockUndoMap[undoKeyFor("introText")] === "string"}
                      onApplyText={(nextText) => {
                        setBlockUndoMap((prev) => ({
                          ...prev,
                          [undoKeyFor("introText")]: version.introText,
                        }));
                        onPatchVersion({ introText: nextText });
                        triggerAiFlash(["introText"]);
                      }}
                      onUndo={() => {
                        const key = undoKeyFor("introText");
                        const prevText = blockUndoMap[key];
                        if (typeof prevText !== "string") return;
                        onPatchVersion({ introText: prevText });
                        setBlockUndoMap((prev) => {
                          const next = { ...prev };
                          delete next[key];
                          return next;
                        });
                        toast.info("已撤回「导语说明」的 AI 改写");
                      }}
                    />
                  </div>
                  <HighlightedTextField
                    value={version.introText}
                    onChange={(v) => onPatchVersion({ introText: v })}
                    issues={issuesFor("introText")}
                    minRows={2}
                    onClickHighlight={onSelectIssue}
                    className="text-[13.5px] leading-[1.75] text-[#334155]"
                    ariaLabel="导语说明"
                  />
                </div>

                {/* Generic / Underwater Video Timecode Index + Real MP4 Player */}
                {version.inspectionRows && version.inspectionRows.length > 0 ? (
                  <div
                    data-block-id="inspectionRows"
                    className={blockClass("inspectionRows")}
                  >
                    {renderBlockAccent("inspectionRows")}
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <input
                        value={
                          version.videoIndexTitle ?? DEFAULT_VIDEO_INDEX_TITLE
                        }
                        onChange={(e) =>
                          onPatchVersion({ videoIndexTitle: e.target.value })
                        }
                        aria-label="视频索引表标题"
                        className="min-w-[160px] flex-1 bg-transparent text-[13px] font-semibold text-[#0F172A] outline-none focus:rounded focus:bg-[#F8FAFC] focus:px-1"
                      />
                      <div className="flex shrink-0 items-center gap-1.5">
                        <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 text-[10.5px] font-medium">
                          <button
                            type="button"
                            onClick={() => {
                              onPatchVersion(
                                {
                                  videoIndexMode: "compact",
                                  issues: version.issues.map((i) =>
                                    i.category === "layout_overflow" &&
                                    i.targetBlockId === "inspectionRows"
                                      ? { ...i, resolved: true }
                                      : i
                                  ),
                                },
                                { skipDirty: true }
                              );
                              toast.info("已切换为极简打点模式（2 列）");
                            }}
                            className={cn(
                              "rounded-md px-2 py-0.5 transition-colors",
                              version.videoIndexMode === "compact"
                                ? "bg-white text-[#1D4ED8] shadow-2xs"
                                : "text-[#64748B] hover:text-[#0F172A]"
                            )}
                          >
                            极简打点 (2列)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onPatchVersion({ videoIndexMode: "full" });
                              toast.info("已展开完整索引表（7 列）");
                            }}
                            className={cn(
                              "rounded-md px-2 py-0.5 transition-colors",
                              version.videoIndexMode !== "compact"
                                ? "bg-white text-[#1D4ED8] shadow-2xs"
                                : "text-[#64748B] hover:text-[#0F172A]"
                            )}
                          >
                            完整索引表 (7列)
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            onClearLocalVideo?.();
                            onChangeAppendixFrames?.([]);
                            onPatchVersion(
                              {
                                inspectionRows: undefined,
                                videoIndexTitle: undefined,
                                videoIndexColumns: undefined,
                                videoIndexMode: undefined,
                                issues: version.issues.map((i) =>
                                  i.category === "layout_overflow" &&
                                  i.targetBlockId === "inspectionRows"
                                    ? { ...i, resolved: true }
                                    : i
                                ),
                              },
                              {
                                skipDirty: true,
                                undoLabel: "移除模块",
                              }
                            );
                            toast.info("已移除视频画面打点模块（可在顶栏撤销）");
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-transparent px-2 py-1 text-[11px] font-medium text-[#94A3B8] transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                        >
                          <Trash2 className="h-3 w-3" />
                          移除模块
                        </button>
                      </div>
                    </div>
                    <div className="relative">
                      {hasWideVideo && version.printOrientation === "portrait" ? (
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2]/90 px-3 py-2 text-[11.5px] text-[#991B1B]">
                          <span className="inline-flex items-center gap-1.5 font-medium">
                            <Scissors className="h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
                            <span>
                              <strong>A4 纵向打印裁切预警</strong>：当前 7 列宽表最右侧「{overflowingRightColName}」等列超出纵向纸面，打印将缺失最右列
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={switchToLandscape}
                            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[#DC2626] px-2.5 py-1 text-[11px] font-semibold text-white shadow-2xs transition-colors hover:bg-[#B91C1C]"
                          >
                            切换 A4 横向 (1页完整容纳)
                          </button>
                        </div>
                      ) : null}

                      <div className="relative">
                        {hasWideVideo && version.printOrientation === "portrait" ? (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute top-0 right-0 bottom-0 z-10 hidden w-[112px] border-l-2 border-dashed border-[#DC2626] bg-gradient-to-r from-[#FEF2F2]/45 to-[#FEE2E2]/70 sm:flex sm:flex-col sm:items-center sm:justify-end sm:pb-4"
                          >
                            <span className="mb-1 inline-flex items-center gap-1 rounded-md border border-[#FCA5A5] bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-[#DC2626] shadow-2xs">
                              <Scissors className="h-2.5 w-2.5" />
                              纵向裁切区
                            </span>
                          </div>
                        ) : null}

                        <InspectionVideoBlock
                          rows={version.inspectionRows}
                          columns={
                            version.videoIndexColumns ??
                            DEFAULT_VIDEO_INDEX_COLUMNS
                          }
                          mode={version.videoIndexMode ?? "full"}
                          enableUnderwaterSim={project.id === "ct-26110"}
                          projectName={project.name}
                          version={version}
                          updatedAt={project.updatedAt}
                          localVideo={localVideo}
                          onMountLocalVideo={onMountLocalVideo}
                          onClearLocalVideo={onClearLocalVideo}
                          appendixFrames={appendixFrames}
                          onChangeAppendixFrames={onChangeAppendixFrames}
                          onChangeRows={(rows) =>
                            onPatchVersion({ inspectionRows: rows })
                          }
                          onChangeColumns={(videoIndexColumns) =>
                            onPatchVersion({ videoIndexColumns })
                          }
                        />
                      </div>
                    </div>
                  </div>
                ) : null}

                {/* Generic Editable Table */}
                {version.genericTable ? (
                  <div
                    data-block-id="genericTable"
                    className={blockClass("genericTable")}
                  >
                    {renderBlockAccent("genericTable")}
                    {hasWideGenericTable &&
                    version.printOrientation === "portrait" ? (
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2]/90 px-3 py-2 text-[11.5px] text-[#991B1B]">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <Scissors className="h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
                          <span>
                            <strong>A4 纵向打印裁切预警</strong>：右侧「{overflowingRightColName}」列超出纵向纸面
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={switchToLandscape}
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[#DC2626] px-2.5 py-1 text-[11px] font-semibold text-white shadow-2xs transition-colors hover:bg-[#B91C1C]"
                        >
                          切换 A4 横向完整容纳
                        </button>
                      </div>
                    ) : null}
                    <div className="relative">
                      {hasWideGenericTable &&
                      version.printOrientation === "portrait" ? (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute top-0 right-0 bottom-0 z-10 hidden w-[108px] border-l-2 border-dashed border-[#DC2626] bg-gradient-to-r from-[#FEF2F2]/45 to-[#FEE2E2]/70 sm:flex sm:flex-col sm:items-center sm:justify-end sm:pb-3"
                        >
                          <span className="rounded-md border border-[#FCA5A5] bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-[#DC2626] shadow-2xs">
                            纵向裁切区
                          </span>
                        </div>
                      ) : null}
                      <GenericTableBlock
                        table={version.genericTable}
                        onChange={(genericTable) =>
                          onPatchVersion({ genericTable })
                        }
                        onRemoveBlock={() => {
                          onPatchVersion(
                            { genericTable: undefined },
                            { undoLabel: "移除模块" }
                          );
                          toast.info("已移除明细表格模块（可在顶栏撤销）");
                        }}
                      />
                    </div>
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
                      onChangeItems={(quoteItems) =>
                        onPatchVersion({ quoteItems })
                      }
                      onChangeWechatDraft={(wechatReplyDraft) =>
                        onPatchVersion({ wechatReplyDraft })
                      }
                      onRemoveBlock={() => {
                        onPatchVersion(
                          {
                            quoteItems: undefined,
                            quoteHeader: undefined,
                            wechatReplyDraft: undefined,
                          },
                          { undoLabel: "移除模块" }
                        );
                        toast.info("已移除分项报价单模块（可在顶栏撤销）");
                      }}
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
                      project={project}
                      version={version}
                      board={version.internalDealBoard}
                      onChangeBoard={(internalDealBoard) =>
                        onPatchVersion({ internalDealBoard })
                      }
                      onUpdateOpportunity={onUpdateOpportunity}
                      onConvertOpportunity={onConvertOpportunity}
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
                          className="min-w-0 flex-1 bg-transparent text-[14px] font-semibold text-[#0F172A] outline-none"
                        />
                        <div className="flex shrink-0 items-center gap-1">
                          <InlineBlockPolishBar
                            blockId={sec.id}
                            blockLabel={sec.heading || "正文段落"}
                            text={sec.body}
                            version={version}
                            materialsSummary={materialsSummary}
                            canUndo={
                              typeof blockUndoMap[undoKeyFor(sec.id)] === "string"
                            }
                            onApplyText={(nextText) => {
                              setBlockUndoMap((prev) => ({
                                ...prev,
                                [undoKeyFor(sec.id)]: sec.body,
                              }));
                              onPatchVersion({
                                sections: version.sections.map((s) =>
                                  s.id === sec.id ? { ...s, body: nextText } : s
                                ),
                              });
                              triggerAiFlash([sec.id]);
                            }}
                            onUndo={() => {
                              const key = undoKeyFor(sec.id);
                              const prevText = blockUndoMap[key];
                              if (typeof prevText !== "string") return;
                              onPatchVersion({
                                sections: version.sections.map((s) =>
                                  s.id === sec.id ? { ...s, body: prevText } : s
                                ),
                              });
                              setBlockUndoMap((prev) => {
                                const next = { ...prev };
                                delete next[key];
                                return next;
                              });
                              toast.info(`已撤回「${sec.heading || "段落"}」的 AI 改写`);
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              onPatchVersion(
                                {
                                  sections: version.sections.filter(
                                    (s) => s.id !== sec.id
                                  ),
                                },
                                { undoLabel: "删除段落" }
                              );
                              toast.info("已删除正文段落（可在顶栏撤销）");
                            }}
                            aria-label="删除段落"
                            className="rounded p-1 text-[#94A3B8] opacity-0 transition-opacity group-hover:opacity-100 hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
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
                        onClickHighlight={onSelectIssue}
                        className="mt-1 text-[13px] leading-[1.75] text-[#475569]"
                      />
                    </div>
                  ))}

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleAddSection}
                      className="inline-flex items-center gap-1 rounded-lg border border-dashed border-[#CBD5E1] bg-transparent px-3 py-1.5 text-[11px] font-medium text-[#64748B] hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      添加正文段落
                    </button>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 rounded-lg border border-dashed border-[#CBD5E1] bg-transparent px-3 py-1.5 text-[11px] font-medium text-[#64748B] transition-colors hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          插入可选模块
                          <ChevronDown className="h-3 w-3 opacity-70" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="start"
                        className="w-[268px] border-[#E2E8F0] bg-white p-1.5 shadow-lg"
                      >
                        <DropdownMenuLabel className="px-2 py-1 text-[10.5px] font-medium text-[#64748B]">
                          按需挂载（随时可整块移除）
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator className="bg-[#F1F5F9]" />

                        <DropdownMenuItem
                          disabled={Boolean(version.genericTable)}
                          onClick={() => {
                            onPatchVersion({
                              genericTable: {
                                id: `tbl-${Date.now().toString(36)}`,
                                title: "关键事项与核对明细",
                                columns: ["事项/模块", "状态", "说明与备注"],
                                rows: [
                                  ["核心范围确认", "待核对", "可点击单元格直接修改"],
                                  ["交付节点约定", "进行中", "支持新增行、增删列与改列头"],
                                ],
                              },
                            });
                            toast.success("已插入通用明细表格");
                          }}
                          className="flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-2"
                        >
                          <Table2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between text-[12px] font-medium text-[#0F172A]">
                              <span>通用明细表格</span>
                              {version.genericTable ? (
                                <span className="text-[10px] text-[#94A3B8]">
                                  已添加
                                </span>
                              ) : null}
                            </div>
                            <div className="text-[10.5px] text-[#64748B]">
                              支持改列头、增删行列，适合清单与对比
                            </div>
                          </div>
                        </DropdownMenuItem>

                        <DropdownMenuItem
                          disabled={Boolean(
                            version.quoteItems && version.quoteItems.length > 0
                          )}
                          onClick={() => {
                            onPatchVersion({
                              quoteHeader:
                                version.role === "partner"
                                  ? "待填写合作方抬头"
                                  : version.quoteHeader,
                              quoteItems: [
                                {
                                  id: `q-${Date.now().toString(36)}-1`,
                                  name: "标准方案包",
                                  spec: "可编辑规格与参考金额",
                                  qty: 1,
                                  unitPrice: 0,
                                },
                                {
                                  id: `q-${Date.now().toString(36)}-2`,
                                  name: "待确认选配项",
                                  spec: "价格待内部核实后填写",
                                  qty: 1,
                                  unitPrice: null,
                                  pendingNote: "暂留空挂起，核实后再填价",
                                },
                              ],
                            });
                            toast.success("已插入分项报价单模块");
                          }}
                          className="flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-2"
                        >
                          <Receipt className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between text-[12px] font-medium text-[#0F172A]">
                              <span>分项报价单</span>
                              {version.quoteItems &&
                              version.quoteItems.length > 0 ? (
                                <span className="text-[10px] text-[#94A3B8]">
                                  已添加
                                </span>
                              ) : null}
                            </div>
                            <div className="text-[10.5px] text-[#64748B]">
                              {version.role === "client"
                                ? "对外白标版插入后请注意价格隔离"
                                : "含小计核算与待确认挂起槽"}
                            </div>
                          </div>
                        </DropdownMenuItem>

                        <DropdownMenuItem
                          disabled={Boolean(
                            version.inspectionRows &&
                              version.inspectionRows.length > 0
                          )}
                          onClick={() => {
                            onPatchVersion({
                              videoIndexMode: "compact",
                              videoIndexTitle: "关键视频画面打点",
                              videoIndexColumns: [
                                ...DEFAULT_VIDEO_INDEX_COLUMNS,
                              ] as [
                                string,
                                string,
                                string,
                                string,
                                string,
                                string,
                                string,
                              ],
                              inspectionRows: createCompactVideoStarterRows(),
                            });
                            toast.success(
                              "已插入视频画面打点（极简模式），上传本地 .mp4 即可边看边记"
                            );
                          }}
                          className="flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-2"
                        >
                          <Film className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7]" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between text-[12px] font-medium text-[#0F172A]">
                              <span>视频画面打点</span>
                              {version.inspectionRows &&
                              version.inspectionRows.length > 0 ? (
                                <span className="text-[10px] text-[#94A3B8]">
                                  已添加
                                </span>
                              ) : null}
                            </div>
                            <div className="text-[10.5px] text-[#64748B]">
                              默认 2 列极简打点，按需可展开 7 列宽表
                            </div>
                          </div>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                {/* Footer Note */}
                <div
                  data-block-id="footerNote"
                  className={blockClass("footerNote")}
                >
                  {renderBlockAccent("footerNote")}
                  <div className="border-t border-[#E2E8F0] pt-3">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="text-[10px] font-medium text-[#94A3B8]">
                        页脚备注
                      </span>
                      <InlineBlockPolishBar
                        blockId="footerNote"
                        blockLabel="页脚备注"
                        text={version.footerNote}
                        version={version}
                        materialsSummary={materialsSummary}
                        popoverSide="top"
                        canUndo={
                          typeof blockUndoMap[undoKeyFor("footerNote")] === "string"
                        }
                        onApplyText={(nextText) => {
                          setBlockUndoMap((prev) => ({
                            ...prev,
                            [undoKeyFor("footerNote")]: version.footerNote,
                          }));
                          onPatchVersion({ footerNote: nextText });
                          triggerAiFlash(["footerNote"]);
                        }}
                        onUndo={() => {
                          const key = undoKeyFor("footerNote");
                          const prevText = blockUndoMap[key];
                          if (typeof prevText !== "string") return;
                          onPatchVersion({ footerNote: prevText });
                          setBlockUndoMap((prev) => {
                            const next = { ...prev };
                            delete next[key];
                            return next;
                          });
                          toast.info("已撤回「页脚备注」的 AI 改写");
                        }}
                      />
                    </div>
                    <HighlightedTextField
                      value={version.footerNote}
                      onChange={(v) => onPatchVersion({ footerNote: v })}
                      issues={issuesFor("footerNote")}
                      minRows={1}
                      onClickHighlight={onSelectIssue}
                      className="text-[12px] leading-relaxed text-[#64748B]"
                      ariaLabel="页脚备注"
                    />
                  </div>
                </div>

                {/* 纸张底部物理规格与 1 页篇幅标尺 */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-[#E2E8F0] pt-3 text-[11px] text-[#64748B]">
                  <span className="tabular-nums-sans inline-flex items-center gap-1.5">
                    <Printer className="h-3 w-3 text-[#94A3B8]" />
                    纸张规格：
                    {version.printOrientation === "landscape"
                      ? "A4 横向 (297 × 210 mm)"
                      : "A4 纵向 (210 × 297 mm)"}
                  </span>

                  {isOverflowing ? (
                    <button
                      type="button"
                      onClick={switchToLandscape}
                      className="inline-flex cursor-pointer items-center gap-1 font-semibold text-[#DC2626] hover:underline"
                    >
                      <Scissors className="h-3 w-3" />
                      宽表最右列超出纵向纸面 · 点击切为 A4 横向
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      {isDirty && onGoToAudit ? (
                        <button
                          type="button"
                          onClick={onGoToAudit}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 text-[10.5px] font-semibold text-[#B45309] transition-colors hover:bg-[#FEF3C7]"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />
                          文稿已变动 · 去发前复检
                        </button>
                      ) : null}
                      <span className="tabular-nums-sans inline-flex items-center gap-1 font-medium text-[#047857]">
                        <FileCheck2 className="h-3.5 w-3.5 text-[#059669]" />
                        篇幅预估：共 {estimatedPages} 页 A4
                        {estimatedPages === 1 ? "（符合一页纸交付要求）" : ""}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
