"use client";

import { FolderSearch, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProjectCard } from "@/components/home/ProjectCard";
import { sortProjectsByUrgency } from "@/lib/domain/project-urgency";
import type { Project } from "@/types/flowview";

interface ProjectGridRowProps {
  projects: Project[];
  onCreateProject: () => void;
  onOpenAllDrawer: () => void;
  onDeleteProject: (projectId: string) => void;
  onToggleComplete: (projectId: string) => void;
}

export function ProjectGridRow({
  projects,
  onCreateProject,
  onOpenAllDrawer,
  onDeleteProject,
  onToggleComplete,
}: ProjectGridRowProps) {
  const ordered = sortProjectsByUrgency(projects);
  const visibleProjects = ordered.slice(0, 3);
  const hasMore = projects.length > 3;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-2.5">
          <h2 className="text-[17px] font-semibold tracking-tight text-[#0F172A]">
            我的跟进项目
          </h2>
          <span className="font-mono-tabular rounded-full bg-[#E2E8F0]/70 px-2 py-0.5 text-[11px] font-semibold text-[#475569]">
            {projects.length}
          </span>
          {hasMore ? (
            <span className="text-[12px] text-[#64748B]">
              首页展示最近 3 个，点击「全部与搜索」查看全部
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={onCreateProject}
            className="h-8 gap-1 rounded-lg border-[#BFDBFE] bg-[#EFF6FF] px-3 text-[12px] font-medium text-[#1D4ED8] hover:border-[#2563EB] hover:bg-[#DBEAFE]"
          >
            <Plus className="h-3.5 w-3.5" />
            新建
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={onOpenAllDrawer}
            className="h-8 gap-1.5 rounded-lg border-[#E2E8F0] bg-white px-3 text-[12px] font-medium text-[#334155] hover:bg-[#F1F5F9]"
          >
            <FolderSearch className="h-3.5 w-3.5 text-[#64748B]" />
            全部与搜索
          </Button>
        </div>
      </div>

      {visibleProjects.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#CBD5E1] bg-white py-14 text-center">
          <p className="text-[14px] font-semibold text-[#334155]">
            工作台暂时没有项目
          </p>
          <p className="mt-1 text-[12px] text-[#64748B]">
            点击下方按钮导入微信聊天、随记或 Excel 表格，快速创建并整理项目
          </p>
          <Button
            onClick={onCreateProject}
            size="sm"
            className="mt-4 gap-1.5 rounded-lg bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
          >
            <Plus className="h-4 w-4" />
            新建首个项目
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {visibleProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onDelete={onDeleteProject}
              onToggleComplete={onToggleComplete}
            />
          ))}
        </div>
      )}
    </section>
  );
}
