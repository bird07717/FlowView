"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Edit3,
  FileSearch,
  GitBranch,
  Layers,
  Loader2,
  MessageSquare,
  Shield,
  Sparkles,
  StickyNote,
  X,
  Zap,
} from "lucide-react";
import { getProjectIssueCounts, getProjectUrgencyTier } from "@/lib/domain/project-urgency";
import type {
  HubCommand,
  HubQueryResult,
  HubSuggestedAction,
} from "@/lib/ai/local-polish-fallback";
import { cn } from "@/lib/utils";
import type { Project } from "@/types/flowview";

export interface SlashCommandOption {
  id: HubCommand | "append" | "edit";
  slashDisplay: string;
  label: string;
  desc: string;
  category: "global" | "project_action";
  instantWhenEmpty?: boolean;
}

export const SLASH_COMMAND_OPTIONS: SlashCommandOption[] = [
  {
    id: "timeline",
    slashDisplay: "/时间线",
    label: "项目时间线与紧急度",
    desc: "盘点所有项目截止日、紧急排序与卡点",
    category: "global",
    instantWhenEmpty: true,
  },
  {
    id: "memos",
    slashDisplay: "/备忘录",
    label: "随手记与待办汇总",
    desc: "整合首页未处理便签与各项目待确认事项",
    category: "global",
    instantWhenEmpty: true,
  },
  {
    id: "risks",
    slashDisplay: "/待办与风险",
    label: "全盘发前风险盘点",
    desc: "一键查看所有进行中项目尚未修复的越界风险",
    category: "global",
    instantWhenEmpty: true,
  },
  {
    id: "compare",
    slashDisplay: "/跨项目对比",
    label: "多项目联合对比分析",
    desc: "结合多个 @ 项目对比报价、口径、排期与禁忌",
    category: "global",
  },
  {
    id: "ask",
    slashDisplay: "/自由提问",
    label: "结合原始资料提问",
    desc: "跨项目检索聊天记录、表格与报价依据",
    category: "global",
  },
  {
    id: "append",
    slashDisplay: "/补充进展",
    label: "向项目补充新进展",
    desc: "带入新消息打开指定 @ 项目的多版本同步更新预览",
    category: "project_action",
  },
  {
    id: "edit",
    slashDisplay: "/直接改稿",
    label: "进项目工作台 AI 改稿",
    desc: "携带修改指令直跳指定 @ 项目触发右侧 AI 改稿",
    category: "project_action",
  },
];

interface MentionDropdownProps {
  mode: "mention" | "slash";
  filterText: string;
  projects: Project[];
  selectedProjectIds: string[];
  activeIndex: number;
  onHoverIndex: (idx: number) => void;
  onSelectProject: (project: Project) => void;
  onSelectSlash: (opt: SlashCommandOption) => void;
  onClose: () => void;
}

export function getFilteredMentionItems(
  mode: "mention" | "slash",
  filterText: string,
  projects: Project[]
): { projects: Project[]; slashOptions: SlashCommandOption[] } {
  const q = filterText.trim().toLowerCase();
  if (mode === "mention") {
    const matched = projects.filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.sceneTag.toLowerCase().includes(q)
    );
    return { projects: matched, slashOptions: [] };
  }
  const matchedSlash = SLASH_COMMAND_OPTIONS.filter(
    (opt) =>
      !q ||
      opt.slashDisplay.toLowerCase().includes(q) ||
      opt.label.toLowerCase().includes(q) ||
      opt.desc.toLowerCase().includes(q)
  );
  return { projects: [], slashOptions: matchedSlash };
}

export function CommandMentionDropdown({
  mode,
  filterText,
  projects,
  selectedProjectIds,
  activeIndex,
  onHoverIndex,
  onSelectProject,
  onSelectSlash,
  onClose,
}: MentionDropdownProps) {
  const { projects: filteredProjects, slashOptions } = getFilteredMentionItems(
    mode,
    filterText,
    projects
  );

  const renderSlashIcon = (id: SlashCommandOption["id"]) => {
    switch (id) {
      case "timeline":
        return <CalendarClock className="h-3.5 w-3.5 text-[#2563EB]" />;
      case "memos":
        return <StickyNote className="h-3.5 w-3.5 text-[#D97706]" />;
      case "risks":
        return <AlertTriangle className="h-3.5 w-3.5 text-[#DC2626]" />;
      case "compare":
        return <Layers className="h-3.5 w-3.5 text-[#7C3AED]" />;
      case "append":
        return <GitBranch className="h-3.5 w-3.5 text-[#059669]" />;
      case "edit":
        return <Edit3 className="h-3.5 w-3.5 text-[#4F46E5]" />;
      default:
        return <FileSearch className="h-3.5 w-3.5 text-[#0284C7]" />;
    }
  };

  return (
    <div className="absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white text-left shadow-[0_24px_56px_-12px_rgba(15,23,42,0.24)] ring-1 ring-[#0F172A]/5">
      <div className="flex items-center justify-between border-b border-[#F1F5F9] bg-[#F8FAFC] px-3 py-1.5 text-[11px] text-[#64748B]">
        <span className="font-medium text-[#334155]">
          {mode === "mention"
            ? "选择关联项目（支持连续 @ 多选对比）"
            : "选择快捷指令"}
        </span>
        <div className="flex items-center gap-2 text-[10.5px]">
          <span className="hidden sm:inline">↑↓ 选择 · Enter 确认 · Esc 关闭</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭菜单"
            className="rounded p-0.5 hover:bg-[#E2E8F0] hover:text-[#0F172A]"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      </div>

      <div className="max-h-[250px] overflow-y-auto p-1.5">
        {mode === "mention" ? (
          filteredProjects.length === 0 ? (
            <div className="px-3 py-5 text-center text-[12px] text-[#94A3B8]">
              未找到匹配「{filterText}」的项目
            </div>
          ) : (
            filteredProjects.map((proj, idx) => {
              const isSelected = selectedProjectIds.includes(proj.id);
              const isActive = idx === activeIndex;
              const tier = getProjectUrgencyTier(proj);
              const { highRisks, openGaps } = getProjectIssueCounts(proj);

              return (
                <button
                  key={proj.id}
                  type="button"
                  onMouseEnter={() => onHoverIndex(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onSelectProject(proj);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition-colors",
                    isActive
                      ? "bg-[#EFF6FF] text-[#0F172A]"
                      : "hover:bg-[#F8FAFC]"
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          "h-2 w-2 shrink-0 rounded-full",
                          tier === "completed"
                            ? "bg-[#10B981]"
                            : tier === "urgent"
                              ? "bg-[#DC2626]"
                              : "bg-[#2563EB]"
                        )}
                      />
                      <span className="truncate text-[12.5px] font-semibold text-[#0F172A]">
                        {proj.name}
                      </span>
                      <span className="font-mono-tabular shrink-0 rounded bg-[#F1F5F9] px-1.5 py-0.2 text-[10px] text-[#64748B]">
                        {proj.code}
                      </span>
                      {isSelected ? (
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#2563EB] px-1.5 py-0.2 text-[9.5px] font-semibold text-white">
                          <CheckCircle2 className="h-2.5 w-2.5" />
                          已选
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 pl-3.5 text-[10.5px] text-[#64748B]">
                      <span>{proj.deadline || "无明确截止日"}</span>
                      {highRisks > 0 ? (
                        <span className="font-medium text-[#DC2626]">
                          · {highRisks} 项高危
                        </span>
                      ) : null}
                      {openGaps > 0 ? (
                        <span className="font-medium text-[#D97706]">
                          · {openGaps} 项待办
                        </span>
                      ) : null}
                    </div>
                  </div>
                </button>
              );
            })
          )
        ) : slashOptions.length === 0 ? (
          <div className="px-3 py-5 text-center text-[12px] text-[#94A3B8]">
            未找到匹配「{filterText}」的指令
          </div>
        ) : (
          slashOptions.map((opt, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={opt.id}
                type="button"
                onMouseEnter={() => onHoverIndex(idx)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  onSelectSlash(opt);
                }}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors",
                  isActive ? "bg-[#EFF6FF]" : "hover:bg-[#F8FAFC]"
                )}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white">
                  {renderSlashIcon(opt.id)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular text-[12px] font-bold text-[#1D4ED8]">
                      {opt.slashDisplay}
                    </span>
                    <span className="text-[12px] font-medium text-[#0F172A]">
                      {opt.label}
                    </span>
                  </div>
                  <div className="truncate text-[10.5px] text-[#64748B]">
                    {opt.desc}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

interface HomeHubAnswerCardProps {
  loading: boolean;
  queryLabel: string;
  engine: "deepseek" | "local_fallback" | null;
  result: HubQueryResult | null;
  onAction: (action: HubSuggestedAction) => void;
  onClose: () => void;
}

export function HomeHubAnswerCard({
  loading,
  queryLabel,
  engine,
  result,
  onAction,
  onClose,
}: HomeHubAnswerCardProps) {
  const [slowHint, setSlowHint] = useState(false);

  useEffect(() => {
    if (!loading) {
      setSlowHint(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setSlowHint(true);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [loading]);

  if (!loading && !result) return null;

  return (
    <div className="flowview-tab-enter mt-3.5 w-full rounded-2xl border border-[#DBEAFE] bg-white/95 p-4 text-left shadow-[0_14px_34px_-16px_rgba(37,99,235,0.25)] backdrop-blur-md">
      <div className="flex items-center justify-between gap-2 border-b border-[#F1F5F9] pb-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-[#2563EB] to-[#4F46E5] text-white">
            <Sparkles className="h-3 w-3" />
          </span>
          <span className="truncate text-[12.5px] font-semibold text-[#0F172A]">
            {loading ? "正在匹配专属提示词并检索项目上下文…" : queryLabel}
          </span>
          {!loading && result?.routeLabel ? (
            <span className="hidden shrink-0 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[10px] font-medium text-[#475569] sm:inline-flex">
              {result.routeLabel}
            </span>
          ) : null}
          {!loading && engine === "deepseek" ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-semibold text-[#1D4ED8]">
              <Zap className="h-2.5 w-2.5" />
              DeepSeek Flash
            </span>
          ) : !loading && engine === "local_fallback" ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-semibold text-[#B45309]">
              <Shield className="h-2.5 w-2.5" />
              本地检索
            </span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="收起回答卡片"
          className="rounded-md p-1 text-[#94A3B8] transition-colors hover:bg-[#F1F5F9] hover:text-[#475569]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {loading ? (
        <div className="flex items-center gap-2.5 py-5 text-[12.5px] text-[#475569]">
          <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" />
          <span>
            {slowHint
              ? "正在深度综合检索，如上游响应较慢将自动切换本地极速检索…"
              : "正在串联所选项目资料、时间线死线与随手记备忘录…"}
          </span>
        </div>
      ) : result ? (
        <div className="mt-2.5 space-y-3">
          <div className="text-[12.5px] leading-[1.7] whitespace-pre-line text-[#1E293B]">
            {result.answer}
          </div>

          {result.citations.length > 0 ? (
            <div className="space-y-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
              <div className="text-[10.5px] font-semibold text-[#64748B]">
                资料与便签溯源（{result.citations.length}）
              </div>
              <div className="space-y-1">
                {result.citations.map((c, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] leading-relaxed text-[#475569] shadow-2xs"
                  >
                    <span className="font-semibold text-[#1D4ED8]">
                      {c.projectName ? `【${c.projectName} · ${c.title}】` : `【${c.title}】`}
                    </span>
                    {c.quote}
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {result.suggestedActions.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {result.suggestedActions.map((act, idx) => (
                <button
                  key={`${act.projectId}-${idx}`}
                  type="button"
                  onClick={() => onAction(act)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1 text-[11.5px] font-semibold text-[#1D4ED8] transition-colors hover:border-[#2563EB] hover:bg-[#2563EB] hover:text-white"
                >
                  {act.type === "open_append" ? (
                    <GitBranch className="h-3 w-3" />
                  ) : act.type === "open_chat" ? (
                    <MessageSquare className="h-3 w-3" />
                  ) : null}
                  <span>{act.label}</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
