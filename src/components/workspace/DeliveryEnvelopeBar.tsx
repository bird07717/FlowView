"use client";

import {
  ArrowRight,
  Clock,
  Send,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { buildDeliveryEnvelope } from "@/lib/delivery-envelope";
import { getRoleMeta } from "@/lib/role-meta";
import { cn } from "@/lib/utils";
import type { AuditIssue, Project, ProjectVersion } from "@/types/flowview";

interface DeliveryEnvelopeBarProps {
  project: Project;
  version: ProjectVersion;
  onFocusFirstIssue?: (issue: AuditIssue) => void;
}

/**
 * 编辑态纸张顶部的「收件人人际流转信封头」：
 * 直观交代这份文档发给谁、经谁转呈、什么时间要、有哪些防穿帮红线。
 * 仅在编辑工作台显示，客户预览与导出 PDF/DOCX 自动剥离。
 */
export function DeliveryEnvelopeBar({
  project,
  version,
  onFocusFirstIssue,
}: DeliveryEnvelopeBarProps) {
  const envelope = buildDeliveryEnvelope(project, version);
  const roleMeta = getRoleMeta(version.role);
  const unresolvedIssues = version.issues.filter((i) => !i.resolved);

  return (
    <div className="rounded-2xl border border-[#DBEAFE]/90 bg-white/90 px-4 py-2.5 shadow-[0_2px_10px_-4px_rgba(37,99,235,0.08)] backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* 左侧：人际流转链路 */}
        <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-semibold",
              roleMeta.bgColor,
              roleMeta.textColor,
              roleMeta.borderColor
            )}
          >
            <Send className="h-2.5 w-2.5" />
            发件路径
          </span>

          <div className="flex flex-wrap items-center gap-1">
            {envelope.hops.map((hop, idx) => (
              <span key={`${hop.label}-${idx}`} className="inline-flex items-center gap-1">
                {idx > 0 ? (
                  <ArrowRight className="h-3 w-3 shrink-0 text-[#94A3B8]" />
                ) : null}
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-lg px-2 py-0.5",
                    hop.isRecipient
                      ? "border border-[#BFDBFE] bg-[#EFF6FF] font-semibold text-[#1E3A8A]"
                      : "bg-[#F8FAFC] font-medium text-[#475569]"
                  )}
                >
                  <span>{hop.label}</span>
                  {hop.detail ? (
                    <span
                      className={cn(
                        "text-[10.5px] font-normal",
                        hop.isRecipient ? "text-[#2563EB]" : "text-[#64748B]"
                      )}
                    >
                      · {hop.detail}
                    </span>
                  ) : null}
                </span>
              </span>
            ))}
          </div>
        </div>

        {/* 右侧：时间要求 + 发前就绪状态 */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#F8FAFC] px-2.5 py-0.5 font-medium text-[#475569] ring-1 ring-[#E2E8F0] ring-inset">
            <Clock className="h-3 w-3 text-[#64748B]" />
            {envelope.timingNote}
          </span>

          {unresolvedIssues.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                if (onFocusFirstIssue && unresolvedIssues[0]) {
                  onFocusFirstIssue(unresolvedIssues[0]);
                }
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 font-semibold text-[#DC2626] transition-colors hover:bg-[#FEE2E2]"
            >
              <ShieldAlert className="h-3 w-3" />
              {unresolvedIssues.length} 项发前待核对
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 font-semibold text-[#047857]">
              <ShieldCheck className="h-3 w-3" />
              可安全外发
            </span>
          )}
        </div>
      </div>

      {/* 下排：本版本防穿帮注意事项胶囊 */}
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 border-t border-[#F1F5F9] pt-1.5 text-[10.5px] text-[#64748B]">
        <span className="font-medium text-[#94A3B8]">注意事项：</span>
        {envelope.guardrailPills.map((pill) => (
          <span
            key={pill}
            className="rounded-md bg-[#F8FAFC] px-1.5 py-0.5 font-medium text-[#475569] ring-1 ring-[#E2E8F0]/90 ring-inset"
          >
            {pill}
          </span>
        ))}
      </div>
    </div>
  );
}
