"use client";

import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  FileSpreadsheet,
  Film,
  Layers,
  Lightbulb,
  Lock,
  Receipt,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildDeliveryEnvelope } from "@/lib/domain/delivery-envelope";
import { getRoleMeta } from "@/lib/domain/role-meta";
import { DEFAULT_VIDEO_INDEX_TITLE } from "@/lib/domain/video-index-defaults";
import { cn } from "@/lib/utils";
import type { Project, ProjectVersion } from "@/types/flowview";

interface MultiViewMatrixProps {
  project: Project;
  activeVersionId: string;
  onEnterEditVersion: (versionId: string) => void;
  onPreviewVersion: (versionId: string) => void;
  onFixAllVersion: (versionId: string) => void;
  onOpenMaterials?: () => void;
}

function formatCurrency(amount: number): string {
  return `¥${amount.toLocaleString("zh-CN")}`;
}

function summarizeBrandIsolation(ver: ProjectVersion): {
  tone: "danger" | "safe" | "partner" | "internal";
  badge: string;
  detail: string;
} {
  const unresolvedBrand = ver.issues.filter(
    (i) =>
      !i.resolved &&
      (i.category === "brand_leak" || i.category === "semantic_risk")
  );
  const hasMaskBrand = ver.rules.some(
    (r) => r.enabled && r.type === "mask_brand"
  );

  if (unresolvedBrand.length > 0) {
    return {
      tone: "danger",
      badge: `⚠️ 发现 ${unresolvedBrand.length} 处敏感身份暴露`,
      detail: `当前落款「${ver.docHeaderBrand}」或正文含敏感身份痕迹，待修改替换`,
    };
  }
  if (ver.role === "client" || hasMaskBrand) {
    return {
      tone: "safe",
      badge: "🛡 已隐藏敏感身份",
      detail: `落款「${ver.docHeaderBrand}」，已剥离内部公司名与敏感品牌暗示`,
    };
  }
  if (ver.role === "partner") {
    return {
      tone: "partner",
      badge: ver.quoteHeader ? "🔒 合作方抬头已锁定" : "🤝 合作方沟通口径",
      detail: ver.quoteHeader
        ? `抬头锁定为「${ver.quoteHeader}」，避免混发给最终客户`
        : `落款「${ver.docHeaderBrand}」，仅面向合作方伙伴沟通`,
    };
  }
  return {
    tone: "internal",
    badge: "🏢 内部实名视角",
    detail: `落款「${ver.docHeaderBrand}」，保留完整内部评估、成本与协同记录`,
  };
}

function summarizePriceIsolation(ver: ProjectVersion): {
  tone: "danger" | "safe" | "partner" | "internal";
  badge: string;
  detail: string;
} {
  const unresolvedPrice = ver.issues.filter(
    (i) => !i.resolved && i.category === "price_leak"
  );
  const hasBlockPrice = ver.rules.some(
    (r) => r.enabled && r.type === "block_price"
  );

  if (unresolvedPrice.length > 0) {
    return {
      tone: "danger",
      badge: "⚠️ 发现价格外露风险",
      detail: `检出残留金额「${unresolvedPrice[0]?.matchedText?.slice(0, 26) ?? "敏感报价"}」，建议及时移除`,
    };
  }

  if (ver.quoteItems && ver.quoteItems.length > 0) {
    const confirmedTotal = ver.quoteItems.reduce(
      (sum, item) =>
        sum + (item.unitPrice !== null ? item.unitPrice * item.qty : 0),
      0
    );
    const pendingCount = ver.quoteItems.filter(
      (item) => item.unitPrice === null
    ).length;
    return {
      tone: "partner",
      badge: `💰 渠道专供 ${formatCurrency(confirmedTotal)}`,
      detail:
        pendingCount > 0
          ? `含 ${pendingCount} 项待确认选配件显式留白挂起，绝不瞎编估算价`
          : `共 ${ver.quoteItems.length} 项配置明细已锁定核算`,
    };
  }

  if (ver.internalDealBoard) {
    const opps = ver.internalDealBoard.hiddenOpportunities;
    return {
      tone: "internal",
      badge: "📊 拆单核价对比 + 新商机",
      detail:
        opps.length > 0
          ? `对比原商机核价差异，并捕获 ${opps.length} 项隐藏新商机（${opps[0]?.estimatedValue ?? "待评估"}）`
          : "内部底价核算、差旅成本与商务请示全透明",
    };
  }

  if (hasBlockPrice) {
    return {
      tone: "safe",
      badge: "🚫 报价完全屏蔽",
      detail: "当前视角零商务金额外露，仅聚焦工程/技术交付核查",
    };
  }

  return {
    tone: ver.role === "internal" ? "internal" : "partner",
    badge: ver.role === "internal" ? "📊 内部预算可见" : "📋 分项商务口径",
    detail:
      ver.role === "internal"
        ? "保留真实预算上限与排期约束供内部协同评估"
        : "按受众预算边界定制商务说明，隔离无关底价",
  };
}

function summarizeDeliverableShape(ver: ProjectVersion): {
  icon: "video" | "quote" | "internal" | "table";
  label: string;
  subtext: string;
} {
  if (ver.inspectionRows && ver.inspectionRows.length > 0) {
    if (ver.videoIndexMode === "compact") {
      return {
        icon: "video",
        label: `关键视频画面打点（${ver.inspectionRows.length} 个时间点）`,
        subtext: "极简 2 列模式 · 适配 A4 纵向",
      };
    }
    const layoutNote =
      ver.printOrientation === "landscape"
        ? "A4 横向 1 页完整容纳"
        : "A4 纵向宽表待切横向";
    return {
      icon: "video",
      label: `${ver.videoIndexTitle || DEFAULT_VIDEO_INDEX_TITLE}（${ver.inspectionRows.length} 条锚点）`,
      subtext: layoutNote,
    };
  }
  if (ver.quoteItems && ver.quoteItems.length > 0) {
    return {
      icon: "quote",
      label: `锁定抬头报价单（${ver.quoteItems.length} 项）+ 伴随回复草稿`,
      subtext: ver.quoteHeader ? `客户抬头：${ver.quoteHeader}` : "渠道独立报价单",
    };
  }
  if (ver.internalDealBoard) {
    return {
      icon: "internal",
      label: "原项目卡核价对比 + 潜在新商机跟进面板",
      subtext: `${ver.sections.length} 个内部推进段落 · 仅限内部流转`,
    };
  }
  if (ver.genericTable) {
    return {
      icon: "table",
      label: `${ver.genericTable.title}（${ver.genericTable.columns.length} 列 × ${ver.genericTable.rows.length} 行）`,
      subtext: `${ver.sections.length} 个定制说明模块 · ${ver.printOrientation === "landscape" ? "A4 横向" : "A4 纵向"}`,
    };
  }
  return {
    icon: "table",
    label: `结构化交付文档（${ver.sections.length} 个核心章节）`,
    subtext: ver.printOrientation === "landscape" ? "A4 横向排版" : "A4 纵向排版",
  };
}

const TONE_CELL_STYLES = {
  danger: "border-[#FECACA] bg-[#FEF2F2]/85 text-[#991B1B]",
  safe: "border-[#A7F3D0] bg-[#ECFDF5]/70 text-[#065F46]",
  partner: "border-[#FDE68A] bg-[#FFFBEB]/80 text-[#92400E]",
  internal: "border-[#DDD6FE] bg-[#F5F3FF]/80 text-[#5B21B6]",
};

export function MultiViewMatrix({
  project,
  activeVersionId,
  onEnterEditVersion,
  onPreviewVersion,
  onFixAllVersion,
  onOpenMaterials,
}: MultiViewMatrixProps) {
  const versions = project.versions;
  const totalUnresolved = versions.reduce(
    (sum, v) => sum + v.issues.filter((i) => !i.resolved).length,
    0
  );

  const gridColsClass =
    versions.length === 1
      ? "grid-cols-1"
      : versions.length === 2
        ? "grid-cols-1 md:grid-cols-2"
        : "grid-cols-1 lg:grid-cols-3";

  return (
    <div className="space-y-4">
      {/* Top Hero Strip: One Source -> Multi-View Isolation Architecture */}
      <div className="relative overflow-hidden rounded-2xl border border-[#DBEAFE] bg-gradient-to-br from-[#EFF6FF] via-white to-[#F5F3FF] p-4 shadow-2xs sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#BFDBFE] bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-[#1D4ED8]">
              <Layers className="h-3 w-3 text-[#2563EB]" />
              全版本内容对比 · 发前防穿帮
            </div>
            <h2 className="text-[16px] font-bold tracking-tight text-[#0F172A] sm:text-[17px]">
              同源 {project.materials.length} 份原始记录 ➔ 拆给{" "}
              {versions.length} 类收件人看
            </h2>
            <p className="text-[12px] text-[#475569]">
              一眼对比同一项目给不同人看时，哪些<strong>公司名已隐藏</strong>、
              <strong>价格已分开</strong>、以及<strong>内容模块有何不同</strong>。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenMaterials ? (
              <button
                type="button"
                onClick={onOpenMaterials}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3 py-1.5 text-[11.5px] font-medium text-[#334155] shadow-2xs transition-colors hover:border-[#93C5FD] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-[#2563EB]" />
                查看原始项目记录 ({project.materials.length})
              </button>
            ) : null}

            {totalUnresolved > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-[11.5px] font-semibold text-[#DC2626]">
                <ShieldAlert className="h-3.5 w-3.5" />
                共 {totalUnresolved} 处发前风险待修改
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1.5 text-[11.5px] font-semibold text-[#047857]">
                <ShieldCheck className="h-3.5 w-3.5" />
                全部版本均已通过发前检查
              </span>
            )}
          </div>
        </div>

        {/* Cross-View Dimension Comparison Matrix */}
        <div className="mt-4 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white/95">
          <table className="w-full min-w-[640px] border-collapse text-left text-[12px]">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                <th className="w-[132px] px-3.5 py-2.5 text-[11px] font-semibold text-[#64748B]">
                  对比维度
                </th>
                {versions.map((ver) => {
                  const meta = getRoleMeta(ver.role);
                  const isCurrent = ver.id === activeVersionId;
                  return (
                    <th key={ver.id} className="px-3.5 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold",
                            meta.bgColor,
                            meta.textColor,
                            meta.borderColor
                          )}
                        >
                          <span
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              meta.dotColor
                            )}
                          />
                          {meta.shortLabel}
                        </span>
                        <span className="truncate font-semibold text-[#0F172A]">
                          {ver.name}
                        </span>
                        {isCurrent ? (
                          <span className="rounded bg-[#EFF6FF] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#2563EB]">
                            当前
                          </span>
                        ) : null}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {/* Row 0: Recipient Human Flow Path */}
              <tr>
                <td className="bg-[#F8FAFC]/60 px-3.5 py-3 align-top font-semibold text-[#334155]">
                  <div className="flex items-center gap-1.5">
                    <Send className="h-3.5 w-3.5 text-[#2563EB]" />
                    <span>收件流转路径</span>
                  </div>
                </td>
                {versions.map((ver) => {
                  const env = buildDeliveryEnvelope(project, ver);
                  return (
                    <td key={ver.id} className="px-3.5 py-3 align-top">
                      <div className="rounded-lg border border-[#DBEAFE] bg-[#F8FAFC] px-2.5 py-1.5">
                        <div className="text-[11.5px] font-semibold text-[#0F172A]">
                          {env.compactRouteText}
                        </div>
                        <div className="mt-0.5 text-[10.5px] text-[#64748B]">
                          {env.channelHint} · {env.timingNote}
                        </div>
                      </div>
                    </td>
                  );
                })}
              </tr>

              {/* Row 1: Brand & Identity */}
              <tr>
                <td className="bg-[#F8FAFC]/60 px-3.5 py-3 align-top font-semibold text-[#334155]">
                  <div className="flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 text-[#64748B]" />
                    <span>品牌与身份</span>
                  </div>
                </td>
                {versions.map((ver) => {
                  const info = summarizeBrandIsolation(ver);
                  return (
                    <td key={ver.id} className="px-3.5 py-3 align-top">
                      <div
                        className={cn(
                          "rounded-lg border px-2.5 py-1.5",
                          TONE_CELL_STYLES[info.tone]
                        )}
                      >
                        <div className="text-[11.5px] font-semibold">
                          {info.badge}
                        </div>
                        <div className="mt-0.5 text-[11px] leading-snug opacity-90">
                          {info.detail}
                        </div>
                      </div>
                    </td>
                  );
                })}
              </tr>

              {/* Row 2: Pricing & Commercials */}
              <tr>
                <td className="bg-[#F8FAFC]/60 px-3.5 py-3 align-top font-semibold text-[#334155]">
                  <div className="flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 text-[#64748B]" />
                    <span>价格与底牌</span>
                  </div>
                </td>
                {versions.map((ver) => {
                  const info = summarizePriceIsolation(ver);
                  return (
                    <td key={ver.id} className="px-3.5 py-3 align-top">
                      <div
                        className={cn(
                          "rounded-lg border px-2.5 py-1.5",
                          TONE_CELL_STYLES[info.tone]
                        )}
                      >
                        <div className="text-[11.5px] font-semibold">
                          {info.badge}
                        </div>
                        <div className="mt-0.5 text-[11px] leading-snug opacity-90">
                          {info.detail}
                        </div>
                      </div>
                    </td>
                  );
                })}
              </tr>

              {/* Row 3: Deliverable Modules */}
              <tr>
                <td className="bg-[#F8FAFC]/60 px-3.5 py-3 align-top font-semibold text-[#334155]">
                  <div className="flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-[#64748B]" />
                    <span>专属交付模块</span>
                  </div>
                </td>
                {versions.map((ver) => {
                  const shape = summarizeDeliverableShape(ver);
                  return (
                    <td key={ver.id} className="px-3.5 py-3 align-top">
                      <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5">
                        <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#0F172A]">
                          {shape.icon === "video" ? (
                            <Film className="h-3.5 w-3.5 shrink-0 text-[#0284C7]" />
                          ) : shape.icon === "quote" ? (
                            <Receipt className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
                          ) : shape.icon === "internal" ? (
                            <Lightbulb className="h-3.5 w-3.5 shrink-0 text-[#7C3AED]" />
                          ) : (
                            <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                          )}
                          <span>{shape.label}</span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#64748B]">
                          {shape.subtext}
                        </div>
                      </div>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Side-by-Side Version Cards */}
      <div className={cn("grid gap-4", gridColsClass)}>
        {versions.map((ver) => {
          const meta = getRoleMeta(ver.role);
          const isCurrent = ver.id === activeVersionId;
          const unresolved = ver.issues.filter((i) => !i.resolved);
          const highCount = unresolved.filter((i) => i.severity === "high").length;
          const activeRules = ver.rules.filter((r) => r.enabled);

          return (
            <div
              key={ver.id}
              className={cn(
                "flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-2xs transition-all duration-200 hover:shadow-md",
                isCurrent
                  ? "border-[#3B82F6] ring-2 ring-[#DBEAFE]"
                  : "border-[#E2E8F0] hover:border-[#BFDBFE]"
              )}
            >
              <div>
                {/* Card Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold",
                          meta.bgColor,
                          meta.textColor,
                          meta.borderColor
                        )}
                      >
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            meta.dotColor
                          )}
                        />
                        {meta.label}
                      </span>
                      {unresolved.length === 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10.5px] font-semibold text-[#059669]">
                          <CheckCircle2 className="h-3 w-3" />
                          发前检查已通过
                        </span>
                      ) : (
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold",
                            highCount > 0
                              ? "bg-[#FEF2F2] text-[#DC2626]"
                              : "bg-[#FFFBEB] text-[#D97706]"
                          )}
                        >
                          {highCount > 0 ? (
                            <ShieldAlert className="h-3 w-3" />
                          ) : (
                            <AlertTriangle className="h-3 w-3" />
                          )}
                          {unresolved.length} 项待处理
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 truncate text-[14.5px] font-bold text-[#0F172A]">
                      {ver.name}
                    </h3>
                  </div>
                </div>

                {/* Active Guardrail Pills */}
                <div className="mt-2.5 flex flex-wrap gap-1">
                  {activeRules.slice(0, 4).map((rule) => (
                    <span
                      key={rule.id}
                      title={rule.description}
                      className="inline-flex items-center rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[10px] font-medium text-[#475569]"
                    >
                      {rule.label}
                    </span>
                  ))}
                  {activeRules.length === 0 ? (
                    <span className="text-[10.5px] text-[#94A3B8]">
                      内部开放视角（无对外脱敏限制）
                    </span>
                  ) : null}
                </div>

                {/* Miniature Paper Preview */}
                <div className="mt-3 space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/80 p-3">
                  <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0]/80 pb-1.5 text-[10.5px]">
                    <span className="truncate font-medium text-[#64748B]">
                      页眉：{ver.docHeaderBrand}
                    </span>
                    <span className="shrink-0 rounded bg-white px-1.5 py-0.5 text-[10px] text-[#64748B]">
                      {ver.printOrientation === "landscape"
                        ? "A4 横向"
                        : "A4 纵向"}
                    </span>
                  </div>

                  <div className="line-clamp-1 text-[13px] font-bold text-[#0F172A]">
                    {ver.docTitle}
                  </div>
                  <p className="line-clamp-3 text-[11.5px] leading-relaxed text-[#475569]">
                    {ver.introText}
                  </p>

                  <div className="border-t border-dashed border-[#E2E8F0] pt-1.5 text-[10.5px] text-[#64748B]">
                    <span className="line-clamp-1">
                      页脚：{ver.footerNote}
                    </span>
                  </div>
                </div>

                {/* Quick Fix Strip right inside Matrix if issues exist */}
                {unresolved.length > 0 ? (
                  <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2]/80 px-2.5 py-2 text-[11px] text-[#991B1B]">
                    <span className="line-clamp-1 font-medium">
                      待拦截：{unresolved.map((u) => u.title).join("、")}
                    </span>
                    <button
                      type="button"
                      onClick={() => onFixAllVersion(ver.id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#DC2626] px-2 py-1 text-[10.5px] font-semibold text-white shadow-2xs transition-colors hover:bg-[#B91C1C]"
                    >
                      <Sparkles className="h-2.5 w-2.5" />
                      一键修复 ({unresolved.length})
                    </button>
                  </div>
                ) : null}
              </div>

              {/* Card Footer Actions */}
              <div className="mt-3.5 flex items-center gap-2 border-t border-[#F1F5F9] pt-3">
                <Button
                  type="button"
                  size="xs"
                  onClick={() => onEnterEditVersion(ver.id)}
                  className="h-8 flex-1 gap-1 rounded-lg bg-[#2563EB] text-[11.5px] font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  编辑此版
                  <ArrowRight className="h-3 w-3" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => onPreviewVersion(ver.id)}
                  className="h-8 gap-1 rounded-lg border-[#E2E8F0] px-2.5 text-[11.5px] text-[#475569] hover:border-[#BFDBFE] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                >
                  <Eye className="h-3.5 w-3.5" />
                  预览效果
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
