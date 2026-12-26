"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  FileType2,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stamp,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  buildSafeExportFileName,
  estimateA4PageCount,
  isSampleStampEnabled,
  sanitizeFileBaseName,
} from "@/lib/export-naming";
import { cn } from "@/lib/utils";
import type { AuditIssue, ProjectVersion } from "@/types/flowview";

interface ExportConfirmModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectName: string;
  updatedAt?: string;
  version: ProjectVersion;
  format: "pdf" | "docx" | "wechat";
  issues: AuditIssue[];
  onToggleSampleStamp?: (next: boolean) => void;
  onConfirmCleanExport: (customFileName?: string) => void;
  onFixAndExport: (customFileName?: string) => void;
  onGoToAudit: () => void;
  onForceExport: (customFileName?: string) => void;
}

export function ExportConfirmModal({
  open,
  onOpenChange,
  projectName,
  updatedAt,
  version,
  format,
  issues,
  onToggleSampleStamp,
  onConfirmCleanExport,
  onFixAndExport,
  onGoToAudit,
  onForceExport,
}: ExportConfirmModalProps) {
  const isFileExport = format === "pdf" || format === "docx";
  const ext = format === "pdf" ? ".pdf" : ".docx";
  const formatLabel =
    format === "pdf"
      ? "PDF 文档"
      : format === "docx"
        ? "Word (.docx)"
        : "微信纯文本";

  const sampleEnabled = isSampleStampEnabled(version);
  const pageCount = estimateA4PageCount(version);

  const safeNaming = useMemo(
    () => buildSafeExportFileName(projectName, version, updatedAt),
    [projectName, version, updatedAt]
  );

  const [fileNameDraft, setFileNameDraft] = useState(
    safeNaming.defaultBaseName
  );
  const [hasUserEditedName, setHasUserEditedName] = useState(false);

  useEffect(() => {
    if (open) {
      setFileNameDraft(safeNaming.defaultBaseName);
      setHasUserEditedName(false);
    }
  }, [open, version.id, format, safeNaming.defaultBaseName]);

  const resolvedBaseName = isFileExport
    ? sanitizeFileBaseName(fileNameDraft, safeNaming.defaultBaseName)
    : undefined;

  const hasRisks = issues.length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          {hasRisks ? (
            <DialogTitle className="flex items-center gap-2 text-[16px] font-semibold text-[#DC2626]">
              <ShieldAlert className="h-5 w-5" />
              发前提醒：检测到 {issues.length} 项待处理风险
            </DialogTitle>
          ) : (
            <DialogTitle className="flex items-center gap-2 text-[16px] font-semibold text-[#0F172A]">
              {format === "pdf" ? (
                <FileText className="h-5 w-5 text-[#DC2626]" />
              ) : (
                <FileType2 className="h-5 w-5 text-[#2563EB]" />
              )}
              导出 {formatLabel} · 核对外发文件名
            </DialogTitle>
          )}
          <DialogDescription className="text-[12px] leading-relaxed text-[#475569]">
            对应受众版本：{" "}
            <strong className="rounded bg-[#EFF6FF] px-1.5 py-0.5 text-[#1D4ED8]">
              {version.name}
            </strong>
            {hasRisks
              ? "。请核对外发文件名与下方风险项，避免转发给客户时造成误会。"
              : "。已为您生成可直接转发的安全文件名，您也可以按需修改。"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3.5 py-1">
          {/* 文件名去敏编辑区（仅 PDF / DOCX） */}
          {isFileExport ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="export-filename-input"
                  className="text-[12px] font-semibold text-[#0F172A]"
                >
                  外发文件名称
                </label>
                {safeNaming.wasSanitized ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10.5px] font-medium text-[#047857]">
                    <ShieldCheck className="h-3 w-3" />
                    {safeNaming.removedTermsHint}
                  </span>
                ) : null}
              </div>

              <div className="flex items-center overflow-hidden rounded-lg border border-[#CBD5E1] bg-white focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]/15">
                <input
                  id="export-filename-input"
                  type="text"
                  value={fileNameDraft}
                  onChange={(e) => {
                    setFileNameDraft(e.target.value);
                    setHasUserEditedName(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !hasRisks) {
                      e.preventDefault();
                      onConfirmCleanExport(resolvedBaseName);
                    }
                  }}
                  placeholder={safeNaming.defaultBaseName}
                  className="min-w-0 flex-1 bg-transparent px-3 py-2 text-[13px] font-medium text-[#0F172A] outline-none"
                />
                <span className="border-l border-[#E2E8F0] bg-[#F1F5F9] px-2.5 py-2 font-mono text-[12px] font-semibold text-[#475569]">
                  {ext}
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-[#E2E8F0] bg-white px-2 py-0.5 text-[#334155]">
                    {version.printOrientation === "landscape"
                      ? "A4 横向纸张"
                      : "A4 纵向纸张"}{" "}
                    · 预计 {pageCount} 页
                  </span>

                  {onToggleSampleStamp ? (
                    <button
                      type="button"
                      onClick={() => {
                        const next = !sampleEnabled;
                        onToggleSampleStamp(next);
                        if (!hasUserEditedName) {
                          const updatedVer: ProjectVersion = {
                            ...version,
                            showSampleStamp: next,
                          };
                          setFileNameDraft(
                            buildSafeExportFileName(
                              projectName,
                              updatedVer,
                              updatedAt
                            ).defaultBaseName
                          );
                        }
                      }}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-medium transition-colors",
                        sampleEnabled
                          ? "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#DBEAFE]"
                          : "border-[#CBD5E1] bg-white text-[#64748B] hover:text-[#0F172A]"
                      )}
                    >
                      <Stamp className="h-3 w-3" />
                      {sampleEnabled
                        ? "文档性质：版式确认样页（点击切正式稿）"
                        : "文档性质：正式交付稿（点击标为样页）"}
                    </button>
                  ) : null}
                </div>

                {hasUserEditedName &&
                fileNameDraft !== safeNaming.defaultBaseName ? (
                  <button
                    type="button"
                    onClick={() => {
                      setFileNameDraft(safeNaming.defaultBaseName);
                      setHasUserEditedName(false);
                    }}
                    className="inline-flex items-center gap-1 text-[#2563EB] hover:underline"
                  >
                    <RotateCcw className="h-3 w-3" />
                    恢复推荐名
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* 发前风险检查状态 */}
          {hasRisks ? (
            <div className="max-h-[210px] space-y-2 overflow-y-auto pr-0.5">
              {issues.map((iss) => (
                <div
                  key={iss.id}
                  className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[12px]"
                >
                  <div className="flex items-center gap-1.5 font-semibold text-[#991B1B]">
                    {iss.severity === "high" ? (
                      <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
                    )}
                    {iss.title}
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#7F1D1D]">
                    {iss.reason}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5]/85 px-3.5 py-2.5 text-[12px] text-[#047857]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
              <span>
                发前检查通过：当前版本无敏感身份外露、价格串台或打印截断隐患。
              </span>
            </div>
          )}
        </div>

        {hasRisks ? (
          <DialogFooter className="flex-wrap items-center justify-between gap-2 sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onForceExport(resolvedBaseName)}
              className="text-[12px] text-[#64748B] hover:bg-[#FFFBEB] hover:text-[#B45309]"
            >
              仍按现状导出
            </Button>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onGoToAudit}
                className="text-[12px] text-[#334155]"
              >
                先去「发前检查」核对
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => onFixAndExport(resolvedBaseName)}
                className="gap-1.5 bg-[#059669] text-[12px] font-medium text-white hover:bg-[#047857]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                一键处理风险并导出
              </Button>
            </div>
          </DialogFooter>
        ) : (
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-[12px] text-[#475569]"
            >
              取消
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => onConfirmCleanExport(resolvedBaseName)}
              className="gap-1.5 bg-[#2563EB] text-[12px] font-medium text-white hover:bg-[#1D4ED8]"
            >
              <Download className="h-3.5 w-3.5" />
              确认导出 {ext}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
