"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  AtSign,
  CalendarClock,
  FileSpreadsheet,
  FolderSearch,
  GitBranch,
  Loader2,
  MessageSquare,
  Paperclip,
  RefreshCw,
  Send,
  Sparkles,
  StickyNote as StickyNoteIcon,
  Wand2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { GlassSlidingTabs } from "@/components/ui/glass-sliding-tabs";
import {
  CommandMentionDropdown,
  getFilteredMentionItems,
  HomeHubAnswerCard,
  SLASH_COMMAND_OPTIONS,
  type SlashCommandOption,
} from "@/components/home/CommandMentionMenu";
import { TRIAL_RAW_FRAGMENT_SAMPLES } from "@/data/seed-projects";
import {
  detectTextIntent,
  getShortProjectName,
  inferTargetVersionId,
  matchProjectFromText,
  type DetectedTextIntent,
} from "@/lib/project-intent-match";
import type {
  HubCommand,
  HubQueryResult,
  HubSuggestedAction,
} from "@/lib/local-polish-fallback";
import { cn } from "@/lib/utils";
import type { Project, StickyNote } from "@/types/flowview";

type BannerInputMode = "assistant" | "organize";

interface TriggerTokenMatch {
  type: "mention" | "slash";
  filterText: string;
  startIndex: number;
  endIndex: number;
}

interface WorkspaceBannerProps {
  featuredProjectId?: string;
  projects: Project[];
  stickyNotes: StickyNote[];
  resetNonce?: number;
  onStartPrompt: (payload: { prompt: string; files: File[] }) => void;
  onOpenAllProjects: () => void;
}

const SUPPORTED_EXT_RE = /\.(txt|md|json|xlsx|xls|csv)$/i;

function detectTriggerToken(
  text: string,
  caretPos: number
): TriggerTokenMatch | null {
  const before = text.slice(0, caretPos);

  const mentionMatch = before.match(/(?:^|[\s\n])([@＠])([^\s@＠/]*)$/);
  if (mentionMatch) {
    const symbolOffset = before.lastIndexOf(mentionMatch[1]);
    return {
      type: "mention",
      filterText: mentionMatch[2] ?? "",
      startIndex: symbolOffset,
      endIndex: caretPos,
    };
  }

  // "/" triggers at start or after whitespace; Chinese IME "、" only triggers at start of line
  const slashMatch = before.match(/(?:^|\s)\/([^\s@＠/]*)$/);
  if (slashMatch) {
    const symbolOffset = before.lastIndexOf("/");
    return {
      type: "slash",
      filterText: slashMatch[1] ?? "",
      startIndex: symbolOffset,
      endIndex: caretPos,
    };
  }

  const cnSlashMatch = before.match(/(?:^|\n)、([^\s@＠/]*)$/);
  if (cnSlashMatch) {
    const symbolOffset = before.lastIndexOf("、");
    return {
      type: "slash",
      filterText: cnSlashMatch[1] ?? "",
      startIndex: symbolOffset,
      endIndex: caretPos,
    };
  }

  return null;
}

export function WorkspaceBanner({
  featuredProjectId,
  projects,
  stickyNotes,
  resetNonce,
  onStartPrompt,
  onOpenAllProjects,
}: WorkspaceBannerProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const commandBoxRef = useRef<HTMLDivElement>(null);

  const [inputMode, setInputMode] = useState<BannerInputMode>("assistant");
  const [prompt, setPrompt] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [trialIndex, setTrialIndex] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Assistant mode states
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [selectedTargetVersionId, setSelectedTargetVersionId] = useState<
    string | null
  >(null);
  const [activeSlashCmd, setActiveSlashCmd] =
    useState<SlashCommandOption | null>(null);
  const [manualSingleIntent, setManualSingleIntent] =
    useState<DetectedTextIntent | null>(null);

  // Mention / Slash popup menu states
  const [menuOpen, setMenuOpen] = useState<"mention" | "slash" | null>(null);
  const [menuFilterText, setMenuFilterText] = useState("");
  const [triggerRange, setTriggerRange] = useState<{
    start: number;
    end: number;
  } | null>(null);
  const [menuActiveIndex, setMenuActiveIndex] = useState(0);

  // Hub Query Answer Card states
  const [hubLoading, setHubLoading] = useState(false);
  const [hubQueryLabel, setHubQueryLabel] = useState("");
  const [hubEngine, setHubEngine] = useState<
    "deepseek" | "local_fallback" | null
  >(null);
  const [hubResult, setHubResult] = useState<HubQueryResult | null>(null);

  useEffect(() => {
    if (!resetNonce) return;
    setPrompt("");
    setFiles([]);
    setTrialIndex(null);
  }, [resetNonce]);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        commandBoxRef.current &&
        !commandBoxRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(null);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [menuOpen]);

  const orderedProjects = useMemo(
    () => [
      ...projects.filter((p) => p.status !== "completed"),
      ...projects.filter((p) => p.status === "completed"),
    ],
    [projects]
  );

  const selectedProjects = useMemo(
    () =>
      selectedProjectIds
        .map((id) => projects.find((p) => p.id === id))
        .filter((p): p is Project => Boolean(p)),
    [projects, selectedProjectIds]
  );

  // Real-time 0ms intent detection when in organize mode
  const organizeMatch = useMemo(() => {
    if (inputMode !== "organize" || files.length > 0) return null;
    return matchProjectFromText(prompt, projects);
  }, [inputMode, files.length, prompt, projects]);

  const resolvedSingleIntent: DetectedTextIntent = useMemo(() => {
    if (activeSlashCmd?.id === "append") return "append";
    if (activeSlashCmd?.id === "edit") return "edit";
    if (manualSingleIntent) return manualSingleIntent;
    return detectTextIntent(prompt);
  }, [activeSlashCmd, manualSingleIntent, prompt]);

  const singleTargetKey =
    selectedProjectIds.length === 1 ? selectedProjectIds[0] : "";
  useEffect(() => {
    setSelectedTargetVersionId(null);
  }, [singleTargetKey]);

  const inferredTargetVersionId = useMemo(() => {
    if (selectedProjects.length !== 1) return "";
    return inferTargetVersionId(selectedProjects[0], prompt);
  }, [selectedProjects, prompt]);

  const effectiveTargetVersionId = useMemo(() => {
    if (selectedProjects.length !== 1) return "";
    const target = selectedProjects[0];
    if (
      selectedTargetVersionId &&
      target.versions.some((v) => v.id === selectedTargetVersionId)
    ) {
      return selectedTargetVersionId;
    }
    return inferredTargetVersionId;
  }, [selectedProjects, selectedTargetVersionId, inferredTargetVersionId]);

  const { projects: menuProjects, slashOptions: menuSlashOptions } = useMemo(
    () =>
      menuOpen
        ? getFilteredMentionItems(menuOpen, menuFilterText, orderedProjects)
        : { projects: [], slashOptions: [] },
    [menuOpen, menuFilterText, orderedProjects]
  );

  const activeMenuCount =
    menuOpen === "mention"
      ? menuProjects.length
      : menuOpen === "slash"
        ? menuSlashOptions.length
        : 0;

  const focusTextareaAt = (pos: number) => {
    window.requestAnimationFrame(() => {
      const ta = textareaRef.current;
      if (!ta) return;
      ta.focus();
      ta.setSelectionRange(pos, pos);
    });
  };

  const stripTriggerText = (): string => {
    if (!triggerRange) return prompt;
    const before = prompt.slice(0, triggerRange.start);
    const after = prompt.slice(triggerRange.end);
    const next = `${before}${after}`.replace(/^\s+/, "");
    setPrompt(next);
    setTriggerRange(null);
    focusTextareaAt(before.length);
    return next;
  };

  const runHubQuery = async (opts: {
    queryText: string;
    command: HubCommand;
    label: string;
    projectIds?: string[];
  }) => {
    setHubLoading(true);
    setHubQueryLabel(opts.label);
    setHubResult(null);

    try {
      const res = await fetch("/api/ai/polish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "hub_query",
          command: opts.command,
          query: opts.queryText,
          projects,
          selectedProjectIds: opts.projectIds ?? selectedProjectIds,
          stickyNotes,
        }),
      });
      const data = (await res.json()) as {
        engine?: "deepseek" | "local_fallback";
        routeLabel?: string;
        answer?: string;
        citations?: HubQueryResult["citations"];
        suggestedActions?: HubQueryResult["suggestedActions"];
        rateLimited?: boolean;
        error?: string;
      };
      if (data.rateLimited && data.error) {
        toast.warning(data.error);
      }
      setHubEngine(data.engine ?? "local_fallback");
      setHubResult({
        routeLabel: data.routeLabel,
        answer: data.answer || "已完成检索，未发现异常说明。",
        citations: Array.isArray(data.citations) ? data.citations : [],
        suggestedActions: Array.isArray(data.suggestedActions)
          ? data.suggestedActions
          : [],
      });
    } catch {
      toast.error("全局助手请求失败，请稍后重试");
    } finally {
      setHubLoading(false);
    }
  };

  const handleSelectProjectFromMenu = (proj: Project) => {
    stripTriggerText();
    setSelectedProjectIds((prev) =>
      prev.includes(proj.id) ? prev : [...prev, proj.id]
    );
    setMenuOpen(null);
    setMenuActiveIndex(0);
  };

  const handleSelectSlashFromMenu = (opt: SlashCommandOption) => {
    const remainingText = stripTriggerText().trim();
    setMenuOpen(null);
    setMenuActiveIndex(0);

    if (opt.instantWhenEmpty && !remainingText) {
      setActiveSlashCmd(opt);
      void runHubQuery({
        queryText: opt.slashDisplay,
        command: opt.id as HubCommand,
        label: `${opt.slashDisplay} · ${opt.label}`,
      });
      return;
    }

    setActiveSlashCmd(opt);
    if (
      (opt.id === "append" || opt.id === "edit") &&
      selectedProjectIds.length === 0
    ) {
      setMenuOpen("mention");
      setMenuFilterText("");
      setTriggerRange(null);
      setMenuActiveIndex(0);
      toast.info(`请选择要「${opt.label}」的 @ 目标项目`);
    }
  };

  const handleAssistantSubmit = () => {
    const trimmed = prompt.trim();

    if (selectedProjects.length === 1) {
      const target = selectedProjects[0];

      if (resolvedSingleIntent === "append") {
        if (trimmed) {
          router.push(
            `/workspace/${target.id}?appendNote=${encodeURIComponent(trimmed)}&autoAnalyze=1`
          );
        } else {
          router.push(`/workspace/${target.id}?openAppend=1`);
        }
        return;
      }

      if (resolvedSingleIntent === "edit") {
        const versionQuery = effectiveTargetVersionId
          ? `version=${encodeURIComponent(effectiveTargetVersionId)}&`
          : "";
        if (trimmed) {
          router.push(
            `/workspace/${target.id}?${versionQuery}aiPrompt=${encodeURIComponent(trimmed)}`
          );
        } else {
          router.push(`/workspace/${target.id}?${versionQuery}openChat=1`);
        }
        return;
      }

      void runHubQuery({
        queryText: trimmed || `概览项目「${target.name}」当前待办与风险情况`,
        command:
          activeSlashCmd &&
          activeSlashCmd.id !== "append" &&
          activeSlashCmd.id !== "edit"
            ? (activeSlashCmd.id as HubCommand)
            : "ask",
        label: trimmed
          ? `@${getShortProjectName(target.name, 14)} · ${trimmed.slice(0, 22)}${trimmed.length > 22 ? "…" : ""}`
          : `@${getShortProjectName(target.name, 14)} · 项目速览`,
        projectIds: [target.id],
      });
      return;
    }

    if (
      (activeSlashCmd?.id === "append" || activeSlashCmd?.id === "edit") &&
      selectedProjects.length === 0
    ) {
      setMenuOpen("mention");
      setMenuFilterText("");
      setTriggerRange(null);
      setMenuActiveIndex(0);
      toast.info("请先选择一个 @ 目标项目，再跳转至对应工作台处理");
      return;
    }

    const effectiveCmd: HubCommand =
      activeSlashCmd &&
      activeSlashCmd.id !== "append" &&
      activeSlashCmd.id !== "edit"
        ? (activeSlashCmd.id as HubCommand)
        : selectedProjects.length >= 2
          ? "compare"
          : "auto";

    if (!trimmed && !activeSlashCmd && selectedProjects.length === 0) {
      toast.info(
        "请输入问题，或点下方 @ 选项目 / 时间线 / 备忘录快速提问"
      );
      return;
    }

    const labelPrefix =
      selectedProjects.length >= 2
        ? `${selectedProjects.map((p) => `@${getShortProjectName(p.name, 8)}`).join(" + ")}`
        : activeSlashCmd
          ? activeSlashCmd.slashDisplay
          : "全局项目助手";

    void runHubQuery({
      queryText:
        trimmed ||
        (activeSlashCmd?.slashDisplay ??
          "对比所选项目的截止时间、风险与报价口径差异"),
      command: effectiveCmd,
      label: trimmed
        ? `${labelPrefix} · ${trimmed.slice(0, 22)}${trimmed.length > 22 ? "…" : ""}`
        : `${labelPrefix} · ${activeSlashCmd?.label || "联合分析"}`,
    });
  };

  const handleOrganizeSubmit = () => {
    onStartPrompt({ prompt: prompt.trim(), files });
  };

  const handlePickFiles = (list: FileList | File[] | null) => {
    if (!list || list.length === 0) return;
    const valid: File[] = [];
    for (const file of Array.from(list)) {
      if (SUPPORTED_EXT_RE.test(file.name)) {
        valid.push(file);
      } else {
        toast.warning(`暂不支持该文件格式：${file.name}`);
      }
    }
    if (valid.length > 0) {
      setFiles((prev) => [...prev, ...valid]);
      if (inputMode === "assistant") {
        setInputMode("organize");
        setMenuOpen(null);
        toast.info("已为您切至「整理新项目」模式并载入附件");
      }
    }
  };

  const handleFillTrialSample = () => {
    const nextIdx =
      trialIndex === null
        ? 0
        : (trialIndex + 1) % TRIAL_RAW_FRAGMENT_SAMPLES.length;
    const sample = TRIAL_RAW_FRAGMENT_SAMPLES[nextIdx];
    if (!sample) return;
    setInputMode("organize");
    setMenuOpen(null);
    setTrialIndex(nextIdx);
    setPrompt(sample.rawText);
  };

  const handleTextareaChange = (
    e: React.ChangeEvent<HTMLTextAreaElement>
  ) => {
    const nextVal = e.target.value;
    const caret = e.target.selectionStart ?? nextVal.length;
    setPrompt(nextVal);
    if (trialIndex !== null) setTrialIndex(null);

    if (inputMode !== "assistant") {
      if (menuOpen) setMenuOpen(null);
      return;
    }

    const trigger = detectTriggerToken(nextVal, caret);
    if (trigger) {
      setMenuOpen(trigger.type);
      setMenuFilterText(trigger.filterText);
      setTriggerRange({ start: trigger.startIndex, end: trigger.endIndex });
      setMenuActiveIndex(0);
    } else if (menuOpen && triggerRange !== null) {
      setMenuOpen(null);
      setTriggerRange(null);
    }
  };

  const handleTextareaKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (e.nativeEvent.isComposing) return;

    if (inputMode === "assistant" && menuOpen) {
      if (e.key === "Escape") {
        e.preventDefault();
        setMenuOpen(null);
        setTriggerRange(null);
        return;
      }
      if (e.key === "ArrowDown" && activeMenuCount > 0) {
        e.preventDefault();
        setMenuActiveIndex((prev) => (prev + 1) % activeMenuCount);
        return;
      }
      if (e.key === "ArrowUp" && activeMenuCount > 0) {
        e.preventDefault();
        setMenuActiveIndex(
          (prev) => (prev - 1 + activeMenuCount) % activeMenuCount
        );
        return;
      }
      if ((e.key === "Enter" || e.key === "Tab") && activeMenuCount > 0) {
        e.preventDefault();
        if (menuOpen === "mention") {
          const item = menuProjects[menuActiveIndex];
          if (item) handleSelectProjectFromMenu(item);
        } else {
          const opt = menuSlashOptions[menuActiveIndex];
          if (opt) handleSelectSlashFromMenu(opt);
        }
        return;
      }
    }

    if (inputMode === "assistant") {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleAssistantSubmit();
      }
    } else if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      handleOrganizeSubmit();
    }
  };

  const handleHubAction = (act: HubSuggestedAction) => {
    if (act.type === "open_append") {
      const noteArg = act.payload
        ? `?appendNote=${encodeURIComponent(act.payload)}`
        : "?openAppend=1";
      router.push(`/workspace/${act.projectId}${noteArg}`);
      return;
    }
    if (act.type === "open_chat") {
      const promptArg = act.payload
        ? `?aiPrompt=${encodeURIComponent(act.payload)}`
        : "?openChat=1";
      router.push(`/workspace/${act.projectId}${promptArg}`);
      return;
    }
    router.push(`/workspace/${act.projectId}`);
  };

  const activeSample =
    trialIndex !== null ? TRIAL_RAW_FRAGMENT_SAMPLES[trialIndex] : null;

  const singleTarget =
    selectedProjects.length === 1 ? selectedProjects[0] : null;

  const primaryButtonLabel = useMemo(() => {
    if (inputMode === "organize") return "开始整理";
    if (singleTarget) {
      if (resolvedSingleIntent === "append") return "带去补充进展";
      if (resolvedSingleIntent === "edit") return "带去 AI 改稿";
      return "询问该项目";
    }
    if (selectedProjects.length >= 2) return "跨项目解答";
    return "询问项目助手";
  }, [inputMode, singleTarget, resolvedSingleIntent, selectedProjects.length]);

  const timelineCmd = SLASH_COMMAND_OPTIONS.find((o) => o.id === "timeline")!;
  const memosCmd = SLASH_COMMAND_OPTIONS.find((o) => o.id === "memos")!;
  const risksCmd = SLASH_COMMAND_OPTIONS.find((o) => o.id === "risks")!;

  return (
    <section className="flowview-hero-banner relative z-30 rounded-3xl border border-[#DBEAFE]/90 px-5 py-9 sm:px-10 sm:py-10">
      {/* Clipped background wrapper so CommandMentionDropdown is never clipped */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/hero-banner-bg.jpg"
          alt=""
          className="h-full w-full object-cover object-center"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 68% 60% at 50% 44%, rgba(255,255,255,0.68) 0%, rgba(255,255,255,0.12) 72%, rgba(255,255,255,0) 100%)",
          }}
        />
      </div>

      <div className="relative z-10 mx-auto flex max-w-[740px] flex-col items-center text-center">
        {/* Subtle brand pill */}
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#DBEAFE] bg-white/80 px-3.5 py-1 text-[11.5px] font-medium text-[#3B5BDB] shadow-[0_1px_2px_rgba(37,99,235,0.06)] backdrop-blur-sm">
          <Sparkles className="h-3 w-3 text-[#6366F1]" />
          <span>FlowView · AI 项目工作台</span>
        </div>

        {/* Crisp centered heading */}
        <h1 className="mt-3.5 text-[25px] leading-[1.25] font-bold tracking-tight text-[#0F172A] sm:text-[31px]">
          {inputMode === "assistant"
            ? "今天想查问或推进哪个项目？"
            : "把零散记录整理成多版本交付稿"}
        </h1>
        <p className="mt-1.5 text-[13px] leading-relaxed text-[#475569]">
          {inputMode === "assistant"
            ? "输入 @ 选项目补充进展、改稿或跨项目对比，输入 / 随时查时间线、备忘录与风险"
            : "粘贴微信沟通、随记或拖入表格，自动按不同收件人分稿并完成发前纠错"}
        </p>

        {/* Live Floating Dual-Mode Command Bar */}
        <div
          ref={commandBoxRef}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handlePickFiles(e.dataTransfer.files);
          }}
          className={cn(
            "flowview-command-shadow relative z-30 mt-5 w-full rounded-2xl p-3 text-left backdrop-blur-md transition-all duration-200 sm:p-3.5",
            isDragging
              ? "border-2 border-dashed border-[#2563EB] bg-[#EFF6FF]/95"
              : "bg-white/95"
          )}
        >
          {/* Active @ Projects & / Command Pills in Assistant Mode */}
          {inputMode === "assistant" &&
          (selectedProjects.length > 0 || activeSlashCmd) ? (
            <div className="mb-2 flex flex-wrap items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/85 px-2.5 py-1.5">
              {activeSlashCmd ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#C7D2FE] bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#4338CA]">
                  <span>{activeSlashCmd.slashDisplay}</span>
                  <button
                    type="button"
                    aria-label="移除指令"
                    onClick={() => setActiveSlashCmd(null)}
                    className="rounded-full opacity-70 hover:opacity-100"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ) : null}

              {selectedProjects.map((proj) => (
                <span
                  key={proj.id}
                  className="inline-flex items-center gap-1 rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#1D4ED8]"
                >
                  <AtSign className="h-3 w-3 opacity-80" />
                  <span className="max-w-[160px] truncate">{proj.name}</span>
                  <button
                    type="button"
                    aria-label={`移除项目 ${proj.name}`}
                    onClick={() => {
                      setSelectedProjectIds((prev) =>
                        prev.filter((id) => id !== proj.id)
                      );
                      setManualSingleIntent(null);
                    }}
                    className="rounded-full opacity-70 hover:opacity-100"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}

              {/* Single project intent selector */}
              {singleTarget ? (
                <div className="ml-auto flex items-center gap-1 text-[10.5px]">
                  <span className="text-[#94A3B8]">动作：</span>
                  {(
                    [
                      { key: "ask", label: "提问" },
                      { key: "append", label: "补充进展" },
                      { key: "edit", label: "直接改稿" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        setManualSingleIntent(opt.key);
                        if (
                          activeSlashCmd?.id === "append" ||
                          activeSlashCmd?.id === "edit"
                        ) {
                          setActiveSlashCmd(null);
                        }
                      }}
                      className={cn(
                        "rounded-full border px-2 py-0.5 font-medium transition-colors",
                        resolvedSingleIntent === opt.key
                          ? "border-[#2563EB] bg-[#2563EB] text-white"
                          : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#BFDBFE] hover:text-[#1D4ED8]"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              ) : selectedProjects.length >= 2 ? (
                <span className="ml-auto text-[10.5px] font-medium text-[#6D28D9]">
                  已关联 {selectedProjects.length} 个项目 · 将联合分析对比
                </span>
              ) : null}
              {/* Single project target version selector when editing */}
              {singleTarget &&
              resolvedSingleIntent === "edit" &&
              singleTarget.versions.length > 1 ? (
                <div className="flex w-full flex-wrap items-center gap-1.5 border-t border-[#E2E8F0]/80 pt-1.5 text-[10.5px]">
                  <span className="shrink-0 font-medium text-[#64748B]">
                    改稿目标版本：
                  </span>
                  {singleTarget.versions.map((ver) => {
                    const isSelected = ver.id === effectiveTargetVersionId;
                    const isAutoMatched =
                      !selectedTargetVersionId &&
                      ver.id === inferredTargetVersionId &&
                      Boolean(prompt.trim());
                    return (
                      <button
                        key={ver.id}
                        type="button"
                        onClick={() => setSelectedTargetVersionId(ver.id)}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium transition-colors",
                          isSelected
                            ? "border-[#2563EB] bg-[#2563EB] text-white shadow-2xs"
                            : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#BFDBFE] hover:text-[#1D4ED8]"
                        )}
                      >
                        <span className="max-w-[140px] truncate">
                          {ver.name}
                        </span>
                        {isAutoMatched ? (
                          <span className="rounded bg-white/25 px-1 text-[9.5px] font-normal">
                            自动匹配
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ) : null}

          {inputMode === "organize" && activeSample ? (
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DBEAFE] bg-[#EFF6FF]/85 px-2.5 py-1.5 text-[11px]">
              <span className="font-medium text-[#1D4ED8]">
                ⚡ 已载入{activeSample.chipLabel}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleFillTrialSample}
                  className="inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:underline"
                >
                  <RefreshCw className="h-2.5 w-2.5" />
                  换一组样例
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPrompt("");
                    setTrialIndex(null);
                  }}
                  aria-label="清空试跑原料"
                  className="text-[#64748B] hover:text-[#0F172A]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : null}

          {/* Textarea inside command bar */}
          <div className="relative">
            <textarea
              ref={textareaRef}
              value={prompt}
              onChange={handleTextareaChange}
              onKeyDown={handleTextareaKeyDown}
              rows={prompt.includes("\n") ? 4 : 2}
              placeholder={
                inputMode === "assistant"
                  ? "输入 @ 选单/多项目（补充、改稿或提问），输入 / 查时间线、备忘录与风险..."
                  : "粘贴聊天记录、需求或发稿要求，也可拖入表格/文档，点击开始整理将自动归纳建项"
              }
              className="min-h-[52px] w-full resize-none border-0 bg-transparent px-1.5 py-1 text-[13.5px] leading-relaxed text-[#0F172A] outline-none placeholder:text-[#94A3B8]"
            />
          </div>

          {/* Selected files preview chips in Organize mode */}
          {inputMode === "organize" && files.length > 0 ? (
            <div className="mt-1.5 flex flex-wrap gap-1.5 px-1">
              {files.map((file, idx) => (
                <span
                  key={`${file.name}-${idx}`}
                  className="inline-flex items-center gap-1 rounded-full border border-[#DBEAFE] bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-medium text-[#1D4ED8]"
                >
                  <FileSpreadsheet className="h-3 w-3" />
                  <span className="max-w-[160px] truncate">{file.name}</span>
                  <button
                    type="button"
                    aria-label={`移除文件 ${file.name}`}
                    onClick={() =>
                      setFiles((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="opacity-70 hover:opacity-100"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          ) : null}

          {/* Anti-hijack project intent router when user pastes existing project update into Organize mode */}
          {organizeMatch ? (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/75 px-3 py-2 text-[11.5px]">
              <div className="flex min-w-0 items-center gap-1.5 text-[#1E3A8A]">
                <GitBranch className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                <span className="truncate">
                  检测到内容关联在跟项目「
                  <strong>{organizeMatch.project.name}</strong>」
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      `/workspace/${organizeMatch.project.id}?appendNote=${encodeURIComponent(prompt.trim())}&autoAnalyze=1`
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
                >
                  作为新进展补充进该项目
                  <ArrowRight className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    router.push(`/workspace/${organizeMatch.project.id}`)
                  }
                  className="rounded-lg border border-[#BFDBFE] bg-white px-2.5 py-1 text-[11px] font-medium text-[#1D4ED8] hover:bg-[#DBEAFE]/50"
                >
                  进入工作台
                </button>
              </div>
            </div>
          ) : null}

          {/* Command Bar Action Toolbar */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-2.5">
            {inputMode === "assistant" ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMenuFilterText("");
                    setTriggerRange(null);
                    setMenuActiveIndex(0);
                    setMenuOpen((prev) =>
                      prev === "mention" ? null : "mention"
                    );
                  }}
                  className={cn(
                    "inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11.5px] font-medium transition-colors",
                    menuOpen === "mention"
                      ? "border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]"
                      : "border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] hover:border-[#BFDBFE] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                  )}
                >
                  <AtSign className="h-3.5 w-3.5 text-[#2563EB]" />
                  选项目
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuFilterText("");
                    setTriggerRange(null);
                    setMenuActiveIndex(0);
                    setMenuOpen((prev) => (prev === "slash" ? null : "slash"));
                  }}
                  className={cn(
                    "inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11.5px] font-medium transition-colors",
                    menuOpen === "slash"
                      ? "border-[#4F46E5] bg-[#EEF2FF] text-[#4338CA]"
                      : "border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] hover:border-[#C7D2FE] hover:bg-[#EEF2FF] hover:text-[#4338CA]"
                  )}
                >
                  <span className="font-mono font-bold text-[#4F46E5]">/</span>
                  全部指令
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(null);
                    setActiveSlashCmd(timelineCmd);
                    void runHubQuery({
                      queryText: "/时间线",
                      command: "timeline",
                      label: "/时间线 · 项目时间线与紧急度",
                    });
                  }}
                  className="hidden h-7 items-center gap-1 rounded-lg border border-transparent bg-[#F8FAFC] px-2 text-[11.5px] font-medium text-[#475569] transition-colors hover:border-[#BFDBFE] hover:bg-[#EFF6FF] hover:text-[#1D4ED8] sm:inline-flex"
                >
                  <CalendarClock className="h-3 w-3 text-[#2563EB]" />
                  时间线
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(null);
                    setActiveSlashCmd(memosCmd);
                    void runHubQuery({
                      queryText: "/备忘录",
                      command: "memos",
                      label: "/备忘录 · 随手记与待办汇总",
                    });
                  }}
                  className="hidden h-7 items-center gap-1 rounded-lg border border-transparent bg-[#F8FAFC] px-2 text-[11.5px] font-medium text-[#475569] transition-colors hover:border-[#FDE68A] hover:bg-[#FFFBEB] hover:text-[#B45309] sm:inline-flex"
                >
                  <StickyNoteIcon className="h-3 w-3 text-[#D97706]" />
                  备忘录
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(null);
                    setActiveSlashCmd(risksCmd);
                    void runHubQuery({
                      queryText: "/待办与风险",
                      command: "risks",
                      label: "/待办与风险 · 全盘发前风险盘点",
                    });
                  }}
                  className="hidden h-7 items-center gap-1 rounded-lg border border-transparent bg-[#F8FAFC] px-2 text-[11.5px] font-medium text-[#475569] transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#DC2626] md:inline-flex"
                >
                  <AlertTriangle className="h-3 w-3 text-[#DC2626]" />
                  待办风险
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".txt,.md,.json,.xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(e) => {
                    handlePickFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-[12px] font-medium text-[#475569] transition-colors hover:border-[#BFDBFE] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                >
                  <Paperclip className="h-3.5 w-3.5" />
                  添加表格 / 文档
                </button>

                <button
                  type="button"
                  onClick={handleFillTrialSample}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#DBEAFE] bg-[#EFF6FF]/80 px-2.5 text-[12px] font-medium text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE]"
                >
                  <Wand2 className="h-3.5 w-3.5 text-[#4F46E5]" />
                  {trialIndex === null ? "填入碎片原料试跑" : "切换试跑原料"}
                </button>
              </div>
            )}

            <button
              type="button"
              disabled={hubLoading}
              onClick={
                inputMode === "assistant"
                  ? handleAssistantSubmit
                  : handleOrganizeSubmit
              }
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#2563EB] to-[#4F46E5] px-4 text-[12.5px] font-semibold text-white shadow-sm transition-all hover:opacity-95 hover:shadow-md active:scale-[0.99] disabled:opacity-65"
            >
              {hubLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : inputMode === "assistant" ? (
                <Send className="h-3.5 w-3.5" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {primaryButtonLabel}
            </button>
          </div>

          {inputMode === "assistant" && menuOpen ? (
            <CommandMentionDropdown
              mode={menuOpen}
              filterText={menuFilterText}
              projects={orderedProjects}
              selectedProjectIds={selectedProjectIds}
              activeIndex={menuActiveIndex}
              onHoverIndex={setMenuActiveIndex}
              onSelectProject={handleSelectProjectFromMenu}
              onSelectSlash={handleSelectSlashFromMenu}
              onClose={() => {
                setMenuOpen(null);
                setTriggerRange(null);
              }}
            />
          ) : null}
        </div>

        {/* Dual-mode Bottom Sliding Pill Switcher */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <GlassSlidingTabs
            value={inputMode}
            onValueChange={(next) => {
              setInputMode(next);
              setMenuOpen(null);
            }}
            variant="crystal"
            size="xs"
            ariaLabel="切换首页输入框功能模式"
            options={[
              {
                value: "assistant",
                label: (
                  <>
                    <MessageSquare className="h-3 w-3 text-[#2563EB]" />
                    <span>全局项目助手 (@ /)</span>
                  </>
                ),
              },
              {
                value: "organize",
                label: (
                  <>
                    <Sparkles className="h-3 w-3 text-[#4F46E5]" />
                    <span>整理新项目</span>
                  </>
                ),
              },
            ]}
          />
        </div>

        {/* Inline Hub Answer Card directly under switcher (only in assistant mode) */}
        {inputMode === "assistant" ? (
          <HomeHubAnswerCard
            loading={hubLoading}
            queryLabel={hubQueryLabel}
            engine={hubEngine}
            result={hubResult}
            onAction={handleHubAction}
            onClose={() => {
              setHubResult(null);
              setHubLoading(false);
            }}
          />
        ) : null}

        {/* 3 delicate starter chips below command bar when no answer card is visible */}
        {inputMode === "organize" || (!hubLoading && !hubResult) ? (
          <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
            {featuredProjectId ? (
              <Link
                href={`/workspace/${featuredProjectId}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/90 bg-white/75 px-3.5 py-1.5 text-[12px] font-medium text-[#1E293B] shadow-[0_1px_2px_rgba(15,23,42,0.04)] backdrop-blur-sm transition-all hover:border-[#BFDBFE] hover:bg-white hover:text-[#2563EB]"
              >
                <Sparkles className="h-3 w-3 text-[#2563EB]" />
                体验标杆：北洄河桥梁巡查
                <ArrowRight className="h-3 w-3 opacity-70" />
              </Link>
            ) : null}

            <button
              type="button"
              onClick={handleFillTrialSample}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/90 bg-white/75 px-3.5 py-1.5 text-[12px] font-medium text-[#334155] shadow-[0_1px_2px_rgba(15,23,42,0.04)] backdrop-blur-sm transition-all hover:border-[#BFDBFE] hover:bg-white hover:text-[#2563EB]"
            >
              <Wand2 className="h-3 w-3 text-[#6366F1]" />
              一键载入真实销售碎片试跑
            </button>

            <button
              type="button"
              onClick={onOpenAllProjects}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/90 bg-white/75 px-3.5 py-1.5 text-[12px] font-medium text-[#334155] shadow-[0_1px_2px_rgba(15,23,42,0.04)] backdrop-blur-sm transition-all hover:border-[#BFDBFE] hover:bg-white hover:text-[#2563EB]"
            >
              <FolderSearch className="h-3 w-3 text-[#64748B]" />
              搜索全部项目
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
