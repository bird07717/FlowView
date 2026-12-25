"use client";

import { Check, Copy, FileText, FileType2, Link2, Lock } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { InspectionVideoBlock } from "@/components/workspace/InspectionVideoBlock";
import { GenericTableBlock } from "@/components/workspace/GenericTableBlock";
import { QuoteSheetBlock } from "@/components/workspace/QuoteSheetBlock";
import type { Project, ProjectVersion } from "@/types/flowview";

interface SharePreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: Project;
  version: ProjectVersion;
  onRequestExport: (format: "pdf" | "docx" | "wechat") => void;
}

export function SharePreviewModal({
  open,
  onOpenChange,
  project,
  version,
  onRequestExport,
}: SharePreviewModalProps) {
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyShareLink = async () => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/workspace/${project.id}?preview=1&version=${encodeURIComponent(version.id)}`
        : "";
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      toast.success("已复制纯净客户预览链接");
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      toast.error("链接复制失败");
    }
  };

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
              无编辑栏、无审校提示条、无原厂多余标识；保留照片↔视频时间轴联动交互。
            </DialogDescription>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 pr-6">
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
              {copiedLink ? "已复制链接" : "复制分享链接"}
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
          <div className="flowview-paper-shadow mx-auto max-w-[900px] space-y-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-10">
            <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3 text-[12px] text-[#64748B]">
              <span className="font-medium text-[#334155]">
                {version.docHeaderBrand}
              </span>
              <span className="font-mono-tabular text-[11px]">
                只读交付件 · {version.printOrientation === "landscape" ? "A4 横向" : "A4 纵向"}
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
              <InspectionVideoBlock rows={version.inspectionRows} readOnly />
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
