"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  FileType2,
  MessageSquareText,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getRoleMeta } from "@/lib/role-meta";
import { SampleEngineeringStamp } from "@/components/workspace/SampleEngineeringStamp";
import {
  estimateA4PageCount,
  formatEngineeringHeaderMeta,
} from "@/lib/export-naming";
import { exportVersionToPdf } from "@/lib/export-pdf";
import { exportVersionToDocx } from "@/lib/export-docx";
import { DEFAULT_VIDEO_INDEX_COLUMNS } from "@/lib/video-index-defaults";
import type { ExportHistoryItem } from "@/types/flowview";

interface HistoryPreviewModalProps {
  item: ExportHistoryItem | null;
  onClose: () => void;
}

export function HistoryPreviewModal({
  item,
  onClose,
}: HistoryPreviewModalProps) {
  const [viewMode, setViewMode] = useState<"structured" | "raw">("structured");

  if (!item) return null;

  const roleMeta = getRoleMeta(item.role);
  const snap = item.versionSnapshot;
  const headerMeta = formatEngineeringHeaderMeta(snap);
  const pageCount = estimateA4PageCount(snap);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(item.snapshotText);
      toast.success("已复制快照纯文本到剪贴板");
    } catch {
      toast.error("复制失败，请手动选中复制");
    }
  };

  const handleRedownload = async () => {
    try {
      if (item.format === "pdf") {
        const saved = await exportVersionToPdf(
          item.projectName,
          item.versionSnapshot,
          { customFileName: item.fileName }
        );
        toast.success(`已基于快照重新生成 PDF：${saved}`);
      } else if (item.format === "docx") {
        const saved = await exportVersionToDocx(
          item.projectName,
          item.versionSnapshot,
          { customFileName: item.fileName }
        );
        toast.success(`已基于快照重新生成 Word：${saved}`);
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "重新生成文件失败，请重试"
      );
    }
  };

  const formatIcon =
    item.format === "pdf" ? (
      <FileText className="h-4 w-4 text-[#DC2626]" />
    ) : item.format === "docx" ? (
      <FileType2 className="h-4 w-4 text-[#2563EB]" />
    ) : (
      <MessageSquareText className="h-4 w-4 text-[#059669]" />
    );

  return (
    <Dialog open={Boolean(item)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[88vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-[660px]">
        <DialogHeader className="border-b border-[#E2E8F0] px-6 pt-5 pb-4">
          <DialogTitle className="flex items-center gap-2 text-[16px] font-semibold text-[#0F172A]">
            {formatIcon}
            导出快照 · {item.projectName}
          </DialogTitle>
          <DialogDescription className="sr-only">
            查看历史导出记录的结构化版本快照或纯文本摘要
          </DialogDescription>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium",
                roleMeta.bgColor,
                roleMeta.textColor
              )}
            >
              <span className={cn("h-1.5 w-1.5 rounded-full", roleMeta.dotColor)} />
              {item.versionName}
            </span>
            <span className="tabular-nums-sans rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[#475569]">
              {item.format.toUpperCase()} · {item.exportedAt}
            </span>
            {item.fileName ? (
              <span className="max-w-[260px] truncate rounded-full bg-[#EFF6FF] px-2 py-0.5 font-mono text-[10.5px] text-[#1D4ED8]">
                {item.fileName}
              </span>
            ) : null}
            {item.compliancePassed ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2 py-0.5 font-medium text-[#059669]">
                <CheckCircle2 className="h-3 w-3" /> 合规已脱敏
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFFBEB] px-2 py-0.5 font-medium text-[#D97706]">
                <AlertTriangle className="h-3 w-3" /> 含风险强制导出
              </span>
            )}
          </div>
        </DialogHeader>

        <div className="flex items-center justify-between border-b border-[#F1F5F9] bg-[#F8FAFC] px-6 py-2">
          <span className="text-[11px] font-medium text-[#64748B]">
            轻量化结构化快照（不占用 localStorage 二进制空间）
          </span>
          <div className="flex rounded-lg bg-[#E2E8F0]/70 p-0.5 text-[11px] font-medium">
            <button
              type="button"
              onClick={() => setViewMode("structured")}
              className={cn(
                "rounded-md px-2.5 py-1 transition-colors",
                viewMode === "structured"
                  ? "bg-white text-[#0F172A] shadow-xs"
                  : "text-[#64748B]"
              )}
            >
              结构化预览
            </button>
            <button
              type="button"
              onClick={() => setViewMode("raw")}
              className={cn(
                "rounded-md px-2.5 py-1 transition-colors",
                viewMode === "raw"
                  ? "bg-white text-[#0F172A] shadow-xs"
                  : "text-[#64748B]"
              )}
            >
              纯文本摘要
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {viewMode === "raw" ? (
            <pre className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 font-sans text-[13px] leading-relaxed whitespace-pre-wrap text-[#1E293B]">
              {item.snapshotText}
            </pre>
          ) : (
            <div className="flowview-paper-shadow relative space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
              {headerMeta.sampleEnabled ? (
                <SampleEngineeringStamp
                  compact
                  className="absolute top-10 right-4 z-10"
                />
              ) : null}
              <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2 text-[11px] text-[#64748B]">
                <span className="font-medium text-[#334155]">
                  {snap.docHeaderBrand}
                </span>
                <span className="tabular-nums-sans">
                  {headerMeta.docStatusLabel} · 第 1 页 / 共 {pageCount} 页
                </span>
              </div>

              <div className={cn(headerMeta.sampleEnabled && "pr-28")}>
                <h3 className="text-[17px] font-bold text-[#0F172A]">
                  {snap.docTitle}
                </h3>
                {snap.docSubtitle ? (
                  <p className="mt-0.5 text-[12px] text-[#64748B]">
                    {snap.docSubtitle}
                  </p>
                ) : null}
              </div>

              <p className="text-[13px] leading-relaxed text-[#334155]">
                {snap.introText}
              </p>

              {snap.inspectionRows && snap.inspectionRows.length > 0 ? (
                <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
                  {snap.videoIndexMode === "compact" ? (
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-[#F8FAFC] text-[#475569]">
                        <tr>
                          <th className="w-[100px] px-2.5 py-2 font-semibold">
                            时间码
                          </th>
                          <th className="px-2.5 py-2 font-semibold">
                            关键画面说明
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F9]">
                        {snap.inspectionRows.map((row) => (
                          <tr key={row.id}>
                            <td className="font-mono-tabular px-2.5 py-1.5 text-[#0284C7]">
                              {row.videoTimecode}
                            </td>
                            <td className="px-2.5 py-1.5 text-[#475569]">
                              {row.summary}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-[#F8FAFC] text-[#475569]">
                        <tr>
                          <th className="px-2.5 py-2 font-semibold">
                            {(snap.videoIndexColumns ?? DEFAULT_VIDEO_INDEX_COLUMNS)[0]}
                          </th>
                          <th className="px-2.5 py-2 font-semibold">
                            {(snap.videoIndexColumns ?? DEFAULT_VIDEO_INDEX_COLUMNS)[1]}
                          </th>
                          <th className="px-2.5 py-2 font-semibold">
                            {(snap.videoIndexColumns ?? DEFAULT_VIDEO_INDEX_COLUMNS)[2]}
                          </th>
                          <th className="px-2.5 py-2 font-semibold">
                            {(snap.videoIndexColumns ?? DEFAULT_VIDEO_INDEX_COLUMNS)[5]}
                          </th>
                          <th className="px-2.5 py-2 font-semibold">
                            {(snap.videoIndexColumns ?? DEFAULT_VIDEO_INDEX_COLUMNS)[6]}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F9]">
                        {snap.inspectionRows.map((row) => (
                          <tr key={row.id}>
                            <td className="px-2.5 py-1.5">{row.bridgeName}</td>
                            <td className="font-mono-tabular px-2.5 py-1.5 font-medium">
                              {row.pierCode}
                            </td>
                            <td className="px-2.5 py-1.5">{row.orientation}</td>
                            <td className="font-mono-tabular px-2.5 py-1.5 text-[#0284C7]">
                              {row.videoTimecode}
                            </td>
                            <td className="px-2.5 py-1.5 text-[#475569]">
                              {row.summary}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              ) : null}

              {snap.genericTable ? (
                <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-[#F8FAFC] text-[#475569]">
                      <tr>
                        {snap.genericTable.columns.map((col) => (
                          <th key={col} className="px-2.5 py-2 font-semibold">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {snap.genericTable.rows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="px-2.5 py-1.5">
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}

              {snap.sections.map((sec) => (
                <div key={sec.id} className="space-y-1">
                  <h4 className="text-[13px] font-semibold text-[#0F172A]">
                    {sec.heading}
                  </h4>
                  <p className="text-[12px] leading-relaxed whitespace-pre-line text-[#475569]">
                    {sec.body}
                  </p>
                </div>
              ))}

              <div className="border-t border-[#F1F5F9] pt-3 text-[11px] text-[#64748B]">
                {snap.footerNote}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-6 py-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleCopy()}
            className="gap-1.5 rounded-lg text-[12px]"
          >
            <Copy className="h-3.5 w-3.5" />
            一键复制文本
          </Button>
          {item.format !== "wechat" ? (
            <Button
              size="sm"
              onClick={() => void handleRedownload()}
              className="gap-1.5 rounded-lg bg-[#2563EB] text-[12px] text-white hover:bg-[#1D4ED8]"
            >
              <Download className="h-3.5 w-3.5" />
              重新下载 {item.format.toUpperCase()}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
