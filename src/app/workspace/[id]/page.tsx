"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { WorkspaceHeader } from "@/components/workspace/WorkspaceHeader";
import { DeliverableCanvas } from "@/components/workspace/DeliverableCanvas";
import {
  ExportConfirmModal,
  type ExportActionResult,
} from "@/components/workspace/ExportConfirmModal";
import { IsolatedClientPreviewPage } from "@/components/workspace/IsolatedClientPreviewPage";
import { PostExportCompanionModal } from "@/components/workspace/PostExportCompanionModal";
import { SharePreviewModal } from "@/components/workspace/SharePreviewModal";
import { HistoryPreviewModal } from "@/components/home/HistoryPreviewModal";
import { ScenarioStoryGuide } from "@/components/home/ScenarioStoryGuide";
import { FlowViewAssistant } from "@/components/assistant/FlowViewAssistant";
import { useFlowViewStore } from "@/store/useFlowViewStore";
import { useHydrated } from "@/lib/use-hydrated";
import { computeAllFixesPatch, computeIssueFixPatch } from "@/lib/domain/apply-issue-fix";
import { mergeLocalAuditIssues } from "@/lib/ai/local-audit-fallback";
import { exportVersionToPdf } from "@/lib/export/export-pdf";
import { exportVersionToDocx } from "@/lib/export/export-docx";
import { buildWechatText, copyVersionToWechat } from "@/lib/export/export-wechat";
import type { SharedLocalVideo } from "@/components/workspace/InspectionVideoBlock";
import type {
  AppliedFixRecord,
  AuditIssue,
  ExportHistoryItem,
  HiddenOpportunity,
  ProjectGap,
  ProjectVersion,
  SourceMaterial,
  VideoAppendixFrame,
} from "@/types/flowview";

interface ProjectUndoSnapshot {
  id: string;
  label: string;
  versions: ProjectVersion[];
  activeVersionId: string;
  gaps: ProjectGap[];
  materials: SourceMaterial[];
}

function exportTimeLabel(): string {
  const d = new Date();
  return `今天 ${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes()
  ).padStart(2, "0")}`;
}

export default function WorkspacePage() {
  const hydrated = useHydrated();
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const projectId = params?.id;

  const project = useFlowViewStore((s) =>
    s.projects.find((p) => p.id === projectId)
  );
  const exportHistory = useFlowViewStore((s) => s.exportHistory);
  const setActiveVersion = useFlowViewStore((s) => s.setActiveVersion);
  const toggleProjectCompleted = useFlowViewStore(
    (s) => s.toggleProjectCompleted
  );
  const updateProjectMeta = useFlowViewStore((s) => s.updateProjectMeta);
  const addVersion = useFlowViewStore((s) => s.addVersion);
  const updateVersion = useFlowViewStore((s) => s.updateVersion);
  const deleteVersion = useFlowViewStore((s) => s.deleteVersion);
  const toggleRule = useFlowViewStore((s) => s.toggleRule);
  const addRule = useFlowViewStore((s) => s.addRule);
  const removeRule = useFlowViewStore((s) => s.removeRule);
  const toggleGap = useFlowViewStore((s) => s.toggleGap);
  const restoreProjectSnapshot = useFlowViewStore(
    (s) => s.restoreProjectSnapshot
  );
  const applyCrossViewAppend = useFlowViewStore((s) => s.applyCrossViewAppend);
  const addChatMessage = useFlowViewStore((s) => s.addChatMessage);
  const addExportHistory = useFlowViewStore((s) => s.addExportHistory);
  const updateOpportunityStatus = useFlowViewStore(
    (s) => s.updateOpportunityStatus
  );
  const convertOpportunityToProject = useFlowViewStore(
    (s) => s.convertOpportunityToProject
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
  const [externalAppendTrigger, setExternalAppendTrigger] = useState<{
    nonce: number;
    text: string;
    autoAnalyze?: boolean;
  } | null>(null);
  const [externalChatTrigger, setExternalChatTrigger] = useState<{
    nonce: number;
    prompt: string;
    versionId?: string;
  } | null>(null);
  const [highlightedBlockId, setHighlightedBlockId] = useState<string | null>(
    null
  );
  const [highlightedLabel, setHighlightedLabel] = useState<string | null>(null);
  const [aiFlashTrigger, setAiFlashTrigger] = useState<{
    nonce: number;
    blockIds: string[];
  } | null>(null);
  const [forcePrintCheckNonce, setForcePrintCheckNonce] = useState(0);
  const [focusedIssueId, setFocusedIssueId] = useState<string | null>(null);
  const [sharePreviewOpen, setSharePreviewOpen] = useState(false);
  const [previewHistoryItem, setPreviewHistoryItem] =
    useState<ExportHistoryItem | null>(null);
  const [pendingExportFormat, setPendingExportFormat] = useState<
    "pdf" | "docx" | "wechat" | null
  >(null);
  const [postExportState, setPostExportState] = useState<{
    open: boolean;
    format: "pdf" | "docx" | "wechat";
    version: ProjectVersion | null;
    compliancePassed: boolean;
  }>({
    open: false,
    format: "pdf",
    version: null,
    compliancePassed: true,
  });
  const [projectUndoStack, setProjectUndoStack] = useState<
    ProjectUndoSnapshot[]
  >([]);
  const [undoRecordsByVersion, setUndoRecordsByVersion] = useState<
    Record<
      string,
      Array<
        AppliedFixRecord & {
          restoreSnapshot: Pick<
            ProjectVersion,
            | "docHeaderBrand"
            | "docTitle"
            | "docSubtitle"
            | "introText"
            | "footerNote"
            | "quoteHeader"
            | "sections"
            | "printOrientation"
          >;
        }
      >
    >
  >({});
  const highlightTimerRef = useRef<number | null>(null);
  const focusedIssueTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setProjectUndoStack([]);
    setAppendixFramesByVersion({});
  }, [projectId]);

  const pushProjectUndo = useCallback(
    (label: string) => {
      if (!projectId) return;
      const latestProj = useFlowViewStore
        .getState()
        .projects.find((p) => p.id === projectId);
      if (!latestProj) return;
      const snap: ProjectUndoSnapshot = {
        id: `undo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        label,
        versions: JSON.parse(JSON.stringify(latestProj.versions)) as ProjectVersion[],
        activeVersionId: latestProj.activeVersionId,
        gaps: JSON.parse(JSON.stringify(latestProj.gaps)) as ProjectGap[],
        materials: JSON.parse(JSON.stringify(latestProj.materials)) as SourceMaterial[],
      };
      setProjectUndoStack((prev) => [snap, ...prev].slice(0, 10));
    },
    [projectId]
  );

  const handleUndoProjectAction = useCallback(() => {
    if (!projectId) return;
    setProjectUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const [latest, ...rest] = prev;
      restoreProjectSnapshot(projectId, latest);
      setRecentlyUpdatedVersionIds([]);
      toast.info(`已撤销「${latest.label}」，恢复至修改前状态`);
      return rest;
    });
  }, [projectId, restoreProjectSnapshot]);

  // Page-level in-memory local video map shared between canvas & SharePreviewModal (never saved to localStorage)
  const [localVideosByVersion, setLocalVideosByVersion] = useState<
    Record<string, SharedLocalVideo>
  >({});
  // Page-level in-memory video keyframe appendix map (kept out of localStorage to avoid 5MB quota overflow)
  const [appendixFramesByVersion, setAppendixFramesByVersion] = useState<
    Record<string, VideoAppendixFrame[]>
  >({});
  const managedVideoUrlsRef = useRef<Map<string, string>>(new Map());
  const [dirtyByVersion, setDirtyByVersion] = useState<Record<string, boolean>>(
    {}
  );
  const localAuditTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (localAuditTimerRef.current) {
        window.clearTimeout(localAuditTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const urls = managedVideoUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const handleMountLocalVideo = useCallback((versionId: string, file: File) => {
    const prevUrl = managedVideoUrlsRef.current.get(versionId);
    if (prevUrl) {
      URL.revokeObjectURL(prevUrl);
    }
    const nextUrl = URL.createObjectURL(file);
    managedVideoUrlsRef.current.set(versionId, nextUrl);
    setLocalVideosByVersion((prev) => ({
      ...prev,
      [versionId]: { url: nextUrl, name: file.name },
    }));
  }, []);

  const handleClearLocalVideo = useCallback((versionId: string) => {
    const prevUrl = managedVideoUrlsRef.current.get(versionId);
    if (prevUrl) {
      URL.revokeObjectURL(prevUrl);
      managedVideoUrlsRef.current.delete(versionId);
    }
    setLocalVideosByVersion((prev) => {
      if (!(versionId in prev)) return prev;
      const next = { ...prev };
      delete next[versionId];
      return next;
    });
  }, []);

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

  const runWithCrossGapSyncToast = useCallback(
    (targetProjectId: string, fn: () => void) => {
      const beforeOpenMap = new Map<string, number>();
      const beforeProjects = useFlowViewStore.getState().projects;
      for (const p of beforeProjects) {
        if (p.id === targetProjectId) continue;
        const count = p.gaps.filter(
          (g) => !g.resolved && g.linkedProjectId === targetProjectId
        ).length;
        if (count > 0) beforeOpenMap.set(p.id, count);
      }

      fn();

      if (beforeOpenMap.size === 0) return;
      const afterProjects = useFlowViewStore.getState().projects;
      const resolvedNames: string[] = [];
      for (const p of afterProjects) {
        const beforeCount = beforeOpenMap.get(p.id);
        if (!beforeCount) continue;
        const afterCount = p.gaps.filter(
          (g) => !g.resolved && g.linkedProjectId === targetProjectId
        ).length;
        if (afterCount < beforeCount) {
          resolvedNames.push(p.name);
        }
      }
      if (resolvedNames.length > 0) {
        const msg = `已同步核销「${resolvedNames.join("、")}」的关联待办`;
        window.setTimeout(() => {
          toast.info(msg, { id: "cross-gap-sync" });
        }, 220);
      }
    },
    []
  );

  const urlHandledRef = useRef(false);
  // Support share links & cross-project jumps: /workspace/[id]?preview=1&version=...&locate=...&printCheck=1
  useEffect(() => {
    if (!hydrated || !project || typeof window === "undefined" || urlHandledRef.current) return;
    const sp = new URLSearchParams(window.location.search);
    const vParam = sp.get("version");
    const locateParam = sp.get("locate");
    const printCheckParam = sp.get("printCheck");
    const previewParam = sp.get("preview");
    const appendNoteParam = sp.get("appendNote");
    const autoAnalyzeParam = sp.get("autoAnalyze") === "1";
    const openAppendParam = sp.get("openAppend");
    const openMaterialsParam = sp.get("openMaterials");
    const aiPromptParam = sp.get("aiPrompt");
    const openChatParam = sp.get("openChat");

    if (
      !vParam &&
      !locateParam &&
      !printCheckParam &&
      !previewParam &&
      !appendNoteParam &&
      !openAppendParam &&
      !openMaterialsParam &&
      !aiPromptParam &&
      !openChatParam
    ) {
      return;
    }
    urlHandledRef.current = true;

    const validVParam =
      vParam && project.versions.some((v) => v.id === vParam) ? vParam : null;
    if (validVParam) {
      setActiveVersion(project.id, validVParam);
    }
    if (previewParam === "1") {
      // 物理隔离模式直接接管页面渲染，不混入内部编辑态弹窗
      return;
    }
    if (printCheckParam === "1") {
      setForcePrintCheckNonce((n) => n + 1);
    }
    if (openMaterialsParam === "1") {
      setExternalSourceTrigger({ nonce: Date.now() });
    }
    if (appendNoteParam && appendNoteParam.trim()) {
      setAssistantTab("materials");
      setExternalAppendTrigger({
        nonce: Date.now(),
        text: appendNoteParam.trim(),
        autoAnalyze: autoAnalyzeParam,
      });
      toast.info(
        autoAnalyzeParam
          ? "已带入新进展，正在自动生成各版本更新预览..."
          : "已带入新进展内容，点击「生成各版本更新预览」即可同步分流"
      );
    } else if (openAppendParam === "1") {
      setAssistantTab("materials");
      setExternalAppendTrigger({
        nonce: Date.now(),
        text: "",
      });
    } else if (aiPromptParam && aiPromptParam.trim()) {
      const targetVerName = validVParam
        ? project.versions.find((v) => v.id === validVParam)?.name
        : undefined;
      setAssistantTab("chat");
      setExternalChatTrigger({
        nonce: Date.now(),
        prompt: aiPromptParam.trim(),
        versionId: validVParam ?? undefined,
      });
      toast.info(
        targetVerName
          ? `已切换至「${targetVerName}」并带入改稿指令`
          : "已从首页带入改稿指令，AI 助手正在执行处理"
      );
    } else if (openChatParam === "1") {
      setAssistantTab("chat");
    }
    if (locateParam) {
      window.setTimeout(() => {
        locateBlock(locateParam, "跨项目关联待修");
      }, 120);
      toast.info(
        printCheckParam === "1"
          ? "已从关联项目跳转，并自动展开 A4 打印边界检查"
          : "已定位至跨项目关联模块"
      );
    } else if (printCheckParam === "1") {
      toast.info("已自动展开 A4 打印边界检查");
    }

    if (
      locateParam ||
      printCheckParam ||
      appendNoteParam ||
      openAppendParam ||
      openMaterialsParam ||
      aiPromptParam ||
      openChatParam
    ) {
      const cleanUrl =
        window.location.pathname + (previewParam === "1" ? "?preview=1" : "");
      window.history.replaceState({}, "", cleanUrl);
    }
  }, [hydrated, project, setActiveVersion, locateBlock]);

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

  const spNow =
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search)
      : null;
  const isIsolatedClientLink = spNow?.get("preview") === "1";
  const requestedPreviewVersionId = spNow?.get("version");

  const activeVersion =
    project.versions.find((v) => v.id === project.activeVersionId) ??
    project.versions[0];

  if (!activeVersion) return null;

  if (isIsolatedClientLink) {
    const isolatedVersion =
      (requestedPreviewVersionId
        ? project.versions.find((v) => v.id === requestedPreviewVersionId)
        : null) ?? activeVersion;
    return (
      <IsolatedClientPreviewPage
        project={project}
        version={isolatedVersion}
        localVideo={localVideosByVersion[isolatedVersion.id] ?? null}
      />
    );
  }

  const detectChangedBlockIds = (
    prevVer: ProjectVersion,
    patch: Partial<ProjectVersion>
  ): string[] => {
    const ids: string[] = [];
    if (patch.docHeaderBrand && patch.docHeaderBrand !== prevVer.docHeaderBrand) {
      ids.push("docHeaderBrand");
    }
    if (patch.docTitle && patch.docTitle !== prevVer.docTitle) {
      ids.push("docTitle");
    }
    if (patch.introText && patch.introText !== prevVer.introText) {
      ids.push("introText");
    }
    if (patch.footerNote && patch.footerNote !== prevVer.footerNote) {
      ids.push("footerNote");
    }
    if (patch.quoteHeader && patch.quoteHeader !== prevVer.quoteHeader) {
      ids.push("quoteHeader");
    }
    if (patch.quoteItems) {
      ids.push("quoteHeader");
    }
    if (patch.genericTable) {
      ids.push("genericTable");
    }
    if (patch.internalDealBoard) {
      ids.push("internalDealBoard");
    }
    if (Array.isArray(patch.sections)) {
      const oldMap = new Map(prevVer.sections.map((s) => [s.id, s]));
      for (const sec of patch.sections) {
        const prev = oldMap.get(sec.id);
        if (!prev || prev.body !== sec.body || prev.heading !== sec.heading) {
          ids.push(sec.id);
        }
      }
    }
    return ids;
  };

  const handlePatchVersion = (
    patch: Partial<ProjectVersion>,
    opts?: { skipDirty?: boolean; aiFlash?: boolean; undoLabel?: string }
  ) => {
    const pid = project.id;
    const vid = activeVersion.id;
    if (opts?.undoLabel) {
      pushProjectUndo(opts.undoLabel);
    }
    if (opts?.aiFlash) {
      const changedIds = detectChangedBlockIds(activeVersion, patch);
      if (changedIds.length > 0) {
        setAiFlashTrigger({ nonce: Date.now(), blockIds: changedIds });
      }
    }
    runWithCrossGapSyncToast(pid, () => updateVersion(pid, vid, patch));

    const isIssuesOnly =
      Object.keys(patch).length === 1 && "issues" in patch;
    if (opts?.skipDirty || isIssuesOnly) return;

    setDirtyByVersion((prev) =>
      prev[vid] ? prev : { ...prev, [vid]: true }
    );

    if (localAuditTimerRef.current) {
      window.clearTimeout(localAuditTimerRef.current);
    }
    localAuditTimerRef.current = window.setTimeout(() => {
      const latestProj = useFlowViewStore
        .getState()
        .projects.find((p) => p.id === pid);
      const latestVer = latestProj?.versions.find((v) => v.id === vid);
      if (!latestProj || !latestVer) return;
      const merged = mergeLocalAuditIssues(latestVer, latestProj.materials);
      if (merged) {
        updateVersion(pid, vid, { issues: merged });
      }
    }, 450);
  };

  const captureRestoreSnapshot = (ver: ProjectVersion) => ({
    docHeaderBrand: ver.docHeaderBrand,
    docTitle: ver.docTitle,
    docSubtitle: ver.docSubtitle,
    introText: ver.introText,
    footerNote: ver.footerNote,
    quoteHeader: ver.quoteHeader,
    sections: ver.sections.map((s) => ({ ...s })),
    printOrientation: ver.printOrientation,
  });

  const handleApplyIssueFix = (issue: AuditIssue) => {
    const restoreSnapshot = captureRestoreSnapshot(activeVersion);
    const patch = computeIssueFixPatch(activeVersion, issue);
    runWithCrossGapSyncToast(project.id, () =>
      updateVersion(project.id, activeVersion.id, {
        ...patch,
        issues: activeVersion.issues.map((i) =>
          i.id === issue.id ? { ...i, resolved: true } : i
        ),
      })
    );

    const fixedBlocks = detectChangedBlockIds(activeVersion, patch);
    if (fixedBlocks.length > 0) {
      setAiFlashTrigger({ nonce: Date.now(), blockIds: fixedBlocks });
    }

    if (
      issue.category !== "layout_overflow" &&
      issue.suggestedFix !== "SWITCH_LANDSCAPE" &&
      issue.matchedText
    ) {
      setUndoRecordsByVersion((prev) => {
        const list = prev[activeVersion.id] ?? [];
        const filtered = list.filter((item) => item.issueId !== issue.id);
        return {
          ...prev,
          [activeVersion.id]: [
            ...filtered,
            {
              issueId: issue.id,
              issueTitle: issue.title,
              targetBlockId: issue.targetBlockId,
              beforeText: issue.matchedText,
              afterText: issue.suggestedFix,
              restoreSnapshot,
            },
          ],
        };
      });
    }

    toast.success(
      issue.category === "layout_overflow"
        ? "已切换为 A4 横向纸张，宽表全部列完整容纳"
        : `已采纳修改「${issue.title}」（可在右侧一键撤回）`
    );
  };

  const handleUndoIssueFix = (issueId: string) => {
    const list = undoRecordsByVersion[activeVersion.id] ?? [];
    const rec = list.find((item) => item.issueId === issueId);
    if (!rec) return;

    const targetIssue = activeVersion.issues.find((i) => i.id === issueId);
    const restorePatch: Partial<ProjectVersion> = {};

    if (rec.targetBlockId === "docHeaderBrand") {
      restorePatch.docHeaderBrand = rec.restoreSnapshot.docHeaderBrand;
    } else if (rec.targetBlockId === "docTitle") {
      restorePatch.docTitle = rec.restoreSnapshot.docTitle;
      restorePatch.docSubtitle = rec.restoreSnapshot.docSubtitle;
    } else if (rec.targetBlockId === "introText") {
      restorePatch.introText = rec.restoreSnapshot.introText;
    } else if (rec.targetBlockId === "footerNote") {
      restorePatch.footerNote = rec.restoreSnapshot.footerNote;
    } else if (rec.targetBlockId === "quoteHeader") {
      restorePatch.quoteHeader = rec.restoreSnapshot.quoteHeader;
    } else if (
      rec.targetBlockId &&
      activeVersion.sections.some((s) => s.id === rec.targetBlockId)
    ) {
      const oldSec = rec.restoreSnapshot.sections.find(
        (s) => s.id === rec.targetBlockId
      );
      if (oldSec) {
        restorePatch.sections = activeVersion.sections.map((s) =>
          s.id === rec.targetBlockId ? { ...oldSec } : s
        );
      }
    } else {
      Object.assign(restorePatch, rec.restoreSnapshot);
    }

    updateVersion(project.id, activeVersion.id, {
      ...restorePatch,
      issues: activeVersion.issues.map((i) =>
        i.id === issueId ? { ...i, resolved: false } : i
      ),
    });

    setUndoRecordsByVersion((prev) => ({
      ...prev,
      [activeVersion.id]: (prev[activeVersion.id] ?? []).filter(
        (item) => item.issueId !== issueId
      ),
    }));

    toast.info(`已撤回「${targetIssue?.title ?? rec.issueTitle}」改写，恢复原句`);
  };

  const handleApplyAllFixes = () => {
    pushProjectUndo("一键修复风险");
    const restoreSnapshot = captureRestoreSnapshot(activeVersion);
    const unresolvedTextIssues = activeVersion.issues.filter(
      (i) =>
        !i.resolved &&
        i.category !== "layout_overflow" &&
        i.suggestedFix !== "SWITCH_LANDSCAPE" &&
        Boolean(i.matchedText)
    );
    const patch = computeAllFixesPatch(activeVersion);
    const fixedBlocks = detectChangedBlockIds(activeVersion, patch);
    runWithCrossGapSyncToast(project.id, () =>
      updateVersion(project.id, activeVersion.id, patch)
    );
    if (fixedBlocks.length > 0) {
      setAiFlashTrigger({ nonce: Date.now(), blockIds: fixedBlocks });
    }

    if (unresolvedTextIssues.length > 0) {
      setUndoRecordsByVersion((prev) => ({
        ...prev,
        [activeVersion.id]: unresolvedTextIssues.map((iss) => ({
          issueId: iss.id,
          issueTitle: iss.title,
          targetBlockId: iss.targetBlockId,
          beforeText: iss.matchedText,
          afterText: iss.suggestedFix,
          restoreSnapshot,
        })),
      }));
    }

    toast.success("已一键脱敏并修复全部待处理风险（各段落均支持单独撤回）");
  };

  const handleFixAllForVersion = (targetVersionId: string) => {
    const target = project.versions.find((v) => v.id === targetVersionId);
    if (!target) return;
    pushProjectUndo("一键修复风险");
    const patch = computeAllFixesPatch(target);
    runWithCrossGapSyncToast(project.id, () =>
      updateVersion(project.id, target.id, patch)
    );
    toast.success(`已一键完成「${target.name}」合规隔离`);
  };

  const openMaterialsWithRef = (ref?: string) => {
    setExternalSourceTrigger({ nonce: Date.now(), ref });
  };

  const executeExport = async (
    format: "pdf" | "docx" | "wechat",
    versionToExport: ProjectVersion,
    compliancePassed: boolean,
    customFileName?: string,
    opts?: { notifyToastAction?: boolean }
  ): Promise<ExportActionResult | null> => {
    const snapshotText = buildWechatText(project.name, versionToExport);
    let exportedFileName: string | undefined;
    try {
      if (format === "pdf") {
        toast.loading("正在生成高清 PDF...", { id: "export-task" });
        exportedFileName = await exportVersionToPdf(
          project.name,
          versionToExport,
          {
            customFileName,
            updatedAt: project.updatedAt,
          }
        );
        toast.success(`PDF 已下载：${exportedFileName}`, { id: "export-task" });
      } else if (format === "docx") {
        toast.loading("正在生成自适应中文 Word (.docx)...", {
          id: "export-task",
        });
        exportedFileName = await exportVersionToDocx(
          project.name,
          versionToExport,
          {
            customFileName,
            updatedAt: project.updatedAt,
          }
        );
        toast.success(`Word 已下载：${exportedFileName}`, {
          id: "export-task",
        });
      } else {
        await copyVersionToWechat(project.name, versionToExport);
        if (opts?.notifyToastAction) {
          toast.success("微信排版纯文本已复制至剪贴板", {
            action: {
              label: "附带开场话术",
              onClick: () =>
                setPostExportState({
                  open: true,
                  format: "wechat",
                  version: versionToExport,
                  compliancePassed,
                }),
            },
          });
        } else {
          toast.success("微信排版纯文本已复制至剪贴板");
        }
      }

      addExportHistory({
        id: `exp-${Date.now().toString(36)}`,
        projectId: project.id,
        projectName: project.name,
        versionId: versionToExport.id,
        versionName: versionToExport.name,
        fileName: exportedFileName,
        role: versionToExport.role,
        format,
        exportedAt: exportTimeLabel(),
        compliancePassed,
        snapshotText,
        versionSnapshot: JSON.parse(JSON.stringify(versionToExport)) as ProjectVersion,
      });

      return {
        ok: true,
        fileName: exportedFileName,
        version: versionToExport,
        compliancePassed,
      };
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "导出失败，请重试",
        { id: "export-task" }
      );
      return null;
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
    if (format === "pdf" || format === "docx") {
      // 文件导出始终弹出外发文件名核对框（自动剥离敏感版本词，支持编辑文件名，若有风险同窗呈现）
      setPendingExportFormat(format);
      return;
    }
    const blockers = blockingIssues(format);
    if (blockers.length > 0) {
      setPendingExportFormat(format);
      return;
    }
    void executeExport(format, activeVersion, true, undefined, {
      notifyToastAction: true,
    });
  };

  const handleUpdateOpportunity = (
    oppId: string,
    status: HiddenOpportunity["status"]
  ) => {
    updateOpportunityStatus(project.id, activeVersion.id, oppId, status);
  };

  const handleConvertOpportunity = (oppId: string): string | null => {
    const newId = convertOpportunityToProject(
      project.id,
      activeVersion.id,
      oppId
    );
    if (newId) {
      toast.success(`已拆立独立商机「${newId.toUpperCase()}」并加入首页`, {
        action: {
          label: "立即进入",
          onClick: () => router.push(`/workspace/${newId}`),
        },
      });
    }
    return newId;
  };

  const handleSelectIssueFromCanvas = (issue: AuditIssue) => {
    setAssistantTab("audit");
    setFocusedIssueId(issue.id);
    if (focusedIssueTimerRef.current) {
      window.clearTimeout(focusedIssueTimerRef.current);
    }
    focusedIssueTimerRef.current = window.setTimeout(() => {
      setFocusedIssueId(null);
    }, 2400);
  };

  const projectExportHistory = exportHistory.filter(
    (item) => item.projectId === project.id
  );
  const previewVersion =
    (previewVersionOverrideId
      ? project.versions.find((v) => v.id === previewVersionOverrideId)
      : null) ?? activeVersion;

  return (
    <div className="flowview-ambient-bg flex min-h-screen flex-col">
      <WorkspaceHeader
        project={project}
        activeVersion={activeVersion}
        projectExportHistory={projectExportHistory}
        recentlyUpdatedVersionIds={recentlyUpdatedVersionIds}
        onSelectVersion={(versionId) => {
          setActiveVersion(project.id, versionId);
          setRecentlyUpdatedVersionIds((prev) =>
            prev.filter((id) => id !== versionId)
          );
        }}
        onAddVersion={(version) => addVersion(project.id, version)}
        onUpdateProjectMeta={(patch) => updateProjectMeta(project.id, patch)}
        onUpdateVersionMeta={(versionId, patch) =>
          updateVersion(project.id, versionId, patch)
        }
        onDeleteVersion={(versionId) => deleteVersion(project.id, versionId)}
        onOpenPreview={() => setSharePreviewOpen(true)}
        onPreviewExportItem={(item) => setPreviewHistoryItem(item)}
        onToggleComplete={() => {
          const willComplete = project.status !== "completed";
          toggleProjectCompleted(project.id);
          toast.success(
            willComplete
              ? `已将「${project.name}」标记为已完结归档`
              : `已恢复「${project.name}」为进行中`
          );
        }}
        onRequestExport={handleRequestExport}
      />

      <main className="mx-auto grid w-full max-w-[1480px] flex-1 grid-cols-1 gap-5 px-4 py-5 sm:px-5 lg:grid-cols-10">
        {/* Left 70%: Clean Editable Deliverable Canvas & Multi-Version Comparison */}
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
            aiFlashTrigger={aiFlashTrigger}
            forcePrintCheckNonce={forcePrintCheckNonce}
            localVideo={localVideosByVersion[activeVersion.id] ?? null}
            onMountLocalVideo={(file) =>
              handleMountLocalVideo(activeVersion.id, file)
            }
            onClearLocalVideo={() => handleClearLocalVideo(activeVersion.id)}
            appendixFrames={appendixFramesByVersion[activeVersion.id] ?? []}
            onChangeAppendixFrames={(frames) =>
              setAppendixFramesByVersion((prev) => ({
                ...prev,
                [activeVersion.id]: frames,
              }))
            }
            latestUndoLabel={projectUndoStack[0]?.label ?? null}
            onUndoProjectAction={handleUndoProjectAction}
            toolbarExtra={
              project.id === "ct-26110" ? (
                <ScenarioStoryGuide
                  placement="workspace"
                  variant="toolbar-pill"
                  inFeaturedWorkspace
                  onStepOpenMaterials={() => {
                    setViewMode("matrix");
                    openMaterialsWithRef();
                  }}
                  onStepFocusClientAudit={() => {
                    setActiveVersion(project.id, "ver-b-client");
                    setViewMode("editor");
                    setAssistantTab("audit");
                  }}
                  onStepSimulateEveningWechat={(msgText) => {
                    setAssistantTab("materials");
                    setExternalAppendTrigger({
                      nonce: Date.now(),
                      text: msgText,
                    });
                  }}
                  onStepInspectPrintAndShare={() => {
                    setActiveVersion(project.id, "ver-b-client");
                    setViewMode("editor");
                    setForcePrintCheckNonce((n) => n + 1);
                    window.setTimeout(() => {
                      locateBlock("inspectionRows", "宽表纸张核对");
                    }, 80);
                  }}
                />
              ) : null
            }
            isDirty={Boolean(dirtyByVersion[activeVersion.id])}
            onGoToAudit={() => setAssistantTab("audit")}
            onPatchVersion={handlePatchVersion}
            onSelectIssue={handleSelectIssueFromCanvas}
            onUpdateOpportunity={handleUpdateOpportunity}
            onConvertOpportunity={handleConvertOpportunity}
            onOpenMaterials={() => openMaterialsWithRef()}
          />
        </section>

        {/* Right 30%: FlowView AI Assistant (3 Focused Tabs) */}
        <aside className="min-w-0 lg:col-span-3">
          <FlowViewAssistant
            project={project}
            version={activeVersion}
            activeTab={assistantTab}
            focusedIssueId={focusedIssueId}
            recentFixes={undoRecordsByVersion[activeVersion.id] ?? []}
            latestUndoLabel={projectUndoStack[0]?.label ?? null}
            onUndoProjectAction={handleUndoProjectAction}
            isDirty={Boolean(dirtyByVersion[activeVersion.id])}
            onTabChange={setAssistantTab}
            onPatchVersion={handlePatchVersion}
            onAuditCompleted={(versionId) => {
              setDirtyByVersion((prev) => ({ ...prev, [versionId]: false }));
            }}
            onOpenPreview={() => setSharePreviewOpen(true)}
            onQuickExport={handleRequestExport}
            onApplyIssueFix={handleApplyIssueFix}
            onApplyAllFixes={handleApplyAllFixes}
            onUndoIssueFix={handleUndoIssueFix}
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
              pushProjectUndo("新进展联动同步");
              runWithCrossGapSyncToast(project.id, () =>
                applyCrossViewAppend(project.id, mat, ripple)
              );
              const impacted = ripple.versionDispatches.filter((d) => d.impacted);
              const createdIds = (ripple.createdVersions ?? []).map((v) => v.id);
              const allUpdatedIds = Array.from(
                new Set([...impacted.map((d) => d.versionId), ...createdIds])
              );
              setRecentlyUpdatedVersionIds(allUpdatedIds);
              setDirtyByVersion((prev) => {
                const next = { ...prev };
                allUpdatedIds.forEach((id) => {
                  next[id] = true;
                });
                return next;
              });

              const currentDispatch = impacted.find(
                (d) => d.versionId === activeVersion.id
              );
              if (currentDispatch) {
                const flashedIds = currentDispatch.patch
                  ? detectChangedBlockIds(activeVersion, currentDispatch.patch)
                  : [];
                if (flashedIds.length > 0) {
                  window.setTimeout(() => {
                    setAiFlashTrigger({
                      nonce: Date.now(),
                      blockIds: flashedIds,
                    });
                  }, 120);
                }
                const targetBlock =
                  flashedIds[0] ??
                  (currentDispatch.patch?.genericTable
                    ? "genericTable"
                    : currentDispatch.patch?.sections?.[0]?.id
                      ? currentDispatch.patch.sections[0].id
                      : currentDispatch.patch?.quoteItems
                        ? "quoteHeader"
                        : currentDispatch.patch?.internalDealBoard
                          ? "internalDealBoard"
                          : currentDispatch.patch?.introText
                            ? "introText"
                            : currentDispatch.patch?.footerNote
                              ? "footerNote"
                              : undefined);
                if (targetBlock) {
                  window.setTimeout(() => {
                    locateBlock(targetBlock, "已联动更新");
                  }, 140);
                }
              }
            }}
            onSelectVersion={(versionId) => {
              setActiveVersion(project.id, versionId);
              setViewMode("editor");
            }}
            externalSourceTrigger={externalSourceTrigger}
            externalAppendTrigger={externalAppendTrigger}
            externalChatTrigger={externalChatTrigger}
          />
        </aside>
      </main>

      {/* Unified export filename edit & risk-check dialog */}
      <ExportConfirmModal
        open={Boolean(pendingExportFormat)}
        onOpenChange={(open) => {
          if (!open) setPendingExportFormat(null);
        }}
        project={project}
        projectName={project.name}
        updatedAt={project.updatedAt}
        version={activeVersion}
        format={pendingExportFormat ?? "pdf"}
        issues={pendingExportFormat ? blockingIssues(pendingExportFormat) : []}
        onToggleSampleStamp={(next) =>
          handlePatchVersion({ showSampleStamp: next }, { skipDirty: true })
        }
        onConfirmCleanExport={async (customFileName) => {
          const fmt = pendingExportFormat;
          if (!fmt) return null;
          return executeExport(fmt, activeVersion, true, customFileName);
        }}
        onGoToAudit={() => {
          setPendingExportFormat(null);
          setAssistantTab("audit");
        }}
        onFixAndExport={async (customFileName) => {
          const fmt = pendingExportFormat;
          if (!fmt) return null;
          pushProjectUndo("一键修复风险");
          const patch = computeAllFixesPatch(activeVersion);
          const fixedVersion: ProjectVersion = { ...activeVersion, ...patch };
          runWithCrossGapSyncToast(project.id, () =>
            updateVersion(project.id, activeVersion.id, patch)
          );
          return executeExport(fmt, fixedVersion, true, customFileName);
        }}
        onForceExport={async (customFileName) => {
          const fmt = pendingExportFormat;
          if (!fmt) return null;
          return executeExport(fmt, activeVersion, false, customFileName);
        }}
      />

      {/* Post-export companion WeChat message modal */}
      <PostExportCompanionModal
        open={postExportState.open}
        onOpenChange={(open) =>
          setPostExportState((prev) => ({ ...prev, open }))
        }
        project={project}
        version={postExportState.version}
        format={postExportState.format}
        compliancePassed={postExportState.compliancePassed}
      />

      {/* Clean White-Label Share Preview Modal */}
      <SharePreviewModal
        open={sharePreviewOpen}
        onOpenChange={(next) => {
          setSharePreviewOpen(next);
          if (!next) setPreviewVersionOverrideId(null);
        }}
        project={project}
        version={previewVersion}
        localVideo={localVideosByVersion[previewVersion.id] ?? null}
        appendixFrames={appendixFramesByVersion[previewVersion.id] ?? []}
        onGoToAudit={() => {
          setSharePreviewOpen(false);
          setPreviewVersionOverrideId(null);
          setAssistantTab("audit");
        }}
        onRequestExport={(fmt) => {
          if (previewVersionOverrideId) {
            setActiveVersion(project.id, previewVersionOverrideId);
          }
          setPreviewVersionOverrideId(null);
          setSharePreviewOpen(false);
          handleRequestExport(fmt);
        }}
      />
      <HistoryPreviewModal
        item={previewHistoryItem}
        onClose={() => setPreviewHistoryItem(null)}
      />
    </div>
  );
}
