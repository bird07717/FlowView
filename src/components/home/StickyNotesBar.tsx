"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronDown,
  ChevronUp,
  FolderPlus,
  GitBranch,
  Plus,
  StickyNote as StickyNoteIcon,
  Trash2,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  getShortProjectName,
  matchProjectFromText,
} from "@/lib/domain/project-intent-match";
import { cn } from "@/lib/utils";
import type { Project, StickyNote } from "@/types/flowview";

interface StickyNotesBarProps {
  notes: StickyNote[];
  projects: Project[];
  onAdd: () => void;
  onUpdate: (id: string, content: string) => void;
  onToggleDone: (id: string) => void;
  onDelete: (id: string) => void;
  onCreateProjectFromNote: (content: string) => void;
}

const NOTE_TONE: Record<
  StickyNote["color"],
  { card: string; accent: string; badge: string }
> = {
  amber: {
    card: "border-[#FDE68A]/90 bg-[#FFFBEB]/85",
    accent: "bg-[#F59E0B]",
    badge: "text-[#B45309]",
  },
  blue: {
    card: "border-[#BFDBFE]/90 bg-[#EFF6FF]/85",
    accent: "bg-[#3B82F6]",
    badge: "text-[#1D4ED8]",
  },
  emerald: {
    card: "border-[#A7F3D0]/90 bg-[#ECFDF5]/85",
    accent: "bg-[#10B981]",
    badge: "text-[#047857]",
  },
  violet: {
    card: "border-[#DDD6FE]/90 bg-[#F5F3FF]/85",
    accent: "bg-[#7C3AED]",
    badge: "text-[#6D28D9]",
  },
};

export function StickyNotesBar({
  notes,
  projects,
  onAdd,
  onUpdate,
  onToggleDone,
  onDelete,
  onCreateProjectFromNote,
}: StickyNotesBarProps) {
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);

  const activeProjects = projects.filter((p) => p.status !== "completed");

  return (
    <section className="flowview-glass-panel rounded-2xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[#FEF3C7] text-[#D97706]">
            <StickyNoteIcon className="h-3.5 w-3.5" />
          </span>
          <h2 className="text-[14px] font-semibold text-[#0F172A]">
            随手记备忘贴纸
          </h2>
          <span className="font-mono-tabular rounded-full bg-white/80 px-2 py-0.5 text-[10.5px] font-medium text-[#64748B]">
            {notes.length}
          </span>
          <span className="hidden text-[11.5px] text-[#64748B] sm:inline">
            · 接电话随手记一笔，随时转新建项目或补充进已有项目联动更新
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => {
              setCollapsed(false);
              onAdd();
            }}
            className="h-7 gap-1 rounded-lg border-[#FDE68A] bg-[#FFFBEB] px-2.5 text-[11.5px] font-semibold text-[#B45309] hover:bg-[#FEF3C7]"
          >
            <Plus className="h-3 w-3" />
            贴一张便签
          </Button>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "展开备忘贴纸" : "收起备忘贴纸"}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#64748B] transition-colors hover:bg-white/80 hover:text-[#0F172A]"
          >
            {collapsed ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronUp className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {!collapsed ? (
        notes.length === 0 ? (
          <div className="mt-3 rounded-xl border border-dashed border-[#CBD5E1] bg-white/60 px-4 py-6 text-center text-[12px] text-[#64748B]">
            还没有随手记便签，点击右上角「+ 贴一张便签」随时记录临时待办或客户电话要点。
          </div>
        ) : (
          <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {notes.map((note) => {
              const tone = NOTE_TONE[note.color] ?? NOTE_TONE.amber;
              const trimmed = note.content.trim();
              const autoMatch =
                !note.done && trimmed
                  ? matchProjectFromText(trimmed, activeProjects)
                  : null;

              return (
                <div
                  key={note.id}
                  className={cn(
                    "group relative flex min-h-[136px] flex-col justify-between overflow-hidden rounded-xl border p-3 shadow-[0_2px_8px_-4px_rgba(15,23,42,0.08)] backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:shadow-[0_6px_16px_-6px_rgba(15,23,42,0.12)]",
                    tone.card,
                    note.done && "opacity-65"
                  )}
                >
                  {/* Subtle top tape strip */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute inset-x-0 top-0 h-[3px] opacity-75",
                      tone.accent
                    )}
                  />

                  <div className="flex items-start justify-between gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => onToggleDone(note.id)}
                      title={note.done ? "标为未完成" : "标为已处理"}
                      className={cn(
                        "mt-0.5 inline-flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition-colors",
                        note.done
                          ? "border-[#059669] bg-[#059669] text-white"
                          : "border-[#CBD5E1] bg-white/90 text-transparent hover:border-[#059669]"
                      )}
                    >
                      <Check className="h-3 w-3" />
                    </button>

                    <textarea
                      value={note.content}
                      onChange={(e) => onUpdate(note.id, e.target.value)}
                      rows={3}
                      placeholder="写下临时随记、客户要求或内部提醒..."
                      className={cn(
                        "flex-1 resize-none border-0 bg-transparent text-[12px] leading-relaxed text-[#1E293B] outline-none placeholder:text-[#94A3B8]",
                        note.done && "text-[#64748B] line-through"
                      )}
                    />

                    <button
                      type="button"
                      aria-label="删除便签"
                      onClick={() => onDelete(note.id)}
                      className="rounded p-0.5 text-[#94A3B8] opacity-0 transition-opacity group-hover:opacity-100 hover:bg-white/70 hover:text-[#DC2626]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Action Links: Turn Note into Action */}
                  <div className="mt-2.5 space-y-1.5 border-t border-black/5 pt-2">
                    {autoMatch ? (
                      <button
                        type="button"
                        onClick={() =>
                          router.push(
                            `/workspace/${autoMatch.project.id}?appendNote=${encodeURIComponent(trimmed)}&autoAnalyze=1`
                          )
                        }
                        className="flex w-full items-center justify-center gap-1 rounded-md border border-[#BFDBFE] bg-white/95 px-2 py-1 text-[10.5px] font-semibold text-[#1D4ED8] shadow-2xs transition-colors hover:bg-[#2563EB] hover:text-white"
                      >
                        <Zap className="h-3 w-3 shrink-0" />
                        <span className="truncate">
                          补充到「{getShortProjectName(autoMatch.project.name, 9)}」
                        </span>
                      </button>
                    ) : null}

                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <button
                        type="button"
                        disabled={!trimmed}
                        onClick={() => {
                          if (!trimmed) {
                            toast.warning("请先在便签中输入内容");
                            return;
                          }
                          onCreateProjectFromNote(trimmed);
                        }}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-md bg-white/85 px-1.5 py-0.5 text-[10.5px] font-semibold transition-colors hover:bg-white disabled:opacity-40",
                          tone.badge
                        )}
                      >
                        <FolderPlus className="h-3 w-3" />
                        转新建
                      </button>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            disabled={!trimmed || activeProjects.length === 0}
                            className="inline-flex items-center gap-0.5 rounded-md bg-white/85 px-1.5 py-0.5 text-[10.5px] font-semibold text-[#334155] transition-colors hover:bg-white hover:text-[#2563EB] disabled:opacity-40"
                          >
                            <GitBranch className="h-3 w-3 text-[#2563EB]" />
                            补充到项目
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56">
                          <DropdownMenuLabel className="text-[11px] font-normal text-[#64748B]">
                            带入到项目「补充新进展」
                          </DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          {activeProjects.map((proj) => (
                            <DropdownMenuItem
                              key={proj.id}
                              onClick={() =>
                                router.push(
                                  `/workspace/${proj.id}?appendNote=${encodeURIComponent(trimmed)}&autoAnalyze=1`
                                )
                              }
                              className="cursor-pointer text-[12px]"
                            >
                              <span className="truncate font-medium text-[#0F172A]">
                                {proj.name}
                              </span>
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : null}
    </section>
  );
}
