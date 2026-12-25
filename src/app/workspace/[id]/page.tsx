"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { WorkspaceHeader } from "@/components/workspace/WorkspaceHeader";
import { DeliverableCanvas } from "@/components/workspace/DeliverableCanvas";
import { FlowViewAssistant } from "@/components/assistant/FlowViewAssistant";
import { useFlowViewStore } from "@/store/useFlowViewStore";
import { useHydrated } from "@/lib/use-hydrated";
import { computeAllFixesPatch, computeIssueFixPatch } from "@/lib/apply-issue-fix";
import type { AuditIssue, HiddenOpportunity, ProjectVersion } from "@/types/flowview";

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
  const resolveGapsById = useFlowViewStore((s) => s.resolveGapsById);
  const appendMaterial = useFlowViewStore((s) => s.appendMaterial);
  const addChatMessage = useFlowViewStore((s) => s.addChatMessage);
  const updateOpportunityStatus = useFlowViewStore(
    (s) => s.updateOpportunityStatus
  );

  const [assistantTab, setAssistantTab] = useState("audit");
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
        onClickRiskPill={() => {
          setAssistantTab("audit");
          const first = activeVersion.issues.find((i) => !i.resolved);
          locateBlock(first?.targetBlockId);
        }}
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
            onAppendMaterial={(mat) => appendMaterial(project.id, mat)}
            onResolveGapsById={(ids) => resolveGapsById(project.id, ids)}
          />
        </aside>
      </main>
    </div>
  );
}
