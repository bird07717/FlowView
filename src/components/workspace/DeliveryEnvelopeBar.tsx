"use client";

import { Fragment, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Repeat2,
  Send,
  ShieldAlert,
  ShieldCheck,
  UserPen,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import {
  buildDeliveryEnvelope,
  type DeliveryHopKind,
  type DeliveryRouteHop,
} from "@/lib/domain/delivery-envelope";
import { cn } from "@/lib/utils";
import type { AuditIssue, Project, ProjectVersion } from "@/types/flowview";

interface DeliveryEnvelopeBarProps {
  project: Project;
  version: ProjectVersion;
  onFocusFirstIssue?: (issue: AuditIssue) => void;
  onSelectVersion?: (versionId: string) => void;
}

const ROLE_ACCENT = {
  client: {
    topBar: "bg-gradient-to-r from-[#2563EB] via-[#3B82F6] to-[#60A5FA]",
    badge: "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]",
    recipientCard:
      "border-[#93C5FD] bg-gradient-to-br from-[#EFF6FF] via-white to-[#F8FAFC] shadow-[0_4px_16px_-8px_rgba(37,99,235,0.28)]",
    recipientIcon: "bg-[#2563EB] text-white",
    recipientStep: "text-[#1D4ED8]",
  },
  partner: {
    topBar: "bg-gradient-to-r from-[#D97706] via-[#F59E0B] to-[#FBBF24]",
    badge: "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]",
    recipientCard:
      "border-[#FCD34D] bg-gradient-to-br from-[#FFFBEB] via-white to-[#F8FAFC] shadow-[0_4px_16px_-8px_rgba(217,119,6,0.26)]",
    recipientIcon: "bg-[#D97706] text-white",
    recipientStep: "text-[#B45309]",
  },
  internal: {
    topBar: "bg-gradient-to-r from-[#7C3AED] via-[#8B5CF6] to-[#A78BFA]",
    badge: "border-[#DDD6FE] bg-[#F5F3FF] text-[#6D28D9]",
    recipientCard:
      "border-[#C4B5FD] bg-gradient-to-br from-[#F5F3FF] via-white to-[#F8FAFC] shadow-[0_4px_16px_-8px_rgba(124,58,237,0.26)]",
    recipientIcon: "bg-[#7C3AED] text-white",
    recipientStep: "text-[#6D28D9]",
  },
} as const;

function renderHopIcon(kind: DeliveryHopKind | undefined, isRecipient: boolean) {
  const cls = cn("h-4 w-4 shrink-0", isRecipient ? "text-white" : "text-[#475569]");
  switch (kind) {
    case "sender":
      return <UserPen className={cls} />;
    case "relay":
      return <Repeat2 className={cn("h-4 w-4 shrink-0", isRecipient ? "text-white" : "text-[#2563EB]")} />;
    case "partner":
      return <Briefcase className={cls} />;
    case "internal":
      return <Users className={cls} />;
    case "client":
      return <Building2 className={cls} />;
    default:
      return <Send className={cls} />;
  }
}

function getStepRoleFallback(hop: DeliveryRouteHop, idx: number, total: number) {
  if (hop.stepRole) return hop.stepRole;
  if (idx === 0) return "出稿发起";
  if (hop.isRecipient || idx === total - 1) return "最终收件";
  return "中转节点";
}

/**
 * 工作台编辑态顶部的「可视化发件流转管线卡片」：
 * 借鉴主流 AI 产品（AI Elements 步骤链 / Linear 状态顶栏 / 节点管线卡片）的视觉范式，
 * 一眼看清「谁发出 → 经谁转呈 → 最终给谁 → 发前防火墙是否放行」。
 * 仅在编辑工作台显示，客户预览与导出 PDF/DOCX 自动剥离。
 */
export function DeliveryEnvelopeBar({
  project,
  version,
  onFocusFirstIssue,
  onSelectVersion,
}: DeliveryEnvelopeBarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const envelope = buildDeliveryEnvelope(project, version);
  const unresolvedIssues = version.issues.filter((i) => !i.resolved);
  const highRiskIssues = unresolvedIssues.filter((i) => i.severity === "high");
  const layoutIssues = unresolvedIssues.filter((i) => i.severity !== "high");
  const hasHighRisks = highRiskIssues.length > 0;
  const hasLayoutOnly = !hasHighRisks && layoutIssues.length > 0;
  const hasAnyIssues = unresolvedIssues.length > 0;
  const primaryFocusIssue = highRiskIssues[0] ?? layoutIssues[0];
  const accent = ROLE_ACCENT[version.role] ?? ROLE_ACCENT.client;

  const headerTitle =
    version.role === "client"
      ? `对外发件路径 · ${envelope.channelHint}`
      : version.role === "partner"
        ? `渠道报价路径 · ${envelope.channelHint}`
        : `内部协同路径 · ${envelope.channelHint}`;

  return (
    <section className="overflow-hidden rounded-2xl border border-[#CBD5E1]/90 bg-white/95 shadow-[0_8px_28px_-14px_rgba(37,99,235,0.2)] backdrop-blur-md">
      {/* 顶部角色色强调轨 */}
      <div aria-hidden="true" className={cn("h-[3px] w-full", accent.topBar)} />

      {/* 第一层：路径主标题 + 截止时间 + 发前门禁状态 + 折叠开关 */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-5">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span
            className={cn(
              "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border",
              accent.badge
            )}
          >
            <Send className="h-3.5 w-3.5" />
          </span>
          <h2 className="text-[13.5px] font-bold tracking-tight text-[#0F172A]">
            {headerTitle}
          </h2>
          {collapsed ? (
            <span className="truncate text-[12px] font-medium text-[#64748B]">
              （{envelope.compactRouteText}）
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-[11.5px] font-semibold text-[#334155]">
            <Clock className="h-3.5 w-3.5 text-[#64748B]" />
            <span>{envelope.timingNote}</span>
          </span>

          {hasHighRisks ? (
            <button
              type="button"
              onClick={() => {
                if (onFocusFirstIssue && primaryFocusIssue) {
                  onFocusFirstIssue(primaryFocusIssue);
                }
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-1 text-[11.5px] font-semibold text-[#DC2626] shadow-2xs transition-colors hover:bg-[#FEE2E2]"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>
                {highRiskIssues.length} 项高危风险
                {layoutIssues.length > 0 ? ` · ${layoutIssues.length} 项排版` : ""}
              </span>
              <ArrowRight className="h-3 w-3" />
            </button>
          ) : hasLayoutOnly ? (
            <button
              type="button"
              onClick={() => {
                if (onFocusFirstIssue && primaryFocusIssue) {
                  onFocusFirstIssue(primaryFocusIssue);
                }
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#FCD34D] bg-[#FFFBEB] px-3 py-1 text-[11.5px] font-semibold text-[#B45309] shadow-2xs transition-colors hover:bg-[#FEF3C7]"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>内容合规 · {layoutIssues.length} 项排版提醒</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1 text-[11.5px] font-semibold text-[#047857]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>检查通过 · 可安全外发</span>
            </span>
          )}

          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "展开发件流转路径" : "收起发件流转路径"}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#64748B] transition-colors hover:border-[#CBD5E1] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
          >
            {collapsed ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronUp className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {!collapsed ? (
        <>
          {/* 第二层：横向可视化节点管线轨道（小屏自动切纵向） */}
          <div className="border-t border-[#F1F5F9] bg-gradient-to-b from-[#F8FAFC]/80 to-white px-4 py-3.5 sm:px-5">
            <div className="flex flex-col gap-2 md:flex-row md:items-stretch md:gap-0">
              {envelope.hops.map((hop, idx) => {
                const isRecipient = Boolean(hop.isRecipient);
                const isLastEdge = idx === envelope.hops.length - 1;
                const stepNum = String(idx + 1).padStart(2, "0");
                const stepLabel = getStepRoleFallback(
                  hop,
                  idx,
                  envelope.hops.length
                );
                const canJumpVersion = Boolean(
                  !isRecipient && hop.targetVersionId && onSelectVersion
                );
                const handleHopJump = () => {
                  if (!canJumpVersion || !hop.targetVersionId || !onSelectVersion) {
                    return;
                  }
                  const targetVer = project.versions.find(
                    (v) => v.id === hop.targetVersionId
                  );
                  onSelectVersion(hop.targetVersionId);
                  if (targetVer) {
                    toast.info(`已切换至「${targetVer.name}」`);
                  }
                };

                return (
                  <Fragment key={`${hop.label}-${idx}`}>
                    {idx > 0 ? (
                      <>
                        {/* 桌面端：横向动态门禁连接轨（区分高危红态 / 排版琥珀态 / 放行绿态） */}
                        <div className="hidden shrink-0 flex-col items-center justify-center px-2 md:flex md:min-w-[100px]">
                          {isLastEdge ? (
                            <span
                              className={cn(
                                "mb-1.5 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold whitespace-nowrap",
                                hasHighRisks
                                  ? "border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]"
                                  : hasLayoutOnly
                                    ? "border-[#FCD34D] bg-[#FFFBEB] text-[#B45309]"
                                    : "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                              )}
                            >
                              {hasHighRisks ? (
                                <>
                                  <ShieldAlert className="h-3 w-3" />
                                  高危拦截 ({highRiskIssues.length})
                                </>
                              ) : hasLayoutOnly ? (
                                <>
                                  <AlertTriangle className="h-3 w-3" />
                                  排版待调 ({layoutIssues.length})
                                </>
                              ) : (
                                <>
                                  <Check className="h-3 w-3" />
                                  {hop.edgeLabel || "可放行"}
                                </>
                              )}
                            </span>
                          ) : (
                            <span className="mb-1.5 inline-flex items-center rounded-full border border-[#DBEAFE] bg-white px-2 py-0.5 text-[10.5px] font-medium whitespace-nowrap text-[#475569]">
                              {hop.edgeLabel || "流转"}
                            </span>
                          )}

                          <div className="flex w-full items-center">
                            <span
                              className={cn(
                                "h-0 flex-1 border-t-2",
                                isLastEdge
                                  ? hasHighRisks
                                    ? "border-dashed border-[#EF4444]"
                                    : hasLayoutOnly
                                      ? "border-dashed border-[#F59E0B]"
                                      : "border-[#10B981]"
                                  : "border-[#93C5FD]"
                              )}
                            />
                            <ArrowRight
                              className={cn(
                                "-ml-1 h-4 w-4 shrink-0",
                                isLastEdge
                                  ? hasHighRisks
                                    ? "text-[#DC2626]"
                                    : hasLayoutOnly
                                      ? "text-[#D97706]"
                                      : "text-[#059669]"
                                  : "text-[#3B82F6]"
                              )}
                            />
                          </div>
                        </div>

                        {/* 移动端：纵向连接指示 */}
                        <div className="flex items-center gap-2 pl-5 text-[11px] md:hidden">
                          <ArrowDown
                            className={cn(
                              "h-3.5 w-3.5 shrink-0",
                              isLastEdge && hasHighRisks
                                ? "text-[#DC2626]"
                                : isLastEdge && hasLayoutOnly
                                  ? "text-[#D97706]"
                                  : isLastEdge
                                    ? "text-[#059669]"
                                    : "text-[#3B82F6]"
                            )}
                          />
                          <span
                            className={cn(
                              "rounded-full border px-2 py-0.5 text-[10.5px] font-semibold",
                              isLastEdge && hasHighRisks
                                ? "border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]"
                                : isLastEdge && hasLayoutOnly
                                  ? "border-[#FCD34D] bg-[#FFFBEB] text-[#B45309]"
                                  : isLastEdge
                                    ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                                    : "border-[#DBEAFE] bg-[#EFF6FF] text-[#1D4ED8]"
                            )}
                          >
                            {isLastEdge && hasHighRisks
                              ? `高危拦截 (${highRiskIssues.length} 项待处理)`
                              : isLastEdge && hasLayoutOnly
                                ? `排版待调 (${layoutIssues.length} 项打印建议)`
                                : hop.edgeLabel || "流转"}
                          </span>
                        </div>
                      </>
                    ) : null}

                    {/* 节点卡片主体（中转/发起节点支持直切对应版本） */}
                    {canJumpVersion ? (
                      <button
                        type="button"
                        onClick={handleHopJump}
                        title={`点击直接切换至对应的「${hop.targetVersionHint || "关联版本"}」`}
                        className={cn(
                          "group/hop relative flex min-w-0 flex-1 cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition-all hover:shadow-xs active:scale-[0.99]",
                          hop.kind === "relay"
                            ? "border-[#BFDBFE] bg-[#F8FBFF] hover:border-[#60A5FA] hover:bg-[#EFF6FF]"
                            : "border-[#E2E8F0] bg-white hover:border-[#93C5FD] hover:bg-[#F8FAFC]"
                        )}
                      >
                        <div
                          className={cn(
                            "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform group-hover/hop:scale-105",
                            hop.kind === "relay"
                              ? "border border-[#BFDBFE] bg-[#EFF6FF]"
                              : "border border-[#E2E8F0] bg-[#F1F5F9]"
                          )}
                        >
                          {renderHopIcon(hop.kind, false)}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="font-mono-tabular text-[10.5px] font-semibold tracking-wide text-[#64748B]">
                              {stepNum} · {stepLabel}
                            </span>
                            <span className="inline-flex items-center gap-0.5 rounded-full border border-[#DBEAFE] bg-white px-1.5 py-0.2 text-[9.5px] font-semibold text-[#2563EB] transition-colors group-hover/hop:border-[#2563EB] group-hover/hop:bg-[#2563EB] group-hover/hop:text-white">
                              <span>{hop.targetVersionHint || "切换"}</span>
                              <ArrowUpRight className="h-2.5 w-2.5" />
                            </span>
                          </div>

                          <div className="mt-0.5 text-[14.5px] leading-snug font-bold text-[#0F172A] group-hover/hop:text-[#1D4ED8]">
                            {hop.label}
                          </div>

                          {hop.detail ? (
                            <div className="mt-0.5 text-[11.5px] leading-snug text-[#475569]">
                              {hop.detail}
                            </div>
                          ) : null}
                        </div>
                      </button>
                    ) : (
                      <div
                        className={cn(
                          "relative flex min-w-0 flex-1 items-start gap-3 rounded-xl border px-3.5 py-3 transition-all",
                          isRecipient
                            ? accent.recipientCard
                            : hop.kind === "relay"
                              ? "border-[#BFDBFE] bg-[#F8FBFF]"
                              : "border-[#E2E8F0] bg-white"
                        )}
                      >
                        <div
                          className={cn(
                            "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                            isRecipient
                              ? accent.recipientIcon
                              : hop.kind === "relay"
                                ? "border border-[#BFDBFE] bg-[#EFF6FF]"
                                : "border border-[#E2E8F0] bg-[#F1F5F9]"
                          )}
                        >
                          {renderHopIcon(hop.kind, isRecipient)}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={cn(
                                "font-mono-tabular text-[10.5px] font-semibold tracking-wide",
                                isRecipient
                                  ? accent.recipientStep
                                  : "text-[#64748B]"
                              )}
                            >
                              {stepNum} · {stepLabel}
                            </span>

                            {isRecipient ? (
                              <span
                                title={
                                  hasHighRisks
                                    ? "存在高危风险，拦截中"
                                    : hasLayoutOnly
                                      ? "正文已合规，建议调整打印版式"
                                      : hasAnyIssues
                                        ? "存在待确认项"
                                        : "已通过发前检查，可安全放行"
                                }
                                className={cn(
                                  "h-2 w-2 shrink-0 rounded-full",
                                  hasHighRisks
                                    ? "animate-pulse bg-[#DC2626] ring-2 ring-[#FECACA]"
                                    : hasLayoutOnly
                                      ? "bg-[#F59E0B] ring-2 ring-[#FDE68A]"
                                      : "bg-[#10B981] ring-2 ring-[#A7F3D0]"
                                )}
                              />
                            ) : null}
                          </div>

                          <div className="mt-0.5 text-[14.5px] leading-snug font-bold text-[#0F172A]">
                            {hop.label}
                          </div>

                          {hop.detail ? (
                            <div className="mt-0.5 text-[11.5px] leading-snug text-[#475569]">
                              {hop.detail}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    )}
                  </Fragment>
                );
              })}
            </div>
          </div>

          {/* 第三层：清晰可读的防穿帮红线清单 */}
          <div className="flex flex-wrap items-center gap-2 border-t border-[#E2E8F0]/80 bg-[#F8FAFC]/80 px-4 py-2.5 sm:px-5">
            <span className="inline-flex shrink-0 items-center gap-1 text-[11.5px] font-semibold text-[#475569]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#2563EB]" />
              本版本防错要点：
            </span>
            {envelope.guardrailPills.map((pill) => (
              <span
                key={pill}
                className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-0.5 text-[11.5px] font-medium text-[#334155] shadow-2xs"
              >
                {pill}
              </span>
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
