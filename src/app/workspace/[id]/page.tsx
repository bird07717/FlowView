"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Paperclip,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { WorkspaceHeader } from "@/components/workspace/WorkspaceHeader";
import { DeliverableCanvas } from "@/components/workspace/DeliverableCanvas";
import { useFlowViewStore } from "@/store/useFlowViewStore";
import { useHydrated } from "@/lib/use-hydrated";
import { computeAllFixesPatch, computeIssueFixPatch } from "@/lib/apply-issue-fix";
import { cn } from "@/lib/utils";
import type { AuditIssue, HiddenOpportunity, ProjectVersion } from "@/types/flowview";
import { useParams } from "next/navigation";

export default function WorkspacePage() {
  const hydrated = useHydrated();
  const params = useParams<{ id: string }>();
  const projectId = params?.id;

  const project = useFlowViewStore((s) =>
    s.projects.find((p) => p.id === projectId)
  );
  const setActiveVersion = useFlowViewStore((s) => s.setActiveVersion);
  const addVersion = useFlowViewStore((s) => s.addVersion);
  const updateVersion = useFlowViewStore((s) => s.updateVersion);
  const updateOpportunityStatus = useFlowViewStore(
    (s) => s.updateOpportunityStatus
  );

  const [highlightedBlockId, setHighlightedBlockId] = useState<string | null>(
    null
  );
  const highlightTimerRef = useRef<number | null>(null);

  const locateBlock = useCallback((blockId?: string) => {
    if (!blockId) return;
    const el = document.querySelector(`[data-block-id="${blockId}"]`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    setHighlightedBlockId(blockId);
    if (highlightTimerRef.current) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedBlockId(null);
    }, 1800);
  }, []);

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] p-6">
        <div className="mx-auto max-w-[1440px] space-y-5">
          <div className="h-12 animate-pulse rounded-xl bg-white" />
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-10">
            <div className="h-[600px] animate-pulse rounded-xl bg-white lg:col-span-7" />
            <div className="h-[600px] animate-pulse rounded-xl bg-white lg:col-span-3" />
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

  if (!activeVersion) return null;

  const unresolvedIssues = activeVersion.issues.filter((i) => !i.resolved);

  const handlePatchVersion = (patch: Partial<ProjectVersion>) => {
    updateVersion(project.id, activeVersion.id, patch);
  };

  const handleApplyIssueFix = (issue: AuditIssue) => {
    const patch = computeIssueFixPatch(activeVersion, issue);
    updateVersion(project.id, activeVersion.id, {
      ...patch,
      issues: activeVersion.issues.map((i) =>
        i.id === issue.id ? { ...i, resolved: true } : i
      ),
    });
    toast.success(
      issue.category === "layout_overflow"
        ? "已切换 A4 横向防截断自适应排版"
        : `已修复「${issue.title}」`
    );
  };

  const handleApplyAllFixes = () => {
    const patch = computeAllFixesPatch(activeVersion);
    updateVersion(project.id, activeVersion.id, patch);
    toast.success("已一键脱敏并修复全部待处理风险");
  };

  const handleUpdateOpportunity = (
    oppId: string,
    status: HiddenOpportunity["status"]
  ) => {
    updateOpportunityStatus(project.id, activeVersion.id, oppId, status);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <WorkspaceHeader
        project={project}
        activeVersion={activeVersion}
        onSelectVersion={(versionId) => setActiveVersion(project.id, versionId)}
        onAddVersion={(version) => addVersion(project.id, version)}
        onOpenPreview={() => toast.info("纯净白标分享预览页将在 Phase 4 接入")}
        onRequestExport={(format) =>
          toast.info(`${format.toUpperCase()} 导出器将在 Phase 4 接入`)
        }
        onClickRiskPill={() => locateBlock(unresolvedIssues[0]?.targetBlockId)}
      />

      <main className="mx-auto grid w-full max-w-[1480px] flex-1 grid-cols-1 gap-5 px-4 py-5 sm:px-5 lg:grid-cols-10">
        {/* Left 70%: Editable Interactive Deliverable Canvas */}
        <section className="min-w-0 lg:col-span-7">
          <DeliverableCanvas
            version={activeVersion}
            highlightedBlockId={highlightedBlockId}
            onPatchVersion={handlePatchVersion}
            onApplyIssueFix={handleApplyIssueFix}
            onUpdateOpportunity={handleUpdateOpportunity}
            onClickSource={(ref) => toast.info(`原始依据：${ref}`)}
          />
        </section>

        {/* Right 30%: Phase 2 Quick Audit Panel (upgraded to FlowViewAssistant in Phase 3) */}
        <aside className="space-y-4 lg:col-span-3">
          <div className="sticky top-[68px] space-y-4">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-1.5 text-[14px] font-semibold text-[#0F172A]">
                  <Sparkles className="h-4 w-4 text-[#2563EB]" />
                  审校待拆雷项 ({unresolvedIssues.length})
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-medium text-[#64748B]">
                  <Paperclip className="h-3 w-3" />
                  {project.materials.length} 物料
                </span>
              </div>

              {unresolvedIssues.length > 0 ? (
                <Button
                  size="sm"
                  onClick={handleApplyAllFixes}
                  className="mt-3 h-8 w-full gap-1.5 rounded-lg bg-[#2563EB] text-[12px] text-white hover:bg-[#1D4ED8]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  一键脱敏并修复全部 ({unresolvedIssues.length})
                </Button>
              ) : null}

              <div className="mt-3 space-y-2.5">
                {unresolvedIssues.length === 0 ? (
                  <div className="flex items-center gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-[12px] font-medium text-[#059669]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    当前版本全部风险已清零，可安心导出！
                  </div>
                ) : (
                  unresolvedIssues.map((iss) => {
                    const isHigh = iss.severity === "high";
                    return (
                      <div
                        key={iss.id}
                        className={cn(
                          "rounded-xl border p-3 text-[12px]",
                          isHigh
                            ? "border-[#FECACA] bg-[#FEF2F2]"
                            : "border-[#FDE68A] bg-[#FFFBEB]"
                        )}
                      >
                        <div
                          className={cn(
                            "flex items-center gap-1.5 font-semibold",
                            isHigh ? "text-[#DC2626]" : "text-[#B45309]"
                          )}
                        >
                          {isHigh ? (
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
                          <p className="mt-1 text-[11px] text-[#64748B]">
                            溯源：{iss.sourceRef}
                          </p>
                        ) : null}
                        <div className="mt-2.5 flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() => locateBlock(iss.targetBlockId)}
                            className="bg-white text-[11px]"
                          >
                            定位画布
                          </Button>
                          <Button
                            type="button"
                            size="xs"
                            onClick={() => handleApplyIssueFix(iss)}
                            className={cn(
                              "gap-1 text-[11px] text-white",
                              isHigh
                                ? "bg-[#DC2626] hover:bg-[#B91C1C]"
                                : "bg-[#D97706] hover:bg-[#B45309]"
                            )}
                          >
                            <Sparkles className="h-3 w-3" />
                            {iss.category === "layout_overflow"
                              ? "切 A4 横向"
                              : "一键脱敏"}
                          </Button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
