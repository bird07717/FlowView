"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileSpreadsheet,
  Lock,
  Paperclip,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFlowViewStore } from "@/store/useFlowViewStore";
import { useHydrated } from "@/lib/use-hydrated";
import { getRoleMeta } from "@/lib/role-meta";
import { cn } from "@/lib/utils";

export default function WorkspacePreviewPage() {
  const hydrated = useHydrated();
  const params = useParams<{ id: string }>();
  const projectId = params?.id;

  const project = useFlowViewStore((s) =>
    s.projects.find((p) => p.id === projectId)
  );
  const setActiveVersion = useFlowViewStore((s) => s.setActiveVersion);

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] p-6">
        <div className="mx-auto max-w-6xl space-y-5">
          <div className="h-12 animate-pulse rounded-xl bg-white" />
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-10">
            <div className="h-[520px] animate-pulse rounded-xl bg-white lg:col-span-7" />
            <div className="h-[520px] animate-pulse rounded-xl bg-white lg:col-span-3" />
          </div>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 text-center">
        <div className="max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-xs">
          <h1 className="text-[18px] font-semibold text-[#0F172A]">
            未找到该项目
          </h1>
          <p className="mt-2 text-[13px] text-[#64748B]">
            项目可能已被删除，或本地演示数据已重置。
          </p>
          <Button asChild className="mt-5 bg-[#2563EB] text-white hover:bg-[#1D4ED8]">
            <Link href="/">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              返回首页工作台
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const activeVersion =
    project.versions.find((v) => v.id === project.activeVersionId) ??
    project.versions[0];
  const unresolvedIssues = activeVersion
    ? activeVersion.issues.filter((i) => !i.resolved)
    : [];
  const unresolvedHigh = unresolvedIssues.filter((i) => i.severity === "high");

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      {/* Top Workspace Bar */}
      <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] bg-white px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="h-8 gap-1 rounded-lg px-2 text-[12px] text-[#475569] hover:bg-[#F1F5F9]"
          >
            <Link href="/">
              <ArrowLeft className="h-3.5 w-3.5" />
              返回首页
            </Link>
          </Button>
          <div className="h-4 w-px bg-[#E2E8F0]" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-[14px] font-semibold text-[#0F172A]">
                {project.name}
              </span>
              <span className="font-mono-tabular hidden rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-medium text-[#64748B] sm:inline">
                {project.code}
              </span>
            </div>
          </div>
        </div>

        {/* Version switcher */}
        <div className="flex flex-wrap items-center gap-1.5">
          {project.versions.map((ver) => {
            const meta = getRoleMeta(ver.role);
            const active = ver.id === activeVersion?.id;
            return (
              <button
                key={ver.id}
                type="button"
                onClick={() => setActiveVersion(project.id, ver.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-medium transition-all",
                  active
                    ? cn(meta.bgColor, meta.textColor, meta.borderColor, "shadow-xs")
                    : "border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#CBD5E1] hover:text-[#0F172A]"
                )}
              >
                <span className={cn("h-1.5 w-1.5 rounded-full", meta.dotColor)} />
                {ver.name}
              </button>
            );
          })}
        </div>

        {/* Compliance chip */}
        <div>
          {unresolvedHigh.length > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-3 py-1 text-[12px] font-medium text-[#DC2626]">
              <ShieldAlert className="h-3.5 w-3.5" />
              {unresolvedHigh.length} 项高危越界待审
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1 text-[12px] font-medium text-[#059669]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              当前版本合规
            </span>
          )}
        </div>
      </header>

      {/* Transition Notice */}
      <div className="border-b border-[#DBEAFE] bg-[#EFF6FF] px-4 py-2 text-center text-[12px] text-[#1D4ED8] sm:px-6">
        <Sparkles className="mr-1.5 inline h-3.5 w-3.5" />
        当前为 <strong>Phase 1 过渡预览页</strong>：已完整加载三场景种子数据与版本切换；完整左 70% 可编辑交付画布（含照片↔视频跳秒、A4 打印边界检测）与右 30% DeepSeek 助手将在 Phase 2–3 接入。
      </div>

      {/* 70/30 Preview Layout */}
      <main className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 gap-5 p-4 sm:p-6 lg:grid-cols-10">
        {/* Left 70%: Document Preview */}
        <section className="space-y-4 lg:col-span-7">
          {activeVersion ? (
            <div className="flowview-paper-shadow space-y-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
                <span className="text-[12px] font-medium text-[#475569]">
                  {activeVersion.docHeaderBrand}
                </span>
                <span className="font-mono-tabular rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] text-[#64748B]">
                  {activeVersion.printOrientation === "landscape"
                    ? "A4 横向排版"
                    : "A4 纵向排版"}
                </span>
              </div>

              <div>
                <h1 className="text-[22px] font-bold tracking-tight text-[#0F172A]">
                  {activeVersion.docTitle}
                </h1>
                {activeVersion.docSubtitle ? (
                  <p className="mt-1 text-[13px] text-[#64748B]">
                    {activeVersion.docSubtitle}
                  </p>
                ) : null}
              </div>

              <p className="rounded-xl bg-[#F8FAFC] p-4 text-[13px] leading-relaxed text-[#334155]">
                {activeVersion.introText}
              </p>

              {activeVersion.quoteHeader ? (
                <div className="flex items-center gap-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5 text-[12px] font-medium text-[#B45309]">
                  <Lock className="h-3.5 w-3.5" />
                  抬头已物理锁定：{activeVersion.quoteHeader}
                </div>
              ) : null}

              {activeVersion.inspectionRows &&
              activeVersion.inspectionRows.length > 0 ? (
                <div className="space-y-2">
                  <h2 className="flex items-center gap-1.5 text-[13px] font-semibold text-[#0F172A]">
                    <FileSpreadsheet className="h-4 w-4 text-[#0284C7]" />
                    水下巡查影像索引表（{activeVersion.inspectionRows.length} 条记录）
                  </h2>
                  <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
                    <table className="w-full min-w-[640px] text-left text-[12px]">
                      <thead className="bg-[#F8FAFC] text-[#475569]">
                        <tr>
                          <th className="px-3 py-2 font-semibold">桥名</th>
                          <th className="px-3 py-2 font-semibold">墩号</th>
                          <th className="px-3 py-2 font-semibold">朝向</th>
                          <th className="px-3 py-2 font-semibold">拍摄时间</th>
                          <th className="px-3 py-2 font-semibold">原始文件名</th>
                          <th className="px-3 py-2 font-semibold">视频时间</th>
                          <th className="px-3 py-2 font-semibold">摘要</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F9]">
                        {activeVersion.inspectionRows.map((row) => (
                          <tr key={row.id} className="hover:bg-[#F8FAFC]">
                            <td className="px-3 py-2">{row.bridgeName}</td>
                            <td className="font-mono-tabular px-3 py-2 font-semibold">
                              {row.pierCode}
                            </td>
                            <td className="px-3 py-2">{row.orientation}</td>
                            <td className="font-mono-tabular px-3 py-2 text-[#64748B]">
                              {row.capturedAt}
                            </td>
                            <td className="font-mono-tabular px-3 py-2 text-[#64748B]">
                              {row.rawFileName}
                            </td>
                            <td className="font-mono-tabular px-3 py-2 font-medium text-[#0284C7]">
                              {row.videoTimecode}
                            </td>
                            <td className="px-3 py-2 text-[#334155]">
                              {row.summary}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}

              {activeVersion.genericTable ? (
                <div className="space-y-2">
                  <h2 className="text-[13px] font-semibold text-[#0F172A]">
                    {activeVersion.genericTable.title}
                  </h2>
                  <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
                    <table className="w-full text-left text-[12px]">
                      <thead className="bg-[#F8FAFC] text-[#475569]">
                        <tr>
                          {activeVersion.genericTable.columns.map((col) => (
                            <th key={col} className="px-3 py-2 font-semibold">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F9]">
                        {activeVersion.genericTable.rows.map((r, rIdx) => (
                          <tr key={rIdx}>
                            {r.map((cell, cIdx) => (
                              <td key={cIdx} className="px-3 py-2 text-[#334155]">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}

              {activeVersion.quoteItems && activeVersion.quoteItems.length > 0 ? (
                <div className="space-y-2">
                  <h2 className="text-[13px] font-semibold text-[#0F172A]">
                    分项报价明细
                  </h2>
                  <div className="divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0]">
                    {activeVersion.quoteItems.map((item) => (
                      <div
                        key={item.id}
                        className={cn(
                          "flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-[12px]",
                          item.unitPrice === null ? "bg-[#FFFBEB]" : "bg-white"
                        )}
                      >
                        <div>
                          <div className="font-semibold text-[#0F172A]">
                            {item.name}
                          </div>
                          <div className="mt-0.5 text-[#64748B]">
                            {item.pendingNote || item.spec}
                          </div>
                        </div>
                        <div className="font-mono-tabular font-semibold text-[#0F172A]">
                          {item.unitPrice === null
                            ? "待确认挂起"
                            : `¥${item.unitPrice.toLocaleString("zh-CN")}`}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {activeVersion.internalDealBoard ? (
                <div className="space-y-2.5 rounded-xl border border-[#DDD6FE] bg-[#F5F3FF] p-4 text-[12px]">
                  <div className="font-semibold text-[#5B21B6]">
                    内部核价 Diff 与隐藏商机面板
                  </div>
                  <div className="text-[#475569]">
                    <strong>原基线：</strong>
                    {activeVersion.internalDealBoard.originalBaseline}
                  </div>
                  <div className="text-[#475569]">
                    <strong>新计划：</strong>
                    {activeVersion.internalDealBoard.revisedPlan}
                  </div>
                  {activeVersion.internalDealBoard.hiddenOpportunities.map(
                    (opp) => (
                      <div
                        key={opp.id}
                        className="rounded-lg border border-[#DDD6FE] bg-white p-3"
                      >
                        <div className="font-semibold text-[#0F172A]">
                          💡 隐藏商机：{opp.title}
                        </div>
                        <div className="mt-1 text-[#64748B]">
                          预估：{opp.estimatedValue}
                        </div>
                      </div>
                    )
                  )}
                </div>
              ) : null}

              {activeVersion.sections.map((sec) => (
                <div key={sec.id} className="space-y-1.5">
                  <h2 className="text-[14px] font-semibold text-[#0F172A]">
                    {sec.heading}
                  </h2>
                  <p className="text-[13px] leading-relaxed whitespace-pre-line text-[#475569]">
                    {sec.body}
                  </p>
                </div>
              ))}

              <div className="border-t border-[#F1F5F9] pt-4 text-[12px] text-[#64748B]">
                {activeVersion.footerNote}
              </div>
            </div>
          ) : null}
        </section>

        {/* Right 30%: Audit & Materials Summary */}
        <aside className="space-y-4 lg:col-span-3">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[13px] font-semibold text-[#0F172A]">
                审校待拆雷项 ({unresolvedIssues.length})
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-medium text-[#64748B]">
                <Paperclip className="h-3 w-3" />
                {project.materials.length} 物料
              </span>
            </div>

            <div className="mt-3 space-y-2.5">
              {unresolvedIssues.length === 0 ? (
                <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-[12px] text-[#059669]">
                  当前版本暂无待处理风险项。
                </div>
              ) : (
                unresolvedIssues.map((iss) => (
                  <div
                    key={iss.id}
                    className={cn(
                      "rounded-xl border p-3 text-[12px]",
                      iss.severity === "high"
                        ? "border-[#FECACA] bg-[#FEF2F2]"
                        : "border-[#FDE68A] bg-[#FFFBEB]"
                    )}
                  >
                    <div
                      className={cn(
                        "flex items-center gap-1.5 font-semibold",
                        iss.severity === "high"
                          ? "text-[#DC2626]"
                          : "text-[#B45309]"
                      )}
                    >
                      {iss.severity === "high" ? (
                        <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      )}
                      {iss.title}
                    </div>
                    <p className="mt-1 leading-relaxed text-[#475569]">
                      {iss.reason}
                    </p>
                    {iss.sourceRef ? (
                      <p className="mt-1.5 text-[11px] text-[#64748B]">
                        溯源：{iss.sourceRef}
                      </p>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
            <h3 className="text-[13px] font-semibold text-[#0F172A]">
              信息缺口提示 ({project.gaps.length})
            </h3>
            <ul className="mt-3 space-y-2 text-[12px] text-[#475569]">
              {project.gaps.length === 0 ? (
                <li className="text-[#94A3B8]">暂无未闭环缺口</li>
              ) : (
                project.gaps.map((g) => (
                  <li
                    key={g.id}
                    className="rounded-lg border border-[#F1F5F9] bg-[#F8FAFC] p-2.5 leading-relaxed"
                  >
                    • {g.text}
                  </li>
                ))
              )}
            </ul>
          </div>
        </aside>
      </main>
    </div>
  );
}
