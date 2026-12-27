"use client";

import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  FileText,
  FileType2,
  Link2,
  Lock,
  MessageSquareQuote,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  InspectionVideoBlock,
  type SharedLocalVideo,
} from "@/components/workspace/InspectionVideoBlock";
import { GenericTableBlock } from "@/components/workspace/GenericTableBlock";
import { QuoteSheetBlock } from "@/components/workspace/QuoteSheetBlock";
import { MessageCraftToolbar } from "@/components/workspace/MessageCraftToolbar";
import {
  estimateA4PageCount,
  formatEngineeringHeaderMeta,
} from "@/lib/export/export-naming";
import { buildOutboundCompanionNote } from "@/lib/domain/sales-collab-kit";
import { DEFAULT_VIDEO_INDEX_TITLE } from "@/lib/domain/video-index-defaults";
import type {
  Project,
  ProjectVersion,
  VideoAppendixFrame,
} from "@/types/flowview";

interface SharePreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: Project;
  version: ProjectVersion;
  localVideo?: SharedLocalVideo | null;
  appendixFrames?: VideoAppendixFrame[];
  onGoToAudit?: () => void;
  onRequestExport: (format: "pdf" | "docx" | "wechat") => void;
}

export function SharePreviewModal({
  open,
  onOpenChange,
  project,
  version,
  localVideo,
  appendixFrames,
  onGoToAudit,
  onRequestExport,
}: SharePreviewModalProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCompanion, setCopiedCompanion] = useState(false);
  const [companionExpanded, setCompanionExpanded] = useState(false);
  const companion = buildOutboundCompanionNote(project, version);
  const [companionDraft, setCompanionDraft] = useState(companion.message);

  useEffect(() => {
    setCompanionDraft(buildOutboundCompanionNote(project, version).message);
    setCompanionExpanded(false);
  }, [project, version]);

  const handleCopyCompanion = async () => {
    try {
      await navigator.clipboard.writeText(companionDraft);
      setCopiedCompanion(true);
      toast.success("已复制伴随发送话术，可直接粘贴发给对方");
      window.setTimeout(() => setCopiedCompanion(false), 1800);
    } catch {
      toast.error("复制话术失败");
    }
  };

  const handleCopyShareLink = async () => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/workspace/${project.id}?preview=1&version=${encodeURIComponent(version.id)}`
        : "";
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      if (companion.hasUnresolvedRisks) {
        toast.warning(
          `已复制隔离链接，但正文仍有 ${companion.unresolvedCount} 项风险未修复，外发前建议先处理`
        );
      } else {
        toast.success("已复制物理隔离客户链接（对方打开仅可见当前单版本）");
      }
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      toast.error("链接复制失败");
    }
  };

  const handleOpenIsolatedTab = () => {
    if (typeof window === "undefined") return;
    if (companion.hasUnresolvedRisks) {
      toast.warning(
        `当前正文仍有 ${companion.unresolvedCount} 项待处理风险，外发客户前请先在「发前纠错」一键修复`
      );
    }
    const url = `${window.location.origin}/workspace/${project.id}?preview=1&version=${encodeURIComponent(version.id)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const headerMeta = formatEngineeringHeaderMeta(version, project.updatedAt);
  const pageCount = estimateA4PageCount(version);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] flex-col gap-0 overflow-hidden bg-[#F1F5F9] p-0 sm:max-w-[980px]">
        <DialogHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-white px-5 py-3">
          <div>
            <DialogTitle className="flex items-center gap-2 text-[14px] font-semibold text-[#0F172A]">
              <Lock className="h-3.5 w-3.5 text-[#059669]" />
              纯净只读分享视图（模拟客户打开效果）
            </DialogTitle>
            <DialogDescription className="text-[11px] text-[#64748B]">
              无编辑栏与内部检查提示，所见即收件人打开时的纯净效果。
            </DialogDescription>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 pr-6">
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={handleOpenIsolatedTab}
              title="在新标签页打开物理隔离的客户真实访问专页（不含任何内部栏与其他版本）"
              className="gap-1 border-[#A7F3D0] bg-[#ECFDF5]/60 text-[11px] font-medium text-[#047857] hover:bg-[#ECFDF5]"
            >
              <ExternalLink className="h-3 w-3" />
              新窗口打开隔离页
            </Button>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => void handleCopyShareLink()}
              className="gap-1 bg-white text-[11px]"
            >
              {copiedLink ? (
                <Check className="h-3 w-3 text-[#059669]" />
              ) : (
                <Link2 className="h-3 w-3" />
              )}
              {copiedLink ? "已复制链接" : "复制隔离链接"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => onRequestExport("pdf")}
              className="gap-1 bg-white text-[11px]"
            >
              <FileText className="h-3 w-3 text-[#DC2626]" />
              PDF
            </Button>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => onRequestExport("docx")}
              className="gap-1 bg-white text-[11px]"
            >
              <FileType2 className="h-3 w-3 text-[#2563EB]" />
              DOCX
            </Button>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => onRequestExport("wechat")}
              className="gap-1 bg-white text-[11px]"
            >
              <Copy className="h-3 w-3 text-[#059669]" />
              微信文本
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-5 sm:p-8">
          {/* Compact Outbound Companion Bar (Collapsed by default to maximize paper preview) */}
          <div
            className={
              companion.hasUnresolvedRisks
                ? "mx-auto mb-4 max-w-[900px] rounded-xl border border-[#FECACA] bg-gradient-to-r from-[#FEF2F2] via-white to-[#FFFBEB]/70 px-3.5 py-2.5 shadow-2xs"
                : "mx-auto mb-4 max-w-[900px] rounded-xl border border-[#BFDBFE] bg-gradient-to-r from-[#EFF6FF] via-white to-[#ECFDF5]/50 px-3.5 py-2.5 shadow-2xs"
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#2563EB] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  <MessageSquareQuote className="h-3 w-3" />
                  {companion.recipientBadge}
                </span>
                {companion.hasUnresolvedRisks ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#DC2626]">
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                    <span>{companion.guardrailNote}</span>
                    {onGoToAudit ? (
                      <button
                        type="button"
                        onClick={onGoToAudit}
                        className="ml-1 rounded bg-[#DC2626] px-1.5 py-0.5 text-[10px] font-semibold text-white hover:bg-[#B91C1C]"
                      >
                        去处理
                      </button>
                    ) : null}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#047857]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {companion.guardrailNote}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => void handleCopyCompanion()}
                  className="h-7 gap-1 border-[#93C5FD] bg-white text-[11px] font-semibold text-[#1D4ED8] hover:bg-[#EFF6FF]"
                >
                  {copiedCompanion ? (
                    <Check className="h-3 w-3 text-[#059669]" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  {copiedCompanion ? "已复制话术" : "复制开场话术"}
                </Button>
                <button
                  type="button"
                  onClick={() => setCompanionExpanded((prev) => !prev)}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 text-[11px] font-medium text-[#475569] transition-colors hover:border-[#93C5FD] hover:text-[#1D4ED8]"
                >
                  {companionExpanded ? "收起话术" : "微调话术"}
                  {companionExpanded ? (
                    <ChevronUp className="h-3 w-3" />
                  ) : (
                    <ChevronDown className="h-3 w-3" />
                  )}
                </button>
              </div>
            </div>

            {companionExpanded ? (
              <div className="mt-2.5 space-y-2 border-t border-[#E2E8F0]/80 pt-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-[#64748B]">
                    发送文件时可顺手粘贴下方微信开场话术，支持 AI 按口吻润色
                  </span>
                  <MessageCraftToolbar
                    kind="companion"
                    project={project}
                    version={version}
                    onResult={(msg) => setCompanionDraft(msg)}
                  />
                </div>
                <textarea
                  value={companionDraft}
                  onChange={(e) => setCompanionDraft(e.target.value)}
                  rows={2}
                  aria-label="伴随发送话术"
                  className="w-full resize-none rounded-xl border border-[#DBEAFE] bg-white/95 px-3 py-2 text-[12px] leading-relaxed text-[#1E293B] outline-none focus:border-[#2563EB]"
                />
              </div>
            ) : null}
          </div>

          <div className="flowview-paper-shadow relative mx-auto max-w-[900px] space-y-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-10">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3 text-[12px] text-[#64748B]">
              <span className="font-medium text-[#334155]">
                {version.docHeaderBrand}
              </span>
              <span className="tabular-nums-sans text-[11px]">
                {headerMeta.docStatusLabel} · {headerMeta.dateText} · 第 1 页 / 共 {pageCount} 页
              </span>
            </div>

            <div>
              <h1 className="text-[24px] font-bold tracking-tight text-[#0F172A]">
                {version.docTitle}
              </h1>
              {version.docSubtitle ? (
                <p className="mt-1 text-[13px] text-[#64748B]">
                  {version.docSubtitle}
                </p>
              ) : null}
            </div>

            <p className="rounded-xl bg-[#F8FAFC] p-4 text-[13px] leading-relaxed text-[#334155]">
              {version.introText}
            </p>

            {version.inspectionRows && version.inspectionRows.length > 0 ? (
              <div className="space-y-2">
                <h2 className="text-[14px] font-semibold text-[#0F172A]">
                  {version.videoIndexTitle || DEFAULT_VIDEO_INDEX_TITLE}
                </h2>
                <InspectionVideoBlock
                  rows={version.inspectionRows}
                  columns={version.videoIndexColumns}
                  mode={version.videoIndexMode ?? "full"}
                  projectName={project.name}
                  version={version}
                  updatedAt={project.updatedAt}
                  localVideo={localVideo}
                  appendixFrames={appendixFrames}
                  enableUnderwaterSim={project.id === "ct-26110"}
                  readOnly
                />
              </div>
            ) : null}

            {version.genericTable ? (
              <GenericTableBlock table={version.genericTable} readOnly />
            ) : null}

            {version.quoteItems && version.quoteItems.length > 0 ? (
              <QuoteSheetBlock
                quoteHeader={version.quoteHeader}
                quoteItems={version.quoteItems}
                readOnly
              />
            ) : null}

            {version.sections.map((sec) => (
              <div key={sec.id} className="space-y-1.5">
                <h2 className="text-[14px] font-semibold text-[#0F172A]">
                  {sec.heading}
                </h2>
                <p className="text-[13px] leading-relaxed whitespace-pre-line text-[#475569]">
                  {sec.body}
                </p>
              </div>
            ))}

            {version.footerNote ? (
              <div className="border-t border-[#F1F5F9] pt-4 text-[12px] text-[#64748B]">
                {version.footerNote}
              </div>
            ) : null}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
