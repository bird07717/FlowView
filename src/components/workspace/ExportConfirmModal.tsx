"use client";

import { AlertTriangle, ShieldAlert, Sparkles } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { AuditIssue } from "@/types/flowview";

interface ExportConfirmModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  versionName: string;
  format: "pdf" | "docx" | "wechat";
  issues: AuditIssue[];
  onFixAndExport: () => void;
  onGoToAudit: () => void;
  onForceExport: () => void;
}

export function ExportConfirmModal({
  open,
  onOpenChange,
  versionName,
  format,
  issues,
  onFixAndExport,
  onGoToAudit,
  onForceExport,
}: ExportConfirmModalProps) {
  const formatLabel =
    format === "pdf" ? "PDF 文档" : format === "docx" ? "Word (.docx)" : "微信纯文本";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[540px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[16px] font-semibold text-[#DC2626]">
            <ShieldAlert className="h-5 w-5" />
            发前提醒：检测到 {issues.length} 项未处理风险
          </DialogTitle>
          <DialogDescription className="text-[12px] leading-relaxed text-[#475569]">
            即将导出给{" "}
            <strong className="rounded bg-[#EFF6FF] px-1.5 py-0.5 text-[#1D4ED8]">
              {versionName}
            </strong>{" "}
            的 <strong>{formatLabel}</strong>。请先确认收件人无误；为防止误发或泄露敏感信息，建议处理后再发出。
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[240px] space-y-2 overflow-y-auto py-1">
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
              <p className="mt-0.5 text-[11px] text-[#7F1D1D]">{iss.reason}</p>
            </div>
          ))}
        </div>

        <DialogFooter className="flex-wrap items-center justify-between gap-2 sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onForceExport}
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
              先去「发前纠错」核对
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={onFixAndExport}
              className="gap-1.5 bg-[#059669] text-[12px] font-medium text-white hover:bg-[#047857]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              一键修复并安全导出
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
