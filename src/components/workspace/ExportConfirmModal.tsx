"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  FileType2,
  Loader2,
  MessageSquareQuote,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stamp,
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
import { MessageCraftToolbar } from "@/components/workspace/MessageCraftToolbar";
import {
  buildSafeExportFileName,
  estimateA4PageCount,
  isSampleStampEnabled,
  sanitizeFileBaseName,
} from "@/lib/export/export-naming";
import { buildOutboundCompanionNote } from "@/lib/domain/sales-collab-kit";
import { cn } from "@/lib/utils";
import type { AuditIssue, Project, ProjectVersion } from "@/types/flowview";

export interface ExportActionResult {
  ok: boolean;
  fileName?: string;
  version: ProjectVersion;
  compliancePassed: boolean;
}

interface ExportConfirmModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: Project;
  projectName: string;
  updatedAt?: string;
  version: ProjectVersion;
  format: "pdf" | "docx" | "wechat";
  issues: AuditIssue[];
  onToggleSampleStamp?: (next: boolean) => void;
  onConfirmCleanExport: (
    customFileName?: string
  ) => Promise<ExportActionResult | null>;
  onFixAndExport: (
    customFileName?: string
  ) => Promise<ExportActionResult | null>;
  onGoToAudit: () => void;
  onForceExport: (
    customFileName?: string
  ) => Promise<ExportActionResult | null>;
}

export function ExportConfirmModal({
  open,
  onOpenChange,
  project,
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
  const [isExporting, setIsExporting] = useState(false);
  const [completedExport, setCompletedExport] = useState<{
    format: "pdf" | "docx" | "wechat";
    fileName?: string;
    version: ProjectVersion;
    compliancePassed: boolean;
  } | null>(null);
  const [companionDraft, setCompanionDraft] = useState("");
  const [copiedCompanion, setCopiedCompanion] = useState(false);

  useEffect(() => {
    if (open) {
      setFileNameDraft(safeNaming.defaultBaseName);
      setHasUserEditedName(false);
      setIsExporting(false);
      setCompletedExport(null);
      setCopiedCompanion(false);
    }
  }, [open, version.id, format, safeNaming.defaultBaseName]);

  const resolvedBaseName = isFileExport
    ? sanitizeFileBaseName(fileNameDraft, safeNaming.defaultBaseName)
    : undefined;

  const highRiskIssues = issues.filter((i) => i.severity === "high");
  const layoutIssues = issues.filter((i) => i.severity !== "high");
  const hasHighRisks = highRiskIssues.length > 0;
  const hasLayoutOnly = !hasHighRisks && layoutIssues.length > 0;
  const hasRisks = issues.length > 0;
  const isAllLayoutOverflow =
    hasLayoutOnly &&
    isFileExport &&
    layoutIssues.every(
      (i) =>
        i.category === "layout_overflow" ||
        i.suggestedFix === "SWITCH_LANDSCAPE"
    );
  const audienceRiskLabel =
    version.role === "client"
      ? "客户对外红线（严禁外露）"
      : version.role === "partner"
        ? "合作方报价与抬头边界"
        : "内部协同口径提醒";

  const runExportAction = async (
    action: (name?: string) => Promise<ExportActionResult | null>
  ) => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const res = await action(resolvedBaseName);
      if (res?.ok) {
        const companion = buildOutboundCompanionNote(project, res.version);
        setCompanionDraft(companion.message);
        setCopiedCompanion(false);
        setCompletedExport({
          format,
          fileName: res.fileName,
          version: res.version,
          compliancePassed: res.compliancePassed,
        });
      }
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyCompanion = async () => {
    try {
      await navigator.clipboard.writeText(companionDraft);
      setCopiedCompanion(true);
      toast.success(`已复制发给「${version.name}」的微信话术`);
      window.setTimeout(() => setCopiedCompanion(false), 1800);
    } catch {
      toast.error("复制失败，请手动选中文本复制");
    }
  };

  if (completedExport) {
    const doneCompanion = buildOutboundCompanionNote(
      project,
      completedExport.version
    );
    const doneTitle =
      completedExport.format === "pdf"
        ? "PDF 文件已生成并下载"
        : completedExport.format === "docx"
          ? "Word (.docx) 已生成并下载"
          : "微信排版正文已复制到剪贴板";
    const doneIcon =
      completedExport.format === "pdf" ? (
        <FileText className="h-4.5 w-4.5 text-[#DC2626]" />
      ) : (
        <FileType2 className="h-4.5 w-4.5 text-[#2563EB]" />
      );

    return (
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) setCompletedExport(null);
          onOpenChange(next);
        }}
      >
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[16px] font-semibold text-[#0F172A]">
              <CheckCircle2 className="h-5 w-5 text-[#059669]" />
              <span>{doneTitle}</span>
            </DialogTitle>
            <DialogDescription className="text-[12px] text-[#475569]">
              {completedExport.fileName ? (
                <>
                  已保存为{" "}
                  <strong className="font-mono text-[#0F172A]">
                    {completedExport.fileName}
                  </strong>
                  ，发送时可顺手复制下方微信话术搭配发出。
                </>
              ) : (
                "正文已可直接粘贴发送；若需搭配开场白说明，可顺手复制下方微信话术。"
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-1">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DBEAFE] bg-[#EFF6FF]/70 px-3 py-2 text-[11.5px]">
              <div className="flex items-center gap-1.5 font-semibold text-[#1D4ED8]">
                {doneIcon}
                <span>{doneCompanion.recipientBadge}</span>
              </div>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold",
                  completedExport.compliancePassed
                    ? "bg-[#ECFDF5] text-[#047857]"
                    : "bg-[#FFFBEB] text-[#B45309]"
                )}
              >
                <ShieldCheck className="h-3 w-3" />
                {completedExport.compliancePassed
                  ? "已通过发前检查"
                  : "按现状强制导出"}
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
                <span className="inline-flex items-center gap-1 font-medium text-[#334155]">
                  <MessageSquareQuote className="h-3.5 w-3.5 text-[#4F46E5]" />
                  伴随微信话术（可微调）
                </span>
                <MessageCraftToolbar
                  kind="companion"
                  project={project}
                  version={completedExport.version}
                  compact
                  onResult={(msg) => setCompanionDraft(msg)}
                />
              </div>
              <div className="truncate text-[10.5px] text-[#64748B]">
                {doneCompanion.guardrailNote}
              </div>
              <textarea
                value={companionDraft}
                onChange={(e) => setCompanionDraft(e.target.value)}
                rows={4}
                className="w-full resize-none rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3 text-[12.5px] leading-relaxed text-[#1E293B] outline-none transition-colors focus:border-[#2563EB] focus:bg-white"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setCompletedExport(null);
                onOpenChange(false);
              }}
              className="text-[12px] text-[#64748B]"
            >
              完成关闭
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => void handleCopyCompanion()}
              className="gap-1.5 bg-gradient-to-r from-[#2563EB] to-[#4F46E5] text-[12px] font-semibold text-white hover:opacity-95"
            >
              {copiedCompanion ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedCompanion ? "已复制微信话术" : "复制发给对方的微信话术"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isExporting) onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          {hasHighRisks ? (
            <DialogTitle className="flex flex-wrap items-center gap-2 text-[16px] font-semibold text-[#DC2626]">
              <ShieldAlert className="h-5 w-5 shrink-0" />
              <span>
                发前拦截：检测到 {highRiskIssues.length} 项高危风险
                {layoutIssues.length > 0
                  ? `（另含 ${layoutIssues.length} 项排版建议）`
                  : ""}
              </span>
            </DialogTitle>
          ) : hasLayoutOnly ? (
            <DialogTitle className="flex flex-wrap items-center gap-2 text-[16px] font-semibold text-[#B45309]">
              <AlertTriangle className="h-5 w-5 shrink-0 text-[#D97706]" />
              <span>
                排版提醒：正文已合规，建议优化 {layoutIssues.length} 项打印版式
              </span>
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
            {hasHighRisks
              ? "。检测到可能影响对外沟通的高危风险，建议先处理后再发送。"
              : hasLayoutOnly
                ? "。未发现敏感身份或底价泄露风险，但当前纸张方向可能影响打印效果。"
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
                    if (e.key === "Enter" && !hasRisks && !isExporting) {
                      e.preventDefault();
                      void runExportAction(onConfirmCleanExport);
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

          {/* 发前风险检查状态（分级展示：高危越界 vs 打印排版提醒） */}
          {hasHighRisks || hasLayoutOnly ? (
            <div className="max-h-[240px] space-y-2.5 overflow-y-auto pr-0.5">
              {hasLayoutOnly ? (
                <div className="flex items-center gap-2 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5]/85 px-3 py-2 text-[11.5px] font-medium text-[#047857]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
                  <span>
                    正文防泄密与越界承诺检查已通过，以下仅为打印排版建议
                  </span>
                </div>
              ) : null}

              {hasHighRisks ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#991B1B]">
                    <span>{audienceRiskLabel}</span>
                    <span className="rounded-full bg-[#FEF2F2] px-2 py-0.2 text-[10px] text-[#DC2626] ring-1 ring-[#FECACA] ring-inset">
                      高危 {highRiskIssues.length}
                    </span>
                  </div>
                  {highRiskIssues.map((iss) => (
                    <div
                      key={iss.id}
                      className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[12px]"
                    >
                      <div className="flex items-center gap-1.5 font-semibold text-[#991B1B]">
                        <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
                        <span>{iss.title}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#7F1D1D]">
                        {iss.reason}
                      </p>
                    </div>
                  ))}
                </div>
              ) : null}

              {layoutIssues.length > 0 ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#92400E]">
                    <span>打印与排版建议</span>
                    <span className="rounded-full bg-[#FFFBEB] px-2 py-0.2 text-[10px] text-[#B45309] ring-1 ring-[#FCD34D] ring-inset">
                      排版 {layoutIssues.length}
                    </span>
                  </div>
                  {layoutIssues.map((iss) => (
                    <div
                      key={iss.id}
                      className="rounded-lg border border-[#FCD34D] bg-[#FFFBEB] px-3 py-2 text-[12px]"
                    >
                      <div className="flex items-center gap-1.5 font-semibold text-[#92400E]">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
                        <span>{iss.title}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#B45309]">
                        {iss.reason}
                      </p>
                    </div>
                  ))}
                </div>
              ) : null}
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
              disabled={isExporting}
              onClick={() => void runExportAction(onForceExport)}
              className="text-[12px] text-[#64748B] hover:bg-[#FFFBEB] hover:text-[#B45309]"
            >
              {hasLayoutOnly && isAllLayoutOverflow
                ? "保持竖版直接导出"
                : "仍按现状导出"}
            </Button>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isExporting}
                onClick={onGoToAudit}
                className="text-[12px] text-[#334155]"
              >
                先去「发前检查」核对
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={isExporting}
                onClick={() => void runExportAction(onFixAndExport)}
                className={cn(
                  "gap-1.5 text-[12px] font-medium text-white",
                  hasLayoutOnly
                    ? "bg-[#2563EB] hover:bg-[#1D4ED8]"
                    : "bg-[#059669] hover:bg-[#047857]"
                )}
              >
                {isExporting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                {isExporting
                  ? "正在导出..."
                  : hasLayoutOnly
                    ? isAllLayoutOverflow
                      ? "一键切横向并导出"
                      : "一键优化排版并导出"
                    : "一键处理风险并导出"}
              </Button>
            </div>
          </DialogFooter>
        ) : (
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isExporting}
              onClick={() => onOpenChange(false)}
              className="text-[12px] text-[#475569]"
            >
              取消
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isExporting}
              onClick={() => void runExportAction(onConfirmCleanExport)}
              className="gap-1.5 bg-[#2563EB] text-[12px] font-medium text-white hover:bg-[#1D4ED8]"
            >
              {isExporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              {isExporting ? "正在导出..." : `确认导出 ${ext}`}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
