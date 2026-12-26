"use client";

import { useState } from "react";
import { Download, FileText, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  InspectionVideoBlock,
  type SharedLocalVideo,
} from "@/components/workspace/InspectionVideoBlock";
import { GenericTableBlock } from "@/components/workspace/GenericTableBlock";
import { QuoteSheetBlock } from "@/components/workspace/QuoteSheetBlock";
import { SampleEngineeringStamp } from "@/components/workspace/SampleEngineeringStamp";
import {
  buildSafeExportFileName,
  estimateA4PageCount,
  formatEngineeringHeaderMeta,
} from "@/lib/export-naming";
import { exportVersionToPdf } from "@/lib/export-pdf";
import { DEFAULT_VIDEO_INDEX_TITLE } from "@/lib/video-index-defaults";
import { cn } from "@/lib/utils";
import type { Project, ProjectVersion } from "@/types/flowview";

interface IsolatedClientPreviewPageProps {
  project: Project;
  version: ProjectVersion;
  localVideo?: SharedLocalVideo | null;
}

/**
 * 真·物理隔离的客户只读单页视图（?preview=1&version=...）
 * 完全剥离左侧导航、多版本切换栏、右侧 AI 审校栏与任何内部商机/报价面板，
 * 确保链接转发给终端业主或外部合作方时 100% 不串台。
 */
export function IsolatedClientPreviewPage({
  project,
  version,
  localVideo,
}: IsolatedClientPreviewPageProps) {
  const [downloading, setDownloading] = useState(false);

  const headerMeta = formatEngineeringHeaderMeta(version, project.updatedAt);
  const pageCount = estimateA4PageCount(version);
  const isLandscape = version.printOrientation === "landscape";

  const handleDownloadPdf = async () => {
    if (downloading) return;
    setDownloading(true);
    const { defaultBaseName } = buildSafeExportFileName(
      project.name,
      version,
      project.updatedAt
    );
    try {
      toast.loading("正在生成 PDF 文档...", { id: "client-pdf" });
      const savedName = await exportVersionToPdf(project.name, version, {
        customFileName: defaultBaseName,
        updatedAt: project.updatedAt,
      });
      toast.success(`已下载：${savedName}`, { id: "client-pdf" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "下载失败，请稍后重试", {
        id: "client-pdf",
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F1F5F9] text-[#0F172A]">
      {/* 纯净外部收件顶栏：无返回内部工作台入口、无其他版本暴露 */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1080px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
              <FileText className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-[13.5px] font-semibold text-[#0F172A]">
                {version.docTitle || project.name}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
                <span>{version.docHeaderBrand}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1 text-[#059669]">
                  <ShieldCheck className="h-3 w-3" />
                  只读交付件（独立访问视图）
                </span>
              </div>
            </div>
          </div>

          <Button
            type="button"
            size="sm"
            disabled={downloading}
            onClick={() => void handleDownloadPdf()}
            className="h-8 gap-1.5 bg-[#0F172A] text-[12px] font-medium text-white hover:bg-[#1E293B]"
          >
            <Download className="h-3.5 w-3.5" />
            {downloading ? "正在导出..." : "下载 PDF 文件"}
          </Button>
        </div>
      </header>

      <main className="px-4 py-6 sm:px-6 sm:py-9">
        <article
          className={cn(
            "flowview-paper-shadow relative mx-auto space-y-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-10",
            isLandscape ? "max-w-[1040px]" : "max-w-[780px]"
          )}
        >
          {headerMeta.sampleEnabled ? (
            <SampleEngineeringStamp className="absolute top-12 right-6 z-10 sm:top-14 sm:right-10" />
          ) : null}

          {/* 真实工程文档页眉 */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3 text-[12px] text-[#64748B]">
            <span className="font-medium text-[#334155]">
              {version.docHeaderBrand}
            </span>
            <span className="tabular-nums-sans text-[11.5px] text-[#64748B]">
              {headerMeta.docStatusLabel} · {headerMeta.dateText} · 第 1 页 / 共{" "}
              {pageCount} 页
            </span>
          </div>

          <div className={cn(headerMeta.sampleEnabled && "sm:pr-36")}>
            <h1 className="text-[22px] leading-snug font-bold tracking-tight text-[#0F172A] sm:text-[25px]">
              {version.docTitle}
            </h1>
            {version.docSubtitle ? (
              <p className="mt-1 text-[13px] text-[#64748B]">
                {version.docSubtitle}
              </p>
            ) : null}
          </div>

          {version.introText ? (
            <p className="rounded-xl border border-[#E2E8F0]/80 bg-[#F8FAFC] p-4 text-[13.5px] leading-relaxed text-[#334155]">
              {version.introText}
            </p>
          ) : null}

          {version.inspectionRows && version.inspectionRows.length > 0 ? (
            <div className="space-y-2.5">
              <h2 className="text-[14px] font-semibold text-[#0F172A]">
                {version.videoIndexTitle || DEFAULT_VIDEO_INDEX_TITLE}
              </h2>
              <InspectionVideoBlock
                rows={version.inspectionRows}
                columns={version.videoIndexColumns}
                mode={version.videoIndexMode ?? "full"}
                localVideo={localVideo}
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
              <p className="text-[13.5px] leading-relaxed whitespace-pre-line text-[#475569]">
                {sec.body}
              </p>
            </div>
          ))}

          {version.footerNote ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-4 text-[12px] text-[#64748B]">
              <span>{version.footerNote}</span>
              <span className="tabular-nums-sans text-[11px] text-[#94A3B8]">
                页码 1 / {pageCount}
              </span>
            </div>
          ) : null}
        </article>
      </main>
    </div>
  );
}
