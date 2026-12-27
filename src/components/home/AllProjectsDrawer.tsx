"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  FolderSearch,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { getRoleMeta } from "@/lib/domain/role-meta";
import type { Project } from "@/types/flowview";

interface AllProjectsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projects: Project[];
  onCreateProject: () => void;
  onDeleteProject: (projectId: string) => void;
  onToggleComplete: (projectId: string) => void;
}

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const trimmed = query.trim();
  if (!trimmed) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(trimmed.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded bg-[#FEF08A] px-0.5 text-[#0F172A]">
        {text.slice(idx, idx + trimmed.length)}
      </mark>
      {text.slice(idx + trimmed.length)}
    </>
  );
}

export function AllProjectsDrawer({
  open,
  onOpenChange,
  projects,
  onCreateProject,
  onDeleteProject,
  onToggleComplete,
}: AllProjectsDrawerProps) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.sceneTag.toLowerCase().includes(q)
    );
  }, [projects, search]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex h-full w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-[460px]"
      >
        <SheetHeader className="shrink-0 border-b border-[#E2E8F0] px-5 pt-5 pb-4">
          <SheetTitle className="flex items-center gap-2 text-[16px] font-semibold text-[#0F172A]">
            <FolderSearch className="h-4.5 w-4.5 text-[#2563EB]" />
            全部跟进项目
            <span className="font-mono-tabular rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-medium text-[#64748B]">
              {projects.length}
            </span>
          </SheetTitle>
          <SheetDescription className="text-[12px] text-[#64748B]">
            按项目名称、编号或场景标签实时搜索与管理全部历史项目。
          </SheetDescription>

          <div className="relative mt-3">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索项目名称、编号（如 CT-26110）或场景..."
              className="h-9 rounded-lg border-[#E2E8F0] bg-[#F8FAFC] pr-8 pl-9 text-[13px] focus-visible:bg-white"
            />
            {search ? (
              <button
                type="button"
                aria-label="清空搜索"
                onClick={() => setSearch("")}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-[#94A3B8] hover:bg-[#E2E8F0] hover:text-[#334155]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          <div className="space-y-2.5 pb-4">
            {filtered.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-4 py-12 text-center">
                <p className="text-[13px] font-medium text-[#475569]">
                  未找到匹配「{search}」的项目
                </p>
                <p className="mt-1 text-[12px] text-[#94A3B8]">
                  可尝试其他关键词，或新建一个项目
                </p>
              </div>
            ) : (
              filtered.map((project) => {
                const highRisks = project.versions.reduce(
                  (sum, v) =>
                    sum +
                    v.issues.filter((i) => !i.resolved && i.severity === "high")
                      .length,
                  0
                );

                return (
                  <div
                    key={project.id}
                    className="group rounded-xl border border-[#E2E8F0] bg-white p-3.5 transition-all hover:border-[#CBD5E1] hover:shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {project.status === "completed" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-semibold text-[#047857]">
                              <CheckCircle2 className="h-2.5 w-2.5" />
                              已完结
                            </span>
                          ) : project.isFeaturedDemo ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-semibold text-[#B45309]">
                              <Star className="h-2.5 w-2.5 fill-[#D97706] text-[#D97706]" />
                              标杆
                            </span>
                          ) : (
                            <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-medium text-[#475569]">
                              <HighlightMatch
                                text={project.sceneTag}
                                query={search}
                              />
                            </span>
                          )}
                          <span className="font-mono-tabular text-[11px] text-[#94A3B8]">
                            <HighlightMatch text={project.code} query={search} />
                          </span>
                          {highRisks > 0 ? (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FEF2F2] px-1.5 py-0.5 text-[10px] font-medium text-[#DC2626]">
                              <ShieldAlert className="h-2.5 w-2.5" />
                              {highRisks}高危
                            </span>
                          ) : null}
                        </div>

                        <h4 className="mt-1.5 text-[14px] font-semibold text-[#0F172A]">
                          <HighlightMatch text={project.name} query={search} />
                        </h4>

                        <div className="mt-2 flex flex-wrap items-center gap-1">
                          {project.versions.map((ver) => {
                            const meta = getRoleMeta(ver.role);
                            return (
                              <span
                                key={ver.id}
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium",
                                  meta.bgColor,
                                  meta.textColor
                                )}
                              >
                                <span
                                  className={cn(
                                    "h-1.5 w-1.5 rounded-full",
                                    meta.dotColor
                                  )}
                                />
                                {ver.name}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => onToggleComplete(project.id)}
                          title={
                            project.status === "completed"
                              ? "恢复跟进"
                              : "标记已完成"
                          }
                          aria-label={
                            project.status === "completed"
                              ? `恢复 ${project.name}`
                              : `标记完成 ${project.name}`
                          }
                          className={
                            project.status === "completed"
                              ? "text-[#059669] hover:bg-[#ECFDF5]"
                              : "text-[#94A3B8] hover:bg-[#ECFDF5] hover:text-[#059669]"
                          }
                        >
                          {project.status === "completed" ? (
                            <RotateCcw className="h-3.5 w-3.5" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                        </Button>
                        <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            className="shrink-0 text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                            aria-label={`删除 ${project.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>确认删除项目？</AlertDialogTitle>
                            <AlertDialogDescription>
                              即将移除「{project.name}」（{project.code}）。左侧历史导出快照不受影响。
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>取消</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => onDeleteProject(project.id)}
                              className="bg-[#DC2626] text-white hover:bg-[#B91C1C]"
                            >
                              确认删除
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-[#F1F5F9] pt-2.5 text-[11px] text-[#64748B]">
                      <span className="font-mono-tabular inline-flex items-center gap-1">
                        <Clock className="h-3 w-3 text-[#94A3B8]" />
                        {project.updatedAt}
                      </span>
                      <Link
                        href={`/workspace/${project.id}`}
                        onClick={() => onOpenChange(false)}
                        className="inline-flex items-center gap-1 font-medium text-[#2563EB] hover:text-[#1D4ED8]"
                      >
                        打开工作页
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="shrink-0 border-t border-[#E2E8F0] bg-[#F8FAFC] p-4">
          <Button
            onClick={() => {
              onOpenChange(false);
              onCreateProject();
            }}
            className="h-9 w-full gap-1.5 rounded-lg bg-[#2563EB] text-[13px] font-medium text-white hover:bg-[#1D4ED8]"
          >
            <Plus className="h-4 w-4" />
            新建项目并 AI 解析
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
