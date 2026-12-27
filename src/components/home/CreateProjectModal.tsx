"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  FileText,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AiStageProgress } from "@/components/ui/ai-stage-progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { getRoleMeta } from "@/lib/domain/role-meta";
import { parseImportedFile, type ParsedImportedFile } from "@/lib/export/parse-excel";
import {
  buildLocalProjectFromDraft,
  extractDraftFieldsLocally,
  isPureProjectTitleInput,
  type PrefillDraftResult,
  type VersionDraftConfig,
} from "@/lib/ai/local-parse-fallback";
import {
  SAMPLE_CREATE_PROJECT_INPUT,
  TRIAL_RAW_FRAGMENT_SAMPLES,
} from "@/data/seed-projects";
import type { AudienceRole, Project } from "@/types/flowview";

interface CreateProjectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (project: Project) => void;
  initialPrompt?: string;
  initialFiles?: File[];
  autoFillSample?: boolean;
}

const VERSION_PRESETS: Record<
  AudienceRole | "custom",
  Omit<VersionDraftConfig, "id">
> = {
  client: {
    name: "客户 / 业主对外版",
    role: "client",
    tags: ["白标脱敏", "禁报价", "防越界承诺"],
    notes: "隐藏敏感身份与报价，未核实的参数与排期不写死。",
  },
  partner: {
    name: "渠道 / 合作方报价版",
    role: "partner",
    tags: ["锁定抬头", "合作专供"],
    notes: "锁定合作方抬头，待确认选配项留空挂起。",
  },
  internal: {
    name: "内部推进与评估版",
    role: "internal",
    tags: ["内部可见", "核价对比"],
    notes: "保留内部核价对比、待核实缺口与潜在延伸商机。",
  },
  custom: {
    name: "自定义版本",
    role: "client",
    tags: ["定制版本"],
    notes: "",
  },
};

function createVersionDraft(
  preset: AudienceRole | "custom"
): VersionDraftConfig {
  const base = VERSION_PRESETS[preset];
  return {
    id: `ver-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: base.name,
    role: base.role,
    tags: [...base.tags],
    notes: base.notes,
  };
}

export function CreateProjectModal({
  open,
  onOpenChange,
  onCreated,
  initialPrompt,
  initialFiles,
  autoFillSample,
}: CreateProjectModalProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [sceneTag, setSceneTag] = useState("");
  const [deadline, setDeadline] = useState("");
  const [rawText, setRawText] = useState("");
  const [versions, setVersions] = useState<VersionDraftConfig[]>([
    createVersionDraft("client"),
    createVersionDraft("partner"),
  ]);
  const [tagInputs, setTagInputs] = useState<Record<string, string>>({});
  const [showExtraFields, setShowExtraFields] = useState(false);
  const [expandedVersionIds, setExpandedVersionIds] = useState<string[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<ParsedImportedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [parseStage, setParseStage] = useState("");
  const [isInducing, setIsInducing] = useState(false);
  const [prefilledBannerNote, setPrefilledBannerNote] = useState<string | null>(
    null
  );

  const intakeReqIdRef = useRef(0);
  const touchedFieldsRef = useRef<
    Set<"name" | "sceneTag" | "deadline" | "versions">
  >(new Set());

  const resetForm = useCallback(() => {
    intakeReqIdRef.current += 1;
    touchedFieldsRef.current.clear();
    setName("");
    setSceneTag("");
    setDeadline("");
    setRawText("");
    setVersions([createVersionDraft("client"), createVersionDraft("partner")]);
    setTagInputs({});
    setShowExtraFields(false);
    setExpandedVersionIds([]);
    setUploadedFiles([]);
    setIsSubmitting(false);
    setIsInducing(false);
    setParseStage("");
    setPrefilledBannerNote(null);
  }, []);

  const toggleVersionExpanded = (id: string) => {
    setExpandedVersionIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddPreset = (preset: AudienceRole | "custom") => {
    touchedFieldsRef.current.add("versions");
    const next = createVersionDraft(preset);
    setVersions((prev) => [...prev, next]);
    if (preset === "custom") {
      setExpandedVersionIds((prev) => [...prev, next.id]);
    }
  };

  const handleUpdateVersion = (
    id: string,
    patch: Partial<VersionDraftConfig>
  ) => {
    touchedFieldsRef.current.add("versions");
    setVersions((prev) =>
      prev.map((v) => (v.id === id ? { ...v, ...patch } : v))
    );
  };

  const handleRemoveVersion = (id: string) => {
    if (versions.length <= 1) {
      toast.warning("至少需要保留 1 个受众版本");
      return;
    }
    touchedFieldsRef.current.add("versions");
    setVersions((prev) => prev.filter((v) => v.id !== id));
  };

  const handleAddTag = (versionId: string) => {
    const raw = (tagInputs[versionId] ?? "").trim();
    if (!raw) return;
    touchedFieldsRef.current.add("versions");
    setVersions((prev) =>
      prev.map((v) =>
        v.id === versionId && !v.tags.includes(raw)
          ? { ...v, tags: [...v.tags, raw] }
          : v
      )
    );
    setTagInputs((prev) => ({ ...prev, [versionId]: "" }));
  };

  const handleRemoveTag = (versionId: string, tag: string) => {
    touchedFieldsRef.current.add("versions");
    setVersions((prev) =>
      prev.map((v) =>
        v.id === versionId
          ? { ...v, tags: v.tags.filter((t) => t !== tag) }
          : v
      )
    );
  };

  const handleFillSample = () => {
    setName(SAMPLE_CREATE_PROJECT_INPUT.name);
    setSceneTag(SAMPLE_CREATE_PROJECT_INPUT.sceneTag);
    setDeadline(SAMPLE_CREATE_PROJECT_INPUT.deadline);
    setRawText(SAMPLE_CREATE_PROJECT_INPUT.rawText);
    setVersions(
      SAMPLE_CREATE_PROJECT_INPUT.versions.map((v, idx) => ({
        id: `ver-sample-${idx}-${Date.now().toString(36)}`,
        name: v.name,
        role: v.role,
        tags: [...v.tags],
        notes: v.notes,
      }))
    );
    setShowExtraFields(true);
    setExpandedVersionIds([]);
    setPrefilledBannerNote(
      "已填入测试样例，核对后即可直接生成草稿。"
    );
    toast.success("已填入测试样例，可直接点击「生成项目草稿」");
  };

  const processFiles = useCallback(
    async (
      fileList: FileList | File[] | null,
      opts?: { replace?: boolean; silent?: boolean }
    ): Promise<ParsedImportedFile[]> => {
      const arr = fileList ? Array.from(fileList) : [];
      if (arr.length === 0) return [];
      setIsParsingFile(true);
      try {
        const parsed: ParsedImportedFile[] = [];
        for (const file of arr) {
          const lower = file.name.toLowerCase();
          const supported =
            lower.endsWith(".txt") ||
            lower.endsWith(".md") ||
            lower.endsWith(".json") ||
            lower.endsWith(".xlsx") ||
            lower.endsWith(".xls") ||
            lower.endsWith(".csv");
          if (!supported) {
            if (!opts?.silent) {
              toast.warning(`跳过不支持的文件格式：${file.name}`);
            }
            continue;
          }
          const item = await parseImportedFile(file);
          parsed.push(item);
        }
        if (parsed.length > 0) {
          setUploadedFiles((prev) =>
            opts?.replace ? parsed : [...prev, ...parsed]
          );
          if (!opts?.silent) {
            toast.success(`成功解析 ${parsed.length} 个附件`);
          }
        }
        return parsed;
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "附件解析失败，请检查文件格式"
        );
        return [];
      } finally {
        setIsParsingFile(false);
      }
    },
    []
  );

  const applyPrefillDraft = useCallback(
    (draft: PrefillDraftResult, respectTouched: boolean) => {
      const touched = touchedFieldsRef.current;
      if (!respectTouched || !touched.has("name")) {
        if (draft.name.trim()) setName(draft.name.trim());
      }
      if (!respectTouched || !touched.has("sceneTag")) {
        setSceneTag(draft.sceneTag.trim());
      }
      if (!respectTouched || !touched.has("deadline")) {
        setDeadline(draft.deadline.trim());
      }
      if (draft.sceneTag.trim() || draft.deadline.trim()) {
        setShowExtraFields(true);
      }
      if (
        (!respectTouched || !touched.has("versions")) &&
        draft.versions.length > 0
      ) {
        setVersions(draft.versions);
        setExpandedVersionIds([]);
      }
    },
    []
  );

  const runSmartPrefill = useCallback(
    async (
      sourceText: string,
      files: ParsedImportedFile[],
      opts?: { forceOverwrite?: boolean }
    ) => {
      const reqId = ++intakeReqIdRef.current;
      const forceOverwrite = Boolean(opts?.forceOverwrite);
      const fileMaterials = files.map((f) => ({
        fileName: f.fileName,
        fileType: f.fileType,
        textSummary: f.textSummary,
      }));

      // Immediate zero-latency local draft induction
      const localDraft = extractDraftFieldsLocally(sourceText, fileMaterials);
      applyPrefillDraft(localDraft, !forceOverwrite);

      setIsInducing(true);
      setPrefilledBannerNote("正在结合输入内容与附件智能归纳表单...");

      try {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 25000);
        const res = await fetch("/api/ai/parse", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "prefill",
            rawText: sourceText,
            fileMaterials,
          }),
          signal: controller.signal,
        });
        window.clearTimeout(timer);

        if (intakeReqIdRef.current !== reqId) return;
        const data = (await res.json()) as {
          engine?: "deepseek" | "local_fallback";
          draft?: PrefillDraftResult;
        };
        if (data.draft) {
          applyPrefillDraft(data.draft, !forceOverwrite);
          setPrefilledBannerNote(
            data.engine === "deepseek"
              ? "已结合内容与附件由 AI 自动归纳表单，核对后即可生成草稿。"
              : "已结合内容与附件自动归纳表单，核对后即可生成草稿。"
          );
          if (forceOverwrite) {
            toast.success(
              data.engine === "deepseek"
                ? "AI 已重新归纳表单字段"
                : "已按本地规则重新归纳表单字段"
            );
          }
        } else {
          setPrefilledBannerNote(
            "已结合内容与附件自动归纳表单，核对后即可生成草稿。"
          );
        }
      } catch {
        if (intakeReqIdRef.current !== reqId) return;
        setPrefilledBannerNote(
          "已结合内容与附件自动归纳表单，核对后即可生成草稿。"
        );
      } finally {
        if (intakeReqIdRef.current === reqId) {
          setIsInducing(false);
        }
      }
    },
    [applyPrefillDraft]
  );

  const appliedInitRef = useRef(false);
  useEffect(() => {
    if (!open) {
      appliedInitRef.current = false;
      intakeReqIdRef.current += 1;
      setIsInducing(false);
      return;
    }
    if (appliedInitRef.current) return;
    appliedInitRef.current = true;

    // Always clear previous modal state before applying new intake payload
    resetForm();

    if (autoFillSample) {
      setName(SAMPLE_CREATE_PROJECT_INPUT.name);
      setSceneTag(SAMPLE_CREATE_PROJECT_INPUT.sceneTag);
      setDeadline(SAMPLE_CREATE_PROJECT_INPUT.deadline);
      setRawText(SAMPLE_CREATE_PROJECT_INPUT.rawText);
      setVersions(
        SAMPLE_CREATE_PROJECT_INPUT.versions.map((v, idx) => ({
          id: `ver-sample-${idx}-${Date.now().toString(36)}`,
          name: v.name,
          role: v.role,
          tags: [...v.tags],
          notes: v.notes,
        }))
      );
      setShowExtraFields(true);
      setExpandedVersionIds([]);
      setPrefilledBannerNote(
        "已预填测试样例与受众版本，核对后即可直接生成草稿。"
      );
      return;
    }

    const trimmed = initialPrompt?.trim() ?? "";
    const hasInitFiles = Boolean(initialFiles && initialFiles.length > 0);
    if (!trimmed && !hasInitFiles) {
      return;
    }

    // Exact match with built-in trial raw fragment sample (when no extra files attached)
    if (!hasInitFiles && trimmed) {
      const matchedSample = TRIAL_RAW_FRAGMENT_SAMPLES.find(
        (s) => s.rawText.trim() === trimmed
      );
      if (matchedSample) {
        setName(matchedSample.name);
        setSceneTag(matchedSample.sceneTag);
        setDeadline(matchedSample.deadline);
        setRawText(matchedSample.rawText);
        setVersions(
          matchedSample.versions.map((v, idx) => ({
            id: `ver-trial-${idx}-${Date.now().toString(36)}`,
            name: v.name,
            role: v.role,
            tags: [...v.tags],
            notes: v.notes,
          }))
        );
        setShowExtraFields(true);
        setExpandedVersionIds([]);
        setPrefilledBannerNote(
          "已预填基本信息与受众版本，核对后即可直接生成草稿。"
        );
        return;
      }
    }

    // Pure project title input with no files -> populate only name
    if (isPureProjectTitleInput(trimmed, hasInitFiles)) {
      setName(trimmed);
      setPrefilledBannerNote(
        "已带入项目名称，可补充原始素材或直接生成草稿。"
      );
      return;
    }

    // Zero-loss archive: keep full prompt in rawText + parse files -> local prefill + non-blocking AI prefill
    if (trimmed) {
      setRawText(trimmed);
    }

    const runIntake = async () => {
      const parsedFiles = hasInitFiles
        ? await processFiles(initialFiles!, { replace: true, silent: true })
        : [];
      if (!trimmed && parsedFiles.length === 0) return;
      await runSmartPrefill(trimmed, parsedFiles, { forceOverwrite: false });
    };

    void runIntake();
  }, [
    open,
    autoFillSample,
    initialPrompt,
    initialFiles,
    processFiles,
    resetForm,
    runSmartPrefill,
  ]);

  const handleSubmit = async () => {
    if (!name.trim()) {
      toast.error("请输入项目名称");
      return;
    }
    if (versions.length === 0) {
      toast.error("请至少配置一个受众版本");
      return;
    }

    setIsSubmitting(true);
    setParseStage("正在整理版本规则与原始物料...");

    const payload = {
      mode: "create" as const,
      name: name.trim(),
      sceneTag: sceneTag.trim(),
      deadline: deadline.trim(),
      rawText: rawText.trim(),
      versions,
      tables: uploadedFiles
        .map((f) => f.tableData)
        .filter((t): t is NonNullable<typeof t> => Boolean(t)),
      fileMaterials: uploadedFiles.map((f) => ({
        fileName: f.fileName,
        fileType: f.fileType,
        textSummary: f.textSummary,
      })),
    };

    let createdProject: Project | null = null;
    let engineLabel = "本地规则引擎";

    try {
      setParseStage("正在调用 DeepSeek Flash 自动解析...");
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 50000);
      const res = await fetch("/api/ai/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      window.clearTimeout(timer);

      const data = (await res.json()) as {
        project?: Project;
        engine?: "deepseek" | "local_fallback";
        error?: string;
        rateLimited?: boolean;
      };
      if (data.rateLimited && data.error) {
        toast.warning(data.error);
      }
      if (data.project) {
        createdProject = data.project;
        engineLabel =
          data.engine === "deepseek"
            ? "DeepSeek Flash 实时推理"
            : "本地规则引擎兜底";
      }
    } catch {
      // 网络异常或超时平滑降级至本地确定性解析
    }

    if (!createdProject) {
      setParseStage("正在执行本地结构化解析与规则提取...");
      createdProject = buildLocalProjectFromDraft({
        name: payload.name,
        sceneTag: payload.sceneTag,
        deadline: payload.deadline,
        rawText: payload.rawText,
        versions: payload.versions,
        tables: payload.tables,
        fileMaterials: payload.fileMaterials,
      });
    }

    onCreated(createdProject);
    toast.success(`项目已创建（${engineLabel}），正在进入工作页`);
    onOpenChange(false);
    resetForm();
    router.push(`/workspace/${createdProject.id}`);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isSubmitting) onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden bg-white p-0 sm:max-w-[640px]">
        <DialogHeader className="flex flex-row items-center justify-between gap-3 border-b border-[#F1F5F9] px-6 pt-5 pb-3.5 pr-12">
          <DialogTitle className="flex items-center gap-2 text-[16px] font-semibold text-[#0F172A]">
            <Sparkles className="h-4 w-4 text-[#2563EB]" />
            新建项目
          </DialogTitle>
          <DialogDescription className="sr-only">
            填写项目名称、配置收件人版本并导入原始素材，生成多版本交付草稿。
          </DialogDescription>
          <button
            type="button"
            onClick={handleFillSample}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#DBEAFE] bg-[#EFF6FF] px-3 py-1 text-[11.5px] font-medium text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE]"
          >
            <Sparkles className="h-3 w-3" />
            填入测试样例
          </button>
        </DialogHeader>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {prefilledBannerNote ? (
            <div className="flex items-center gap-2 rounded-xl border border-[#DBEAFE] bg-[#EFF6FF]/80 px-3.5 py-2 text-[12px] text-[#1E40AF]">
              {isInducing ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#2563EB]" />
              ) : null}
              <span>{prefilledBannerNote}</span>
            </div>
          ) : null}

          {/* Block 1: Project Name + Progressive Extra Fields */}
          <div className="space-y-2.5">
            <label className="block text-[13px] font-semibold text-[#0F172A]">
              项目名称 <span className="text-[#DC2626]">*</span>
            </label>
            <Input
              value={name}
              onChange={(e) => {
                touchedFieldsRef.current.add("name");
                setName(e.target.value);
              }}
              placeholder="输入项目名称"
              className="h-10 rounded-xl border-[#CBD5E1] bg-white px-3.5 text-[14px] text-[#0F172A] placeholder:text-[#94A3B8] md:text-[14px]"
            />

            {!showExtraFields ? (
              <button
                type="button"
                onClick={() => setShowExtraFields(true)}
                className="inline-flex items-center gap-1 text-[12px] font-medium text-[#64748B] transition-colors hover:text-[#2563EB]"
              >
                <Plus className="h-3.5 w-3.5" />
                补充场景标签、交付截止时间
              </button>
            ) : (
              <div className="space-y-2 pt-1">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[12px] font-medium text-[#475569]">
                      场景标签
                    </label>
                    <Input
                      value={sceneTag}
                      onChange={(e) => {
                        touchedFieldsRef.current.add("sceneTag");
                        setSceneTag(e.target.value);
                      }}
                      placeholder="如：软件交付 / 设备渠道"
                      className="h-9 rounded-lg border-[#CBD5E1] bg-white px-3 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] md:text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[12px] font-medium text-[#475569]">
                      交付截止
                    </label>
                    <Input
                      value={deadline}
                      onChange={(e) => {
                        touchedFieldsRef.current.add("deadline");
                        setDeadline(e.target.value);
                      }}
                      placeholder="如：周五 18:00 前"
                      className="h-9 rounded-lg border-[#CBD5E1] bg-white px-3 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] md:text-[13px]"
                    />
                  </div>
                </div>
                {!sceneTag.trim() && !deadline.trim() ? (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setShowExtraFields(false)}
                      className="text-[11.5px] text-[#64748B] hover:text-[#0F172A]"
                    >
                      收起
                    </button>
                  </div>
                ) : null}
              </div>
            )}
          </div>

          {/* Block 2: Audience Versions (Compact Single-Row Cards with Expandable Rules) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-[13px] font-semibold text-[#0F172A]">
                  准备发给谁
                </h3>
                <span className="tabular-nums-sans inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F1F5F9] px-1.5 text-[11px] font-semibold text-[#475569]">
                  {versions.length}
                </span>
              </div>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[12px] font-medium text-[#334155] transition-colors hover:border-[#93C5FD] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    添加版本
                    <ChevronDown className="h-3 w-3 opacity-70" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-[210px] border-[#E2E8F0] bg-white p-1 shadow-lg"
                >
                  <DropdownMenuItem
                    onClick={() => handleAddPreset("client")}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-[12.5px] text-[#0F172A]"
                  >
                    <span className="h-2 w-2 rounded-full bg-[#0284C7]" />
                    客户 / 业主对外版
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => handleAddPreset("partner")}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-[12.5px] text-[#0F172A]"
                  >
                    <span className="h-2 w-2 rounded-full bg-[#D97706]" />
                    渠道 / 合作方报价版
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => handleAddPreset("internal")}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-[12.5px] text-[#0F172A]"
                  >
                    <span className="h-2 w-2 rounded-full bg-[#7C3AED]" />
                    内部推进与评估版
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => handleAddPreset("custom")}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-[12.5px] text-[#0F172A]"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#64748B]" />
                    自定义版本
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="space-y-2">
              {versions.map((ver) => {
                const meta = getRoleMeta(ver.role);
                const isExpanded = expandedVersionIds.includes(ver.id);
                const tagSummary = ver.tags.slice(0, 2).join(" · ");

                return (
                  <div
                    key={ver.id}
                    className={cn(
                      "overflow-hidden rounded-xl border bg-white transition-colors",
                      isExpanded ? "border-[#BFDBFE]" : "border-[#E2E8F0]"
                    )}
                  >
                    <div className="flex items-center gap-2.5 px-3.5 py-2.5">
                      <span
                        className={cn(
                          "h-2.5 w-2.5 shrink-0 rounded-full",
                          meta.dotColor
                        )}
                      />
                      <input
                        value={ver.name}
                        onChange={(e) =>
                          handleUpdateVersion(ver.id, { name: e.target.value })
                        }
                        placeholder="输入版本名称"
                        aria-label="版本名称"
                        className="min-w-0 flex-1 bg-transparent text-[13.5px] font-medium text-[#0F172A] outline-none placeholder:text-[#94A3B8] focus:rounded focus:bg-[#F8FAFC] focus:px-1.5"
                      />
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium",
                          meta.bgColor,
                          meta.textColor
                        )}
                      >
                        {meta.shortLabel}
                      </span>
                      {tagSummary ? (
                        <span className="hidden max-w-[140px] truncate text-[11.5px] text-[#64748B] sm:inline-block">
                          {tagSummary}
                        </span>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => toggleVersionExpanded(ver.id)}
                        className={cn(
                          "inline-flex shrink-0 items-center gap-0.5 rounded-md px-2 py-1 text-[11.5px] font-medium transition-colors",
                          isExpanded
                            ? "bg-[#EFF6FF] text-[#1D4ED8]"
                            : "text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                        )}
                      >
                        规则
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={versions.length <= 1}
                        onClick={() => handleRemoveVersion(ver.id)}
                        aria-label="删除版本"
                        className="shrink-0 rounded-md p-1 text-[#94A3B8] transition-colors hover:bg-[#FEF2F2] hover:text-[#DC2626] disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {isExpanded ? (
                      <div className="space-y-3 rounded-b-xl border-t border-[#F1F5F9] bg-[#F8FAFC]/80 px-3.5 py-3">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <label className="text-[12px] font-medium text-[#475569]">
                            收件人角色
                          </label>
                          <Select
                            value={ver.role}
                            onValueChange={(value) =>
                              handleUpdateVersion(ver.id, {
                                role: value as AudienceRole,
                              })
                            }
                          >
                            <SelectTrigger className="h-9 w-[150px] bg-white text-[13px] md:text-[13px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="client">客户对外</SelectItem>
                              <SelectItem value="partner">合作报价</SelectItem>
                              <SelectItem value="internal">内部推进</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-1">
                          <label className="block text-[12px] font-medium text-[#475569]">
                            发前注意事项
                          </label>
                          <Textarea
                            value={ver.notes}
                            onChange={(e) =>
                              handleUpdateVersion(ver.id, {
                                notes: e.target.value,
                              })
                            }
                            rows={2}
                            placeholder="补充本版本的禁忌或格式要求"
                            className="min-h-[68px] resize-none bg-white text-[13px] leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8] md:text-[13px]"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-[12px] font-medium text-[#475569]">
                            检查标签
                          </label>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {ver.tags.map((tag) => (
                              <span
                                key={tag}
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium",
                                  meta.bgColor,
                                  meta.textColor,
                                  meta.borderColor
                                )}
                              >
                                {tag}
                                <button
                                  type="button"
                                  onClick={() => handleRemoveTag(ver.id, tag)}
                                  aria-label={`移除标签 ${tag}`}
                                  className="rounded-full opacity-70 hover:opacity-100"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </span>
                            ))}
                            <input
                              value={tagInputs[ver.id] ?? ""}
                              onChange={(e) =>
                                setTagInputs((prev) => ({
                                  ...prev,
                                  [ver.id]: e.target.value,
                                }))
                              }
                              onKeyDown={(e) => {
                                if (
                                  e.key === "Enter" &&
                                  !e.nativeEvent.isComposing
                                ) {
                                  e.preventDefault();
                                  handleAddTag(ver.id);
                                }
                              }}
                              placeholder="输入标签回车"
                              className="h-7 w-[140px] rounded-full border border-dashed border-[#CBD5E1] bg-white px-2.5 text-[12px] text-[#334155] outline-none placeholder:text-[#94A3B8] focus:border-[#2563EB]"
                            />
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Block 3: Unified Material Input Card (Paste + Drag + Upload) */}
          <div className="space-y-2.5">
            <h3 className="text-[13px] font-semibold text-[#0F172A]">
              原始素材
            </h3>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                void processFiles(e.dataTransfer.files);
              }}
              className={cn(
                "rounded-xl border bg-white transition-all focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]/15",
                isDragging
                  ? "border-dashed border-[#2563EB] bg-[#EFF6FF]/60"
                  : "border-[#CBD5E1]"
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".txt,.md,.json,.xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => {
                  void processFiles(e.target.files);
                  e.target.value = "";
                }}
              />

              <textarea
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                rows={4}
                placeholder="粘贴聊天记录、会议纪要或项目说明，也可直接拖入表格 / 文档"
                className="min-h-[112px] w-full resize-none bg-transparent px-3.5 pt-3 pb-2 text-[13.5px] leading-relaxed text-[#0F172A] outline-none placeholder:text-[#94A3B8]"
              />

              {uploadedFiles.length > 0 ? (
                <div className="flex flex-wrap gap-2 px-3.5 pb-2.5">
                  {uploadedFiles.map((file) => (
                    <div
                      key={file.id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[12px] text-[#334155]"
                    >
                      {file.fileType === "excel" ? (
                        <FileSpreadsheet className="h-3.5 w-3.5 text-[#059669]" />
                      ) : (
                        <FileText className="h-3.5 w-3.5 text-[#2563EB]" />
                      )}
                      <span className="max-w-[200px] truncate font-medium">
                        {file.fileName}
                      </span>
                      {file.fileType === "excel" ? (
                        <span className="tabular-nums-sans rounded bg-[#ECFDF5] px-1.5 py-0.5 text-[10.5px] font-medium text-[#059669]">
                          {file.colCount}列×{file.rowCount}行
                        </span>
                      ) : null}
                      <button
                        type="button"
                        aria-label={`移除附件 ${file.fileName}`}
                        onClick={() =>
                          setUploadedFiles((prev) =>
                            prev.filter((item) => item.id !== file.id)
                          )
                        }
                        className="text-[#94A3B8] hover:text-[#DC2626]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-b-xl border-t border-[#F1F5F9] bg-[#F8FAFC]/70 px-3.5 py-2">
                <span className="text-[11.5px] text-[#64748B]">
                  支持 .xlsx / .csv / .txt / .md
                </span>
                <div className="flex items-center gap-2">
                  {rawText.trim().length >= 8 || uploadedFiles.length > 0 ? (
                    <button
                      type="button"
                      disabled={isInducing || isParsingFile}
                      onClick={() =>
                        void runSmartPrefill(rawText, uploadedFiles, {
                          forceOverwrite: true,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-[#DBEAFE] bg-[#EFF6FF] px-2.5 py-1 text-[12px] font-medium text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE] disabled:opacity-60"
                    >
                      {isInducing ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" />
                      )}
                      {isInducing ? "归纳中..." : "AI 归纳填表"}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[12px] font-medium text-[#334155] transition-colors hover:border-[#93C5FD] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                  >
                    {isParsingFile ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2563EB]" />
                    ) : (
                      <UploadCloud className="h-3.5 w-3.5 text-[#64748B]" />
                    )}
                    上传附件
                  </button>
                </div>
              </div>
            </div>
          </div>

          <AiStageProgress
            active={isSubmitting}
            stages={[
              "梳理受众版本权限边界与红线规则...",
              "调用 DeepSeek Flash 分视角归纳起草...",
              "执行首轮本地发前检查与待办提取...",
            ]}
          />
        </div>

        <DialogFooter className="items-center justify-between gap-3 border-t border-[#F1F5F9] bg-white px-6 py-3.5 sm:justify-between">
          <div className="text-[12px] text-[#64748B]">
            {isSubmitting ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-[#2563EB]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {parseStage}
              </span>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
              className="h-9 rounded-lg text-[13px]"
            >
              取消
            </Button>
            <Button
              type="button"
              disabled={isSubmitting}
              onClick={() => void handleSubmit()}
              className="h-9 gap-1.5 rounded-lg bg-[#2563EB] px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8]"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              生成项目草稿
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
