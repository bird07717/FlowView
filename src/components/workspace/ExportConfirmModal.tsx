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
  format: "pdf" | "docx" | "wechat";
  issues: AuditIssue[];
  onFixAndExport: () => void;
  onForceExport: () => void;
}

export function ExportConfirmModal({
  open,
  onOpenChange,
  format,
  issues,
  onFixAndExport,
  onForceExport,
}: ExportConfirmModalProps) {
  const formatLabel =
    format === "pdf" ? "PDF 文档" : format === "docx" ? "Word (.docx)" : "微信纯文本";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[16px] font-semibold text-[#DC2626]">
            <ShieldAlert className="h-5 w-5" />
            检测到 {issues.length} 项未处理风险
          </DialogTitle>
          <DialogDescription className="text-[12px] text-[#475569]">
            您正准备导出 <strong>{formatLabel}</strong>。为防止商业信息串台或打印截断事故，建议先一键脱敏修复后再导出。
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
            忽略风险强制导出
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={onFixAndExport}
            className="gap-1.5 bg-[#059669] text-[12px] font-medium text-white hover:bg-[#047857]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            一键脱敏并安全导出
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
