"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Info,
  ShieldAlert,
  Star,
  Trash2,
} from "lucide-react";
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
import { getRoleMeta } from "@/lib/role-meta";
import type { Project } from "@/types/flowview";

interface ProjectCardProps {
  project: Project;
  onDelete: (projectId: string) => void;
}

export function ProjectCard({ project, onDelete }: ProjectCardProps) {
  const unresolvedHigh = project.versions.reduce(
    (sum, v) =>
      sum + v.issues.filter((i) => !i.resolved && i.severity === "high").length,
    0
  );
  const unresolvedLayout = project.versions.reduce(
    (sum, v) =>
      sum +
      v.issues.filter((i) => !i.resolved && i.category === "layout_overflow")
        .length,
    0
  );

  const status = (() => {
    if (unresolvedHigh > 0) {
      return {
        tone: "danger" as const,
        icon: <ShieldAlert className="h-3.5 w-3.5 shrink-0" />,
        text:
          unresolvedLayout > 0
            ? `${unresolvedHigh}处发前风险待改 · 宽表待修复`
            : `${unresolvedHigh}处发前风险待改`,
      };
    }
    if (project.statusHighlight) {
      const icon =
        project.statusHighlight.tone === "warning" ? (
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
        ) : project.statusHighlight.tone === "info" ? (
          <Info className="h-3.5 w-3.5 shrink-0" />
        ) : project.statusHighlight.tone === "danger" ? (
          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
        ) : (
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        );
      return {
        tone: project.statusHighlight.tone,
        icon,
        text: project.statusHighlight.text,
      };
    }
    return {
      tone: "success" as const,
      icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />,
      text: "合规风险已清零，可安全导出",
    };
  })();

  const statusStyles = {
    danger: "bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]",
    warning: "bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]",
    info: "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]",
    success: "bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]",
  }[status.tone];

  return (
    <div className="flowview-card-shadow flowview-glass-card group relative flex flex-col justify-between overflow-hidden rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#93C5FD]">
      {project.isFeaturedDemo ? (
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#38BDF8]"
        />
      ) : null}
      {/* Delete button on hover (outside Link so click never navigates) */}
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <button
            type="button"
            aria-label={`删除项目 ${project.name}`}
            className="absolute top-3.5 right-3.5 z-10 inline-flex h-7 w-7 items-center justify-center rounded-lg border border-transparent text-[#94A3B8] opacity-0 transition-all group-hover:opacity-100 hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#DC2626] focus-visible:opacity-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除项目？</AlertDialogTitle>
            <AlertDialogDescription>
              即将从工作台移除「{project.name}」（{project.code}）。历史导出快照仍会保留在左侧档案栏中。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => onDelete(project.id)}
              className="bg-[#DC2626] text-white hover:bg-[#B91C1C]"
            >
              确认删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Link
        href={`/workspace/${project.id}`}
        className="flex h-full flex-col justify-between focus:outline-none"
      >
        <div>
          {/* Scene tag & code */}
          <div className="flex items-center gap-2 pr-8">
            {project.isFeaturedDemo ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-semibold text-[#B45309]">
                <Star className="h-3 w-3 fill-[#D97706] text-[#D97706]" />
                深度演示标杆
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-medium text-[#475569]">
                {project.sceneTag}
              </span>
            )}
            <span className="font-mono-tabular text-[11px] text-[#94A3B8]">
              {project.code}
            </span>
          </div>

          {/* Title */}
          <h3 className="mt-3.5 line-clamp-2 flex items-start justify-between gap-2 text-[16px] leading-snug font-semibold text-[#0F172A] transition-colors group-hover:text-[#2563EB]">
            <span>{project.name}</span>
            <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-[#94A3B8] opacity-0 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#2563EB] group-hover:opacity-100" />
          </h3>

          {/* Version role pills */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {project.versions.map((ver) => {
              const meta = getRoleMeta(ver.role);
              return (
                <span
                  key={ver.id}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                    meta.bgColor,
                    meta.textColor,
                    meta.borderColor
                  )}
                >
                  <span className={cn("h-1.5 w-1.5 rounded-full", meta.dotColor)} />
                  {meta.shortLabel}
                  <span className="max-w-[82px] truncate opacity-80">
                    {ver.name.split("·")[1]?.trim() || ver.name.replace(/版.*$/, "")}
                  </span>
                </span>
              );
            })}
          </div>
        </div>

        {/* Footer: status + deadline */}
        <div className="mt-5 border-t border-[#F1F5F9] pt-3.5">
          <div
            className={cn(
              "inline-flex w-full items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-medium",
              statusStyles
            )}
          >
            {status.icon}
            <span className="truncate">{status.text}</span>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
            {project.deadline &&
            /今天|明天|周一|周二|周三|周四|周五|今晚|本周/.test(project.deadline) ? (
              <span className="inline-flex min-w-0 items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 text-[10.5px] font-semibold text-[#B45309]">
                <Clock className="h-3 w-3 shrink-0 text-[#D97706]" />
                <span className="truncate">{project.deadline}</span>
              </span>
            ) : (
              <span className="inline-flex min-w-0 items-center gap-1 truncate">
                <Clock className="h-3 w-3 shrink-0 text-[#94A3B8]" />
                <span className="truncate">{project.deadline || "暂未设定死线"}</span>
              </span>
            )}
            <span className="tabular-nums-sans shrink-0 text-[#94A3B8]">
              {project.materials.length} 物料
            </span>
          </div>
        </div>
      </Link>
    </div>
  );
}
