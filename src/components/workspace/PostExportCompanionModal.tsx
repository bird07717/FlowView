"use client";

import { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  FileText,
  FileType2,
  MessageSquareQuote,
  MessageSquareText,
  ShieldCheck,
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
import { buildOutboundCompanionNote } from "@/lib/domain/sales-collab-kit";
import type { Project, ProjectVersion } from "@/types/flowview";

interface PostExportCompanionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: Project;
  version: ProjectVersion | null;
  format: "pdf" | "docx" | "wechat";
  compliancePassed: boolean;
}

export function PostExportCompanionModal({
  open,
  onOpenChange,
  project,
  version,
  format,
  compliancePassed,
}: PostExportCompanionModalProps) {
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);

  const companion = version
    ? buildOutboundCompanionNote(project, version)
    : null;

  useEffect(() => {
    if (open && companion) {
      setMessage(companion.message);
      setCopied(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, version?.id, format]);

  if (!version || !companion) return null;

  const formatMeta =
    format === "pdf"
      ? {
          icon: <FileText className="h-4.5 w-4.5 text-[#DC2626]" />,
          title: "PDF 文件已生成并下载",
          hint: "发送附件时，顺手把下面这段微信话术一起发给对方，避免口吻出错。",
        }
      : format === "docx"
        ? {
            icon: <FileType2 className="h-4.5 w-4.5 text-[#2563EB]" />,
            title: "Word (.docx) 已生成并下载",
            hint: "发送附件时，顺手把下面这段微信话术一起发给对方，方便快速对齐。",
          }
        : {
            icon: <MessageSquareText className="h-4.5 w-4.5 text-[#059669]" />,
            title: "微信排版正文已复制到剪贴板",
            hint: "正文已可直接粘贴发送；若需搭配开场白说明，可复制下方伴随话术。",
          };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      toast.success(`已复制发给「${version.name}」的微信话术`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("复制失败，请手动选中文本复制");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[540px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[16px] font-semibold text-[#0F172A]">
            <CheckCircle2 className="h-5 w-5 text-[#059669]" />
            <span>{formatMeta.title}</span>
          </DialogTitle>
          <DialogDescription className="text-[12px] text-[#475569]">
            {formatMeta.hint}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          {/* Recipient & safety status strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DBEAFE] bg-[#EFF6FF]/70 px-3 py-2 text-[11.5px]">
            <div className="flex items-center gap-1.5 font-semibold text-[#1D4ED8]">
              {formatMeta.icon}
              <span>{companion.recipientBadge}</span>
            </div>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                compliancePassed
                  ? "bg-[#ECFDF5] text-[#047857]"
                  : "bg-[#FFFBEB] text-[#B45309]"
              }`}
            >
              <ShieldCheck className="h-3 w-3" />
              {compliancePassed ? "已通过发前检查" : "带风险强制导出"}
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
                version={version}
                compact
                onResult={(msg) => setMessage(msg)}
              />
            </div>
            <div className="truncate text-[10.5px] text-[#64748B]">
              {companion.guardrailNote}
            </div>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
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
            onClick={() => onOpenChange(false)}
            className="text-[12px] text-[#64748B]"
          >
            完成关闭
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => void handleCopy()}
            className="gap-1.5 bg-gradient-to-r from-[#2563EB] to-[#4F46E5] text-[12px] font-semibold text-white hover:opacity-95"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copied ? "已复制微信话术" : "复制发给对方的微信话术"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
