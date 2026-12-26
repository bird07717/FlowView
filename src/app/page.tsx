"use client";

import { useEffect, useState } from "react";
import { Menu } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { FlowViewLogo } from "@/components/brand/FlowViewLogo";
import { ExportHistorySidebar } from "@/components/home/ExportHistorySidebar";
import { WorkspaceBanner } from "@/components/home/WorkspaceBanner";
import { CrossProjectAlertBar } from "@/components/home/CrossProjectAlertBar";
import { ProjectGridRow } from "@/components/home/ProjectGridRow";
import { StickyNotesBar } from "@/components/home/StickyNotesBar";
import { QuickTourBanner } from "@/components/home/QuickTourBanner";
import { AllProjectsDrawer } from "@/components/home/AllProjectsDrawer";
import { CreateProjectModal } from "@/components/home/CreateProjectModal";
import { HistoryPreviewModal } from "@/components/home/HistoryPreviewModal";
import { ApiSettingsModal } from "@/components/home/ApiSettingsModal";
import { useFlowViewStore } from "@/store/useFlowViewStore";
import { useHydrated } from "@/lib/use-hydrated";
import { exportVersionToPdf } from "@/lib/export-pdf";
import { exportVersionToDocx } from "@/lib/export-docx";
import type { ExportHistoryItem } from "@/types/flowview";

function HomeSkeleton() {
  return (
    <div className="flowview-ambient-bg flex min-h-screen">
      <div className="hidden w-[280px] shrink-0 border-r border-[#E2E8F0] bg-[#F8FAFC] p-4 lg:block">
        <div className="h-9 w-36 animate-pulse rounded-lg bg-white" />
        <div className="mt-6 space-y-3">
          <div className="h-24 animate-pulse rounded-xl bg-white" />
          <div className="h-24 animate-pulse rounded-xl bg-white" />
          <div className="h-24 animate-pulse rounded-xl bg-white" />
        </div>
      </div>
      <main className="flex-1 p-6 sm:p-7">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="h-64 animate-pulse rounded-3xl bg-[#E0E7FF]/60" />
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <div className="h-52 animate-pulse rounded-2xl bg-white" />
            <div className="h-52 animate-pulse rounded-2xl bg-white" />
            <div className="h-52 animate-pulse rounded-2xl bg-white" />
          </div>
        </div>
      </main>
    </div>
  );
}

export default function HomePage() {
  const hydrated = useHydrated();
  const projects = useFlowViewStore((s) => s.projects);
  const exportHistory = useFlowViewStore((s) => s.exportHistory);
  const stickyNotes = useFlowViewStore((s) => s.stickyNotes);
  const tourDismissed = useFlowViewStore((s) => s.tourDismissed);
  const addProject = useFlowViewStore((s) => s.addProject);
  const deleteProject = useFlowViewStore((s) => s.deleteProject);
  const toggleProjectCompleted = useFlowViewStore(
    (s) => s.toggleProjectCompleted
  );
  const addStickyNote = useFlowViewStore((s) => s.addStickyNote);
  const updateStickyNote = useFlowViewStore((s) => s.updateStickyNote);
  const toggleStickyNoteDone = useFlowViewStore((s) => s.toggleStickyNoteDone);
  const deleteStickyNote = useFlowViewStore((s) => s.deleteStickyNote);
  const setTourDismissed = useFlowViewStore((s) => s.setTourDismissed);
  const resetDemoData = useFlowViewStore((s) => s.resetDemoData);

  const [hasServerKey, setHasServerKey] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createInitPrompt, setCreateInitPrompt] = useState("");
  const [createInitFiles, setCreateInitFiles] = useState<File[]>([]);
  const [createAutoSample, setCreateAutoSample] = useState(false);
  const [bannerResetNonce, setBannerResetNonce] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [apiModalOpen, setApiModalOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [previewHistoryItem, setPreviewHistoryItem] =
    useState<ExportHistoryItem | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/ai/status")
      .then((res) => res.json())
      .then((data: { hasServerKey?: boolean }) => {
        if (!cancelled) setHasServerKey(Boolean(data.hasServerKey));
      })
      .catch(() => {
        if (!cancelled) setHasServerKey(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!hydrated) {
    return <HomeSkeleton />;
  }

  const featuredProject =
    projects.find((p) => p.isFeaturedDemo) ?? projects[0];

  const handleDeleteProject = (projectId: string) => {
    const target = projects.find((p) => p.id === projectId);
    deleteProject(projectId);
    toast.success(`已删除项目「${target?.name ?? projectId}」`);
  };

  const handleToggleComplete = (projectId: string) => {
    const target = projects.find((p) => p.id === projectId);
    if (!target) return;
    const willComplete = target.status !== "completed";
    toggleProjectCompleted(projectId);
    toast.success(
      willComplete
        ? `已标记「${target.name}」为已完结归档`
        : `已恢复「${target.name}」为进行中跟进`
    );
  };

  const handleRedownloadHistory = async (item: ExportHistoryItem) => {
    try {
      if (item.format === "pdf") {
        const saved = await exportVersionToPdf(
          item.projectName,
          item.versionSnapshot,
          { customFileName: item.fileName }
        );
        toast.success(`已重新下载 PDF：${saved}`);
      } else if (item.format === "docx") {
        const saved = await exportVersionToDocx(
          item.projectName,
          item.versionSnapshot,
          { customFileName: item.fileName }
        );
        toast.success(`已重新下载 DOCX：${saved}`);
      }
    } catch {
      toast.error("重新生成文件失败，请打开快照预览重试");
    }
  };

  const openEmptyCreate = () => {
    setCreateInitPrompt("");
    setCreateInitFiles([]);
    setCreateAutoSample(false);
    setCreateOpen(true);
  };

  const openPromptCreate = ({
    prompt,
    files,
  }: {
    prompt: string;
    files: File[];
  }) => {
    setCreateInitPrompt(prompt);
    setCreateInitFiles(files);
    setCreateAutoSample(false);
    setCreateOpen(true);
  };

  return (
    <div className="flowview-ambient-bg flex min-h-screen">
      {/* Desktop Left Sidebar */}
      <div className="sticky top-0 hidden h-screen shrink-0 lg:block">
        <ExportHistorySidebar
          projects={projects}
          items={exportHistory}
          hasApiKeyConfigured={hasServerKey}
          onToggleProjectCompleted={handleToggleComplete}
          onPreviewItem={(item) => setPreviewHistoryItem(item)}
          onRedownloadItem={(item) => void handleRedownloadHistory(item)}
          onOpenApiSettings={() => setApiModalOpen(true)}
          onResetDemo={resetDemoData}
        />
      </div>

      {/* Mobile Sidebar Sheet */}
      <Sheet open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
        <SheetContent side="left" className="w-[288px] p-0">
          <SheetTitle className="sr-only">导出与复制历史</SheetTitle>
          <ExportHistorySidebar
            projects={projects}
            items={exportHistory}
            hasApiKeyConfigured={hasServerKey}
            onToggleProjectCompleted={handleToggleComplete}
            onNavigateProject={() => setMobileSidebarOpen(false)}
            onPreviewItem={(item) => {
              setMobileSidebarOpen(false);
              setPreviewHistoryItem(item);
            }}
            onRedownloadItem={(item) => {
              setMobileSidebarOpen(false);
              void handleRedownloadHistory(item);
            }}
            onOpenApiSettings={() => {
              setMobileSidebarOpen(false);
              setApiModalOpen(true);
            }}
            onResetDemo={() => {
              resetDemoData();
              setMobileSidebarOpen(false);
            }}
          />
        </SheetContent>
      </Sheet>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Bar */}
        <header className="flowview-glass-header sticky top-0 z-20 flex items-center justify-between px-4 py-3 lg:hidden">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="打开导出历史侧边栏"
            >
              <Menu className="h-4.5 w-4.5" />
            </Button>
            <span className="inline-flex items-center gap-2 text-[15px] font-bold tracking-tight text-[#0F172A]">
              <FlowViewLogo size="sm" />
              FlowView
            </span>
          </div>
          <Button
            size="xs"
            onClick={openEmptyCreate}
            className="bg-gradient-to-r from-[#2563EB] to-[#4F46E5] text-white hover:opacity-95"
          >
            + 新建
          </Button>
        </header>

        <main className="flex-1 px-4 py-5 sm:px-7 sm:py-6">
          <div className="mx-auto max-w-6xl space-y-6">
            <WorkspaceBanner
              featuredProjectId={featuredProject?.id}
              projects={projects}
              stickyNotes={stickyNotes}
              resetNonce={bannerResetNonce}
              onStartPrompt={openPromptCreate}
              onOpenAllProjects={() => setDrawerOpen(true)}
            />

            <CrossProjectAlertBar projects={projects} />

            <ProjectGridRow
              projects={projects}
              onCreateProject={openEmptyCreate}
              onOpenAllDrawer={() => setDrawerOpen(true)}
              onDeleteProject={handleDeleteProject}
              onToggleComplete={handleToggleComplete}
            />

            <StickyNotesBar
              notes={stickyNotes}
              projects={projects}
              onAdd={() => addStickyNote()}
              onUpdate={updateStickyNote}
              onToggleDone={toggleStickyNoteDone}
              onDelete={deleteStickyNote}
              onCreateProjectFromNote={(content) =>
                openPromptCreate({ prompt: content, files: [] })
              }
            />

            {!tourDismissed ? (
              <QuickTourBanner onDismiss={() => setTourDismissed(true)} />
            ) : null}
          </div>
        </main>
      </div>

      {/* Modals & Drawers */}
      <CreateProjectModal
        open={createOpen}
        onOpenChange={(next) => {
          setCreateOpen(next);
          if (!next) {
            setCreateInitPrompt("");
            setCreateInitFiles([]);
            setCreateAutoSample(false);
          }
        }}
        initialPrompt={createInitPrompt}
        initialFiles={createInitFiles}
        autoFillSample={createAutoSample}
        onCreated={(project) => {
          addProject(project);
          setBannerResetNonce((n) => n + 1);
        }}
      />

      <AllProjectsDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        projects={projects}
        onCreateProject={openEmptyCreate}
        onDeleteProject={handleDeleteProject}
        onToggleComplete={handleToggleComplete}
      />

      <HistoryPreviewModal
        item={previewHistoryItem}
        onClose={() => setPreviewHistoryItem(null)}
      />

      <ApiSettingsModal open={apiModalOpen} onOpenChange={setApiModalOpen} />
    </div>
  );
}
