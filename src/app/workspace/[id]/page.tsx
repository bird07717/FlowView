"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { WorkspaceHeader } from "@/components/workspace/WorkspaceHeader";
import { DeliverableCanvas } from "@/components/workspace/DeliverableCanvas";
import { ExportConfirmModal } from "@/components/workspace/ExportConfirmModal";
import { SharePreviewModal } from "@/components/workspace/SharePreviewModal";
import { FlowViewAssistant } from "@/components/assistant/FlowViewAssistant";
import { useFlowViewStore } from "@/store/useFlowViewStore";
import { useHydrated } from "@/lib/use-hydrated";
import { computeAllFixesPatch, computeIssueFixPatch } from "@/lib/apply-issue-fix";
import { exportVersionToPdf } from "@/lib/export-pdf";
import { exportVersionToDocx } from "@/lib/export-docx";
import { buildWechatText, copyVersionToWechat } from "@/lib/export-wechat";
import type {
  AuditIssue,
  HiddenOpportunity,
  ProjectVersion,
} from "@/types/flowview";

function exportTimeLabel(): string {
  const d = new Date();
  return `今天 ${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes()
  ).padStart(2, "0")}`;
}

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
  const toggleRule = useFlowViewStore((s) => s.toggleRule);
  const addRule = useFlowViewStore((s) => s.addRule);
  const removeRule = useFlowViewStore((s) => s.removeRule);
  const toggleGap = useFlowViewStore((s) => s.toggleGap);
  const applyCrossViewAppend = useFlowViewStore((s) => s.applyCrossViewAppend);
  const addChatMessage = useFlowViewStore((s) => s.addChatMessage);
  const addExportHistory = useFlowViewStore((s) => s.addExportHistory);
  const updateOpportunityStatus = useFlowViewStore(
    (s) => s.updateOpportunityStatus
  );

  const [assistantTab, setAssistantTab] = useState("audit");
  const [viewMode, setViewMode] = useState<"editor" | "matrix">("editor");
  const [recentlyUpdatedVersionIds, setRecentlyUpdatedVersionIds] = useState<
    string[]
  >([]);
  const [previewVersionOverrideId, setPreviewVersionOverrideId] = useState<
    string | null
  >(null);
  const [externalSourceTrigger, setExternalSourceTrigger] = useState<{
    nonce: number;
    ref?: string;
  } | null>(null);
  const [highlightedBlockId, setHighlightedBlockId] = useState<string | null>(
    null
  );
  const [highlightedLabel, setHighlightedLabel] = useState<string | null>(null);
  const [sharePreviewOpen, setSharePreviewOpen] = useState(false);
  const [pendingExportFormat, setPendingExportFormat] = useState<
    "pdf" | "docx" | "wechat" | null
  >(null);
  const highlightTimerRef = useRef<number | null>(null);

  // Support share links: /workspace/[id]?preview=1&version=...
  useEffect(() => {
    if (!hydrated || !project || typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const vParam = sp.get("version");
    if (vParam && project.versions.some((v) => v.id === vParam)) {
      setActiveVersion(project.id, vParam);
    }
    if (sp.get("preview") === "1") {
      setSharePreviewOpen(true);
    }
  }, [hydrated, project, setActiveVersion]);

  const locateBlock = useCallback((blockId?: string, label?: string) => {
    if (!blockId) return;
    setViewMode("editor");
    window.requestAnimationFrame(() => {
      const el = document.querySelector(`[data-block-id="${blockId}"]`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
    setHighlightedBlockId(blockId);
    setHighlightedLabel(label ?? null);
    if (highlightTimerRef.current) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedBlockId(null);
      setHighlightedLabel(null);
    }, 2400);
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

  const handleFixAllForVersion = (targetVersionId: string) => {
    const target = project.versions.find((v) => v.id === targetVersionId);
    if (!target) return;
    const patch = computeAllFixesPatch(target);
    updateVersion(project.id, target.id, patch);
    toast.success(`已一键完成「${target.name}」合规隔离`);
  };

  const openMaterialsWithRef = (ref?: string) => {
    setExternalSourceTrigger({ nonce: Date.now(), ref });
  };

  const executeExport = async (
    format: "pdf" | "docx" | "wechat",
    versionToExport: ProjectVersion,
    compliancePassed: boolean
  ) => {
    const snapshotText = buildWechatText(project.name, versionToExport);
    try {
      if (format === "pdf") {
        toast.loading("正在生成防截断高清 PDF...", { id: "export-task" });
        await exportVersionToPdf(project.name, versionToExport);
        toast.success("PDF 已生成并开始下载（已归档至首页历史）", {
          id: "export-task",
        });
      } else if (format === "docx") {
        toast.loading("正在生成自适应中文 Word (.docx)...", {
          id: "export-task",
        });
        await exportVersionToDocx(project.name, versionToExport);
        toast.success("Word 文档已生成并开始下载（已归档至首页历史）", {
          id: "export-task",
        });
      } else {
        await copyVersionToWechat(project.name, versionToExport);
        toast.success("微信排版纯文本已复制至剪贴板（已归档至首页历史）");
      }

      addExportHistory({
        id: `exp-${Date.now().toString(36)}`,
        projectId: project.id,
        projectName: project.name,
        versionId: versionToExport.id,
        versionName: versionToExport.name,
        role: versionToExport.role,
        format,
        exportedAt: exportTimeLabel(),
        compliancePassed,
        snapshotText,
        versionSnapshot: JSON.parse(JSON.stringify(versionToExport)) as ProjectVersion,
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "导出失败，请重试",
        { id: "export-task" }
      );
    }
  };

  const blockingIssues = (format: "pdf" | "docx" | "wechat") =>
    activeVersion.issues.filter(
      (i) =>
        !i.resolved &&
        (i.severity === "high" ||
          (format === "pdf" && i.category === "layout_overflow"))
    );

  const handleRequestExport = (format: "pdf" | "docx" | "wechat") => {
    const blockers = blockingIssues(format);
    if (blockers.length > 0) {
      setPendingExportFormat(format);
      return;
    }
    void executeExport(format, activeVersion, true);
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
        recentlyUpdatedVersionIds={recentlyUpdatedVersionIds}
        onSelectVersion={(versionId) => {
          setActiveVersion(project.id, versionId);
          setRecentlyUpdatedVersionIds((prev) =>
            prev.filter((id) => id !== versionId)
          );
        }}
        onAddVersion={(version) => addVersion(project.id, version)}
        onOpenPreview={() => setSharePreviewOpen(true)}
        onRequestExport={handleRequestExport}
        onClickRiskPill={() => {
          setAssistantTab("audit");
          const first = activeVersion.issues.find((i) => !i.resolved);
          locateBlock(first?.targetBlockId, first?.title);
        }}
      />

      <main className="mx-auto grid w-full max-w-[1480px] flex-1 grid-cols-1 gap-5 px-4 py-5 sm:px-5 lg:grid-cols-10">
        {/* Left 70%: Editable Interactive Deliverable Canvas & Multi-View Isolation Matrix */}
        <section className="min-w-0 lg:col-span-7">
          <DeliverableCanvas
            project={project}
            version={activeVersion}
            viewMode={viewMode}
            onChangeViewMode={setViewMode}
            onSelectVersion={(versionId) =>
              setActiveVersion(project.id, versionId)
            }
            onPreviewVersion={(versionId) => {
              setPreviewVersionOverrideId(versionId);
              setSharePreviewOpen(true);
            }}
            onFixAllVersion={handleFixAllForVersion}
            highlightedBlockId={highlightedBlockId}
            highlightedLabel={highlightedLabel}
            onPatchVersion={handlePatchVersion}
            onApplyIssueFix={handleApplyIssueFix}
            onUpdateOpportunity={handleUpdateOpportunity}
            onClickSource={(ref) => openMaterialsWithRef(ref)}
            onOpenMaterials={() => openMaterialsWithRef()}
          />
        </section>

        {/* Right 30%: FlowView AI Assistant */}
        <aside className="min-w-0 lg:col-span-3">
          <FlowViewAssistant
            project={project}
            version={activeVersion}
            activeTab={assistantTab}
            onTabChange={setAssistantTab}
            onPatchVersion={handlePatchVersion}
            onApplyIssueFix={handleApplyIssueFix}
            onApplyAllFixes={handleApplyAllFixes}
            onLocateIssue={locateBlock}
            onToggleRule={(ruleId) =>
              toggleRule(project.id, activeVersion.id, ruleId)
            }
            onAddRule={(rule) => addRule(project.id, activeVersion.id, rule)}
            onRemoveRule={(ruleId) =>
              removeRule(project.id, activeVersion.id, ruleId)
            }
            onToggleGap={(gapId) => toggleGap(project.id, gapId)}
            onAddChatMessage={(msg) => addChatMessage(project.id, msg)}
            onApplyCrossViewAppend={(mat, ripple) => {
              applyCrossViewAppend(project.id, mat, ripple);
              const impactedIds = ripple.versionDispatches
                .filter((d) => d.impacted)
                .map((d) => d.versionId);
              setRecentlyUpdatedVersionIds(impactedIds);
            }}
            externalSourceTrigger={externalSourceTrigger}
          />
        </aside>
      </main>

      {/* Soft-block export confirmation dialog */}
      <ExportConfirmModal
        open={Boolean(pendingExportFormat)}
        onOpenChange={(open) => {
          if (!open) setPendingExportFormat(null);
        }}
        format={pendingExportFormat ?? "pdf"}
        issues={pendingExportFormat ? blockingIssues(pendingExportFormat) : []}
        onFixAndExport={() => {
          const fmt = pendingExportFormat;
          if (!fmt) return;
          const patch = computeAllFixesPatch(activeVersion);
          const fixedVersion: ProjectVersion = { ...activeVersion, ...patch };
          updateVersion(project.id, activeVersion.id, patch);
          setPendingExportFormat(null);
          void executeExport(fmt, fixedVersion, true);
        }}
        onForceExport={() => {
          const fmt = pendingExportFormat;
          if (!fmt) return;
          setPendingExportFormat(null);
          void executeExport(fmt, activeVersion, false);
        }}
      />

      {/* Clean White-Label Share Preview Modal */}
      <SharePreviewModal
        open={sharePreviewOpen}
        onOpenChange={(next) => {
          setSharePreviewOpen(next);
          if (!next) setPreviewVersionOverrideId(null);
        }}
        project={project}
        version={
          (previewVersionOverrideId
            ? project.versions.find((v) => v.id === previewVersionOverrideId)
            : null) ?? activeVersion
        }
        onRequestExport={(fmt) => {
          if (previewVersionOverrideId) {
            setActiveVersion(project.id, previewVersionOverrideId);
          }
          setPreviewVersionOverrideId(null);
          setSharePreviewOpen(false);
          handleRequestExport(fmt);
        }}
      />
    </div>
  );
}
