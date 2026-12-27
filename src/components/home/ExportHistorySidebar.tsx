"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileText,
  FileType2,
  Flame,
  MessageSquareText,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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
import { FlowViewLogo } from "@/components/brand/FlowViewLogo";
import { ScenarioStoryGuide } from "@/components/home/ScenarioStoryGuide";
import { GlassSlidingTabs } from "@/components/ui/glass-sliding-tabs";
import {
  getProjectIssueCounts,
  getProjectUrgencyTier,
  sortProjectsByUrgency,
} from "@/lib/domain/project-urgency";
import { cn } from "@/lib/utils";
import { getRoleMeta } from "@/lib/domain/role-meta";
import type { ExportHistoryItem, Project } from "@/types/flowview";

type SidebarTab = "timeline" | "history";
type HistoryFilter = "all" | "pdf" | "docx" | "wechat";

interface ExportHistorySidebarProps {
  projects: Project[];
  items: ExportHistoryItem[];
  hasApiKeyConfigured: boolean;
  onToggleProjectCompleted: (projectId: string) => void;
  onPreviewItem: (item: ExportHistoryItem) => void;
  onOpenApiSettings: () => void;
  onResetDemo: () => void;
  onRedownloadItem?: (item: ExportHistoryItem) => void;
  onNavigateProject?: () => void;
}

const FILTER_OPTIONS: { value: HistoryFilter; label: string }[] = [
  { value: "all", label: "全部" },
  { value: "pdf", label: "PDF" },
  { value: "docx", label: "DOCX" },
  { value: "wechat", label: "微信" },
];

export function ExportHistorySidebar({
  projects,
  items,
  hasApiKeyConfigured,
  onToggleProjectCompleted,
  onPreviewItem,
  onOpenApiSettings,
  onResetDemo,
  onRedownloadItem,
  onNavigateProject,
}: ExportHistorySidebarProps) {
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("timeline");
  const [filter, setFilter] = useState<HistoryFilter>("all");

  const sortedProjects = useMemo(
    () => sortProjectsByUrgency(projects),
    [projects]
  );

  const urgentProjects = useMemo(
    () => sortedProjects.filter((p) => getProjectUrgencyTier(p) === "urgent"),
    [sortedProjects]
  );
  const normalProjects = useMemo(
    () => sortedProjects.filter((p) => getProjectUrgencyTier(p) === "normal"),
    [sortedProjects]
  );
  const completedProjects = useMemo(
    () =>
      sortedProjects.filter((p) => getProjectUrgencyTier(p) === "completed"),
    [sortedProjects]
  );

  const filteredItems = useMemo(() => {
    if (filter === "all") return items;
    return items.filter((item) => item.format === filter);
  }, [items, filter]);

  const handleCopyText = async (
    e: React.MouseEvent,
    item: ExportHistoryItem
  ) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(item.snapshotText);
      toast.success("已复制微信排版快照至剪贴板");
    } catch {
      toast.error("剪贴板写入失败，请点击条目查看并手动复制");
    }
  };

  const handleRedownload = (e: React.MouseEvent, item: ExportHistoryItem) => {
    e.stopPropagation();
    if (onRedownloadItem) {
      onRedownloadItem(item);
      return;
    }
    onPreviewItem(item);
  };

  const renderTimelineGroup = (
    title: string,
    icon: React.ReactNode,
    groupProjects: Project[],
    dotColor: string,
    tone: "urgent" | "normal" | "completed"
  ) => {
    if (groupProjects.length === 0) return null;
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#475569]">
            {icon}
            <span>{title}</span>
          </div>
          <span className="font-mono-tabular text-[10.5px] text-[#94A3B8]">
            {groupProjects.length}
          </span>
        </div>

        <div className="relative ml-2 space-y-2 border-l border-[#CBD5E1]/80 pl-3.5">
          {groupProjects.map((project) => {
            const { highRisks, openGaps } = getProjectIssueCounts(project);
            const isCompleted = tone === "completed";

            return (
              <div key={project.id} className="group relative">
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-3.5 -left-[18.5px] h-2.5 w-2.5 rounded-full border-2 border-white shadow-2xs",
                    dotColor
                  )}
                />

                <div
                  className={cn(
                    "rounded-xl border px-2.5 py-2 transition-all",
                    isCompleted
                      ? "border-[#E2E8F0] bg-white/55 opacity-80 hover:opacity-100"
                      : tone === "urgent"
                        ? "border-[#FDE68A]/80 bg-white/85 hover:border-[#F59E0B] hover:bg-white hover:shadow-[0_2px_10px_-4px_rgba(217,119,6,0.18)]"
                        : "border-transparent bg-white/80 hover:border-[#DBEAFE] hover:bg-white hover:shadow-[0_2px_10px_-4px_rgba(37,99,235,0.12)]"
                  )}
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <Link
                      href={`/workspace/${project.id}`}
                      onClick={onNavigateProject}
                      className="min-w-0 flex-1 focus:outline-none"
                    >
                      <p
                        className={cn(
                          "line-clamp-1 text-[12.5px] font-semibold transition-colors group-hover:text-[#2563EB]",
                          isCompleted
                            ? "text-[#64748B] line-through"
                            : "text-[#0F172A]"
                        )}
                      >
                        {project.name}
                      </p>

                      <div className="mt-1 flex items-center gap-1 text-[10.5px] text-[#64748B]">
                        <Clock className="h-2.5 w-2.5 shrink-0 text-[#94A3B8]" />
                        <span className="truncate">
                          {project.deadline || project.updatedAt.slice(5, 16)}
                        </span>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-1">
                        {isCompleted ? (
                          <span className="rounded bg-[#ECFDF5] px-1.5 py-0.2 text-[9.5px] font-semibold text-[#047857]">
                            已完结
                          </span>
                        ) : (
                          <>
                            {highRisks > 0 ? (
                              <span className="font-mono-tabular rounded bg-[#FEF2F2] px-1.5 py-0.2 text-[9.5px] font-semibold text-[#DC2626]">
                                {highRisks} 处风险
                              </span>
                            ) : (
                              <span className="rounded bg-[#ECFDF5] px-1.5 py-0.2 text-[9.5px] font-semibold text-[#047857]">
                                风险清零
                              </span>
                            )}
                            {openGaps > 0 ? (
                              <span className="font-mono-tabular rounded bg-[#FFFBEB] px-1.5 py-0.2 text-[9.5px] font-medium text-[#B45309]">
                                {openGaps} 待办
                              </span>
                            ) : null}
                          </>
                        )}
                      </div>
                    </Link>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          aria-label={isCompleted ? "恢复跟进" : "标记已完成"}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            onToggleProjectCompleted(project.id);
                          }}
                          className={cn(
                            "mt-0.5 inline-flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-md border transition-colors",
                            isCompleted
                              ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#059669] hover:bg-[#D1FAE5]"
                              : "border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8] hover:border-[#A7F3D0] hover:bg-[#ECFDF5] hover:text-[#059669]"
                          )}
                        >
                          <Check className="h-3 w-3" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="right" className="text-[11px]">
                        {isCompleted ? "恢复跟进" : "标记已完成"}
                      </TooltipContent>
                    </Tooltip>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <aside className="flex h-full w-full shrink-0 flex-col overflow-hidden border-r border-white/80 bg-white/55 shadow-[1px_0_0_rgba(147,197,253,0.28)] backdrop-blur-2xl lg:w-[280px]">
      {/* Brand header — translucent frosted surface */}
      <div className="flex items-center gap-2.5 border-b border-white/75 bg-white/40 px-4 py-3.5">
        <FlowViewLogo size="md" />
        <div className="min-w-0 leading-tight">
          <div className="text-[15.5px] font-bold tracking-tight text-[#0F172A]">
            FlowView
          </div>
          <div className="text-[11px] font-medium text-[#64748B]">
            AI 项目工作台
          </div>
        </div>
      </div>

      {/* Primary Sidebar View Switcher */}
      <div className="shrink-0 px-3.5 pt-3.5 pb-2">
        <GlassSlidingTabs
          options={[
            {
              value: "timeline" as SidebarTab,
              label: "跟进时间线",
              badge:
                urgentProjects.length > 0 ? (
                  <span className="font-mono-tabular rounded-full bg-[#D97706] px-1.5 text-[9.5px] leading-4 font-bold text-white">
                    {urgentProjects.length}
                  </span>
                ) : undefined,
            },
            {
              value: "history" as SidebarTab,
              label: "外发历史",
            },
          ]}
          value={sidebarTab}
          onValueChange={setSidebarTab}
          variant="crystal"
          size="xs"
          fullWidth
          ariaLabel="侧边栏视图切换"
        />
      </div>

      {sidebarTab === "timeline" ? (
        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-3 py-2">
          {projects.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white/70 px-3 py-8 text-center">
              <p className="text-[12px] font-medium text-[#64748B]">
                暂无跟进项目
              </p>
              <p className="mt-1 text-[11px] text-[#94A3B8]">
                在右侧新建后自动按紧急度排期
              </p>
            </div>
          ) : (
            <div className="space-y-4 pb-5">
              {renderTimelineGroup(
                "紧急推进",
                <Flame className="h-3.5 w-3.5 text-[#D97706]" />,
                urgentProjects,
                "bg-[#F59E0B]",
                "urgent"
              )}
              {renderTimelineGroup(
                "持续跟进",
                <Clock className="h-3.5 w-3.5 text-[#2563EB]" />,
                normalProjects,
                "bg-[#3B82F6]",
                "normal"
              )}
              {renderTimelineGroup(
                "已完结",
                <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" />,
                completedProjects,
                "bg-[#10B981]",
                "completed"
              )}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* History filter */}
          <div className="shrink-0 px-3.5 pt-1 pb-2">
            <GlassSlidingTabs
              options={FILTER_OPTIONS}
              value={filter}
              onValueChange={setFilter}
              variant="crystal"
              size="xs"
              fullWidth
              ariaLabel="筛选导出与复制历史类型"
            />
          </div>

          {/* Compact 2-row history items */}
          <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-2.5">
            <div className="space-y-1.5 pb-4">
              {filteredItems.length === 0 ? (
                <div className="mx-1 rounded-xl border border-dashed border-[#CBD5E1] bg-white/70 px-3 py-8 text-center">
                  <p className="text-[12px] font-medium text-[#64748B]">
                    暂无该类型记录
                  </p>
                  <p className="mt-1 text-[11px] text-[#94A3B8]">
                    导出或复制后自动归档
                  </p>
                </div>
              ) : (
                filteredItems.map((item) => {
                  const roleMeta = getRoleMeta(item.role);
                  const fmtMeta =
                    item.format === "pdf"
                      ? {
                          icon: <FileText className="h-4 w-4 text-[#DC2626]" />,
                          bg: "bg-[#FEF2F2] ring-[#FECACA]/60",
                          label: "PDF",
                        }
                      : item.format === "docx"
                        ? {
                            icon: (
                              <FileType2 className="h-4 w-4 text-[#2563EB]" />
                            ),
                            bg: "bg-[#EFF6FF] ring-[#BFDBFE]/60",
                            label: "DOCX",
                          }
                        : {
                            icon: (
                              <MessageSquareText className="h-4 w-4 text-[#059669]" />
                            ),
                            bg: "bg-[#ECFDF5] ring-[#A7F3D0]/60",
                            label: "微信文本",
                          };

                  return (
                    <div
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => onPreviewItem(item)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onPreviewItem(item);
                        }
                      }}
                      title={`点击查看 ${fmtMeta.label} 快照：${item.projectName}`}
                      className="group flex w-full max-w-full cursor-pointer items-center gap-2.5 overflow-hidden rounded-xl border border-transparent bg-white/80 px-2.5 py-2.5 transition-all hover:border-[#DBEAFE] hover:bg-white hover:shadow-[0_2px_10px_-4px_rgba(37,99,235,0.12)]"
                    >
                      <div
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset",
                          fmtMeta.bg
                        )}
                      >
                        {fmtMeta.icon}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p
                            title={item.fileName || item.projectName}
                            className="truncate text-[12.5px] font-semibold text-[#0F172A] transition-colors group-hover:text-[#2563EB]"
                          >
                            {item.fileName || item.projectName}
                          </p>
                          <span className="tabular-nums-sans shrink-0 text-[10px] text-[#94A3B8]">
                            {item.exportedAt.replace("今天 ", "")}
                          </span>
                        </div>

                        <div className="mt-1 flex items-center justify-between gap-1.5">
                          <div className="flex min-w-0 items-center gap-1.5 text-[11px] text-[#64748B]">
                            <span
                              className={cn(
                                "h-1.5 w-1.5 shrink-0 rounded-full",
                                roleMeta.dotColor
                              )}
                            />
                            <span className="truncate">{item.versionName}</span>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="inline-flex shrink-0 items-center">
                                  {item.compliancePassed ? (
                                    <CheckCircle2 className="h-3 w-3 text-[#059669]" />
                                  ) : (
                                    <AlertTriangle className="h-3 w-3 text-[#D97706]" />
                                  )}
                                </span>
                              </TooltipTrigger>
                              <TooltipContent side="top" className="text-[11px]">
                                {item.compliancePassed
                                  ? "合规已脱敏"
                                  : "含风险强制导出"}
                              </TooltipContent>
                            </Tooltip>
                          </div>

                          {item.format === "wechat" ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  type="button"
                                  aria-label="再次复制微信文本"
                                  onClick={(e) => void handleCopyText(e, item)}
                                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#64748B] transition-colors hover:bg-[#ECFDF5] hover:text-[#059669]"
                                >
                                  <Copy className="h-3.5 w-3.5" />
                                </button>
                              </TooltipTrigger>
                              <TooltipContent side="top" className="text-[11px]">
                                再复制
                              </TooltipContent>
                            </Tooltip>
                          ) : (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  type="button"
                                  aria-label={`重新下载 ${fmtMeta.label}`}
                                  onClick={(e) => handleRedownload(e, item)}
                                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#64748B] transition-colors hover:bg-[#EFF6FF] hover:text-[#2563EB]"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                </button>
                              </TooltipTrigger>
                              <TooltipContent side="top" className="text-[11px]">
                                重下 {fmtMeta.label}
                              </TooltipContent>
                            </Tooltip>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}

      {/* Docked Scenario Story Guide (zero overlap with project cards) */}
      <ScenarioStoryGuide
        variant="sidebar-dock"
        placement="home"
        onAfterNavigate={onNavigateProject}
      />

      {/* Seamless lightweight frosted footer utility bar */}
      <div className="flex items-center justify-between gap-1 border-t border-white/75 bg-white/40 px-2.5 py-2">
        <button
          type="button"
          onClick={onOpenApiSettings}
          className="inline-flex h-8 flex-1 items-center gap-2 rounded-lg px-2.5 text-[12px] font-medium text-[#475569] transition-colors hover:bg-white hover:text-[#0F172A] hover:shadow-[0_1px_2px_rgba(15,23,42,0.05)]"
        >
          <Activity className="h-3.5 w-3.5 text-[#64748B]" />
          <span className="truncate">AI 额度</span>
          <span
            title={hasApiKeyConfigured ? "DeepSeek Flash 在线" : "本地兜底模式"}
            className={cn(
              "ml-auto h-1.5 w-1.5 shrink-0 rounded-full",
              hasApiKeyConfigured
                ? "bg-[#10B981] ring-2 ring-[#10B981]/20"
                : "bg-[#F59E0B] ring-2 ring-[#F59E0B]/20"
            )}
          />
        </button>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <button
              type="button"
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-2.5 text-[12px] font-medium text-[#64748B] transition-colors hover:bg-[#FEF2F2] hover:text-[#DC2626]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              重置
            </button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>重置初始演示数据？</AlertDialogTitle>
              <AlertDialogDescription>
                此操作将清空您当前在本地创建、编辑或删除的项目、备忘便签与导览状态，恢复为初始演示数据。
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>取消</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  onResetDemo();
                  toast.success("已恢复初始演示数据");
                }}
                className="bg-[#DC2626] text-white hover:bg-[#B91C1C]"
              >
                确认重置
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </aside>
  );
}
