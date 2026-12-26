"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  Eye,
  FileText,
  Loader2,
  MapPin,
  Paperclip,
  RefreshCw,
  RotateCcw,
  Settings2,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { AiStageProgress } from "@/components/ui/ai-stage-progress";
import { Button } from "@/components/ui/button";
import { RuleSettingsTab } from "@/components/assistant/RuleSettingsTab";
import { cn } from "@/lib/utils";
import type {
  AppliedFixRecord,
  AuditIssue,
  GuardrailRule,
  ProjectVersion,
} from "@/types/flowview";

interface AuditTabProps {
  version: ProjectVersion;
  isAuditing: boolean;
  isDirty?: boolean;
  complianceScore: number | null;
  lastSummary: string | null;
  focusedIssueId?: string | null;
  recentFixes?: AppliedFixRecord[];
  onRunAudit: () => void;
  onLocateIssue: (blockId?: string, label?: string) => void;
  onApplyFix: (issue: AuditIssue) => void;
  onApplyAllFixes: () => void;
  onUndoIssueFix?: (issueId: string) => void;
  onOpenSource: (sourceRef?: string) => void;
  onToggleRule: (ruleId: string) => void;
  onAddRule: (rule: GuardrailRule) => void;
  onRemoveRule: (ruleId: string) => void;
  onOpenPreview?: () => void;
  onQuickExport?: (format: "pdf" | "docx" | "wechat") => void;
}

export function AuditTab({
  version,
  isAuditing,
  isDirty = false,
  complianceScore,
  lastSummary,
  focusedIssueId,
  recentFixes = [],
  onRunAudit,
  onLocateIssue,
  onApplyFix,
  onApplyAllFixes,
  onUndoIssueFix,
  onOpenSource,
  onToggleRule,
  onAddRule,
  onRemoveRule,
  onOpenPreview,
  onQuickExport,
}: AuditTabProps) {
  const [showRules, setShowRules] = useState(false);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (!focusedIssueId) return;
    setShowRules(false);
    const timer = window.setTimeout(() => {
      const el = cardRefs.current[focusedIssueId];
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [focusedIssueId]);

  const unresolvedIssues = version.issues.filter((i) => !i.resolved);
  const highCount = unresolvedIssues.filter((i) => i.severity === "high").length;
  const medCount = unresolvedIssues.length - highCount;
  const enabledRuleCount = version.rules.filter((r) => r.enabled).length;

  const progressPct =
    unresolvedIssues.length === 0
      ? isDirty
        ? 85
        : 100
      : complianceScore ?? Math.max(18, 100 - highCount * 24 - medCount * 12);

  if (showRules) {
    return (
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => setShowRules(false)}
          className="inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-[11.5px] font-medium text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          返回发前纠错
        </button>
        <RuleSettingsTab
          version={version}
          onToggleRule={onToggleRule}
          onAddRule={onAddRule}
          onRemoveRule={onRemoveRule}
          onRunAudit={() => {
            setShowRules(false);
            onRunAudit();
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {/* Compact Plain-Language Check Summary */}
      <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            {unresolvedIssues.length === 0 ? (
              isDirty ? (
                <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#B45309]">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#D97706]" />
                  <span>文稿已修改 · 建议重检</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#059669]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>发前检查已通过</span>
                </div>
              )
            ) : (
              <div className="flex flex-wrap items-center gap-1.5 text-[12px] font-semibold text-[#0F172A]">
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#DC2626]" />
                <span>
                  发前检查：
                  <strong className="tabular-nums-sans text-[#DC2626]">
                    {unresolvedIssues.length}
                  </strong>{" "}
                  处待修改
                </span>
                {isDirty ? (
                  <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#B45309]">
                    已实时标出新改动
                  </span>
                ) : null}
              </div>
            )}

            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-500",
                  unresolvedIssues.length === 0
                    ? isDirty
                      ? "bg-[#D97706]"
                      : "bg-[#059669]"
                    : progressPct >= 65
                      ? "bg-[#D97706]"
                      : "bg-[#DC2626]"
                )}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="xs"
              disabled={isAuditing}
              onClick={onRunAudit}
              title="重新 AI 检查"
              className="h-7 gap-1 border-[#CBD5E1] bg-white px-2 text-[11px] font-medium text-[#334155] hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
            >
              {isAuditing ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <RefreshCw className="h-3 w-3" />
              )}
              {isAuditing ? "检查中" : "重检"}
            </Button>

            {unresolvedIssues.length > 0 ? (
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={onApplyAllFixes}
                className="h-7 gap-1 border-[#BFDBFE] bg-[#EFF6FF] px-2 text-[11px] font-semibold text-[#1D4ED8] hover:border-[#2563EB] hover:bg-[#2563EB] hover:text-white"
              >
                <Sparkles className="h-3 w-3" />
                全修
              </Button>
            ) : null}
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#E2E8F0]/70 pt-1.5">
          <span className="truncate text-[10.5px] text-[#64748B]">
            {lastSummary || `已启用 ${enabledRuleCount} 条检查规则`}
          </span>
          <button
            type="button"
            onClick={() => setShowRules(true)}
            className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10.5px] font-medium text-[#475569] transition-colors hover:bg-white hover:text-[#2563EB]"
          >
            <Settings2 className="h-3 w-3" />
            规则 ({enabledRuleCount})
          </button>
        </div>
      </div>

      {/* Multi-stage progress when DeepSeek semantic audit is running */}
      <AiStageProgress
        active={isAuditing}
        compact
        stages={[
          "扫描正文块与已启用检查规则...",
          "DeepSeek 核查隐性泄密与未核实承诺...",
          "生成定位标签与一键脱敏建议...",
        ]}
      />

      {/* Single Primary Home for Issue Diff Cards */}
      <div className="space-y-2.5">
        {unresolvedIssues.length === 0 ? (
          isDirty ? (
            <div className="flex items-start gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB]/80 p-3 text-[12px] text-[#92400E]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
              <div className="min-w-0 flex-1">
                <div className="font-semibold">文稿已变动，建议点击重检确认</div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[#B45309]">
                  本地词库暂未检出明显敏感词，但新增或改写表述建议由 DeepSeek 复核隐性泄密与越界承诺风险。
                </p>
                <Button
                  type="button"
                  size="xs"
                  disabled={isAuditing}
                  onClick={onRunAudit}
                  className="mt-2 h-6 gap-1 bg-[#D97706] px-2.5 text-[10.5px] font-semibold text-white hover:bg-[#B45309]"
                >
                  {isAuditing ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3 w-3" />
                  )}
                  立即重检
                </Button>
              </div>
            </div>
          ) : (
            <div className="flowview-tab-enter space-y-2.5 rounded-xl border border-[#A7F3D0] bg-gradient-to-br from-[#ECFDF5]/85 via-white to-[#EFF6FF]/60 p-3 text-[12px] text-[#047857] shadow-2xs">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
                <div>
                  <div className="font-semibold text-[#065F46]">
                    已通过发前检查 · 可以放心外发
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[#047857]/90">
                    当前版本未检出越界风险或排版截断，可直接预览对方看到的效果或一步导出。
                  </p>
                </div>
              </div>

              {onOpenPreview || onQuickExport ? (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  {onOpenPreview ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={onOpenPreview}
                      className="h-7 gap-1 border-[#A7F3D0] bg-white text-[11px] font-semibold text-[#047857] hover:border-[#059669] hover:bg-[#059669] hover:text-white"
                    >
                      <Eye className="h-3 w-3" />
                      预览收件人效果
                    </Button>
                  ) : null}
                  {onQuickExport ? (
                    <>
                      <Button
                        type="button"
                        size="xs"
                        onClick={() => onQuickExport("pdf")}
                        className="h-7 gap-1 bg-[#059669] text-[11px] font-semibold text-white hover:bg-[#047857]"
                      >
                        <FileText className="h-3 w-3" />
                        导出 PDF
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => onQuickExport("wechat")}
                        className="h-7 gap-1 border-[#CBD5E1] bg-white text-[11px] font-medium text-[#334155] hover:border-[#059669] hover:text-[#047857]"
                      >
                        <Copy className="h-3 w-3" />
                        复制微信文本
                      </Button>
                    </>
                  ) : null}
                </div>
              ) : null}
            </div>
          )
        ) : (
          unresolvedIssues.map((iss) => {
            const isHigh = iss.severity === "high";
            const isLayout =
              iss.category === "layout_overflow" ||
              iss.suggestedFix === "SWITCH_LANDSCAPE";
            const isFocused = focusedIssueId === iss.id;

            const badgeLabel =
              iss.category === "overpromise"
                ? "未核实承诺"
                : iss.category === "semantic_risk"
                  ? "隐性泄密"
                  : isLayout
                    ? "排版溢出"
                    : "敏感词";

            return (
              <div
                key={iss.id}
                ref={(el) => {
                  cardRefs.current[iss.id] = el;
                }}
                className={cn(
                  "relative overflow-hidden rounded-xl border bg-white p-3 pl-3.5 text-[12px] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all",
                  isFocused
                    ? "border-[#2563EB] bg-[#EFF6FF]/40 ring-2 ring-[#BFDBFE]"
                    : "border-[#E2E8F0] hover:border-[#CBD5E1] hover:shadow-xs"
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-2.5 bottom-2.5 left-0 w-[3px] rounded-full",
                    isFocused
                      ? "bg-[#2563EB]"
                      : isHigh
                        ? "bg-[#DC2626]"
                        : "bg-[#D97706]"
                  )}
                />

                <div className="flex items-start justify-between gap-2">
                  <div
                    className={cn(
                      "flex items-center gap-1.5 font-semibold",
                      isHigh ? "text-[#B91C1C]" : "text-[#B45309]"
                    )}
                  >
                    {isHigh ? (
                      <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
                    )}
                    <span>{iss.title}</span>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded px-1.5 py-0.5 text-[9.5px] font-semibold",
                      isHigh
                        ? "bg-[#FEF2F2] text-[#DC2626]"
                        : "bg-[#FFFBEB] text-[#B45309]"
                    )}
                  >
                    {badgeLabel}
                  </span>
                </div>

                <p className="mt-1.5 text-[11px] leading-relaxed text-[#475569]">
                  {iss.reason}
                </p>

                {!isLayout && iss.matchedText ? (
                  <div className="mt-2 space-y-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2 text-[10.5px]">
                    <div className="rounded bg-[#FEF2F2] px-1.5 py-0.5 text-[#B91C1C]">
                      <span className="mr-1 font-mono font-bold">−</span>
                      <span className="line-through">{iss.matchedText}</span>
                    </div>
                    <div className="rounded bg-[#ECFDF5] px-1.5 py-0.5 font-medium text-[#047857]">
                      <span className="mr-1 font-mono font-bold">+</span>
                      <span>
                        {iss.suggestedFix || "（直接删除该敏感表述）"}
                      </span>
                    </div>
                  </div>
                ) : null}

                {iss.sourceRef ? (
                  <button
                    type="button"
                    onClick={() => onOpenSource(iss.sourceRef)}
                    className="mt-1.5 inline-flex max-w-full items-center gap-1 truncate text-left text-[10.5px] font-medium text-[#2563EB] hover:underline"
                  >
                    <Paperclip className="h-2.5 w-2.5 shrink-0" />
                    <span className="truncate">依据：{iss.sourceRef}</span>
                  </button>
                ) : null}

                <div className="mt-2.5 flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => onLocateIssue(iss.targetBlockId, iss.title)}
                    className="h-6 gap-1 border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-medium text-[#334155] hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                  >
                    <MapPin className="h-3 w-3" />
                    定位
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => onApplyFix(iss)}
                    className={cn(
                      "h-6 gap-1 bg-white text-[11px] font-semibold transition-colors",
                      isHigh
                        ? "border-[#FCA5A5] text-[#DC2626] hover:border-[#DC2626] hover:bg-[#DC2626] hover:text-white"
                        : "border-[#FCD34D] text-[#B45309] hover:border-[#D97706] hover:bg-[#D97706] hover:text-white"
                    )}
                  >
                    <Sparkles className="h-3 w-3" />
                    {isLayout ? "切 A4 横向" : "采纳改写"}
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Recently Applied Fixes with 1-Click Undo (keeps left canvas clean) */}
      {recentFixes.length > 0 ? (
        <div className="space-y-1.5 border-t border-[#E2E8F0] pt-3">
          <div className="text-[11.5px] font-semibold text-[#065F46]">
            已采纳改写（{recentFixes.length}）
          </div>
          {recentFixes.map((rec) => (
            <div
              key={rec.issueId}
              className="flex items-center justify-between gap-2 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5]/70 px-2.5 py-1.5 text-[11px] text-[#065F46]"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{rec.issueTitle}</div>
                <div className="truncate text-[10px] text-[#047857]/80">
                  <span className="line-through opacity-75">
                    {rec.beforeText}
                  </span>
                  {" ➔ "}
                  <span>{rec.afterText || "已删除"}</span>
                </div>
              </div>
              {onUndoIssueFix ? (
                <button
                  type="button"
                  onClick={() => onUndoIssueFix(rec.issueId)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#A7F3D0] bg-white px-2 py-0.5 text-[10.5px] font-medium text-[#047857] transition-colors hover:bg-[#D1FAE5]"
                >
                  <RotateCcw className="h-2.5 w-2.5" />
                  撤回
                </button>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
