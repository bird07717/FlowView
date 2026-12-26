"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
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
import { getRoleMeta } from "@/lib/role-meta";
import { parseImportedFile, type ParsedImportedFile } from "@/lib/parse-excel";
import {
  buildLocalProjectFromDraft,
  type VersionDraftConfig,
} from "@/lib/local-parse-fallback";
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
    tags: ["白标脱敏", "禁越界承诺", "禁底价"],
    notes:
      "严禁泄露敏感品牌身份、内部底价或客户拒绝的宣传介绍；凡未核实的技术指标、兼容范围与交付排期不得写死绝对承诺。",
  },
  partner: {
    name: "渠道 / 合作方报价版",
    role: "partner",
    tags: ["锁定抬头", "渠道专供"],
    notes: "抬头须锁定为合作单位名称，待确认选配项显式留空挂起，不与最终客户版本混发。",
  },
  internal: {
    name: "内部推进与评估版",
    role: "internal",
    tags: ["核价Diff", "商机拆分", "内部可见"],
    notes: "仅限内部使用，重点汇总预期/核价差异、待研发核实缺口与潜在延伸商机。",
  },
  custom: {
    name: "自定义版本",
    role: "client",
    tags: ["定制受众"],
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
  const [uploadedFiles, setUploadedFiles] = useState<ParsedImportedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [parseStage, setParseStage] = useState("");
  const [prefilledBannerNote, setPrefilledBannerNote] = useState<string | null>(
    null
  );

  const resetForm = () => {
    setName("");
    setSceneTag("");
    setDeadline("");
    setRawText("");
    setVersions([createVersionDraft("client"), createVersionDraft("partner")]);
    setTagInputs({});
    setUploadedFiles([]);
    setIsSubmitting(false);
    setParseStage("");
    setPrefilledBannerNote(null);
  };

  const handleAddPreset = (preset: AudienceRole | "custom") => {
    setVersions((prev) => [...prev, createVersionDraft(preset)]);
  };

  const handleUpdateVersion = (
    id: string,
    patch: Partial<VersionDraftConfig>
  ) => {
    setVersions((prev) =>
      prev.map((v) => (v.id === id ? { ...v, ...patch } : v))
    );
  };

  const handleRemoveVersion = (id: string) => {
    if (versions.length <= 1) {
      toast.warning("至少需要保留 1 个受众版本");
      return;
    }
    setVersions((prev) => prev.filter((v) => v.id !== id));
  };

  const handleAddTag = (versionId: string) => {
    const raw = (tagInputs[versionId] ?? "").trim();
    if (!raw) return;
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
    setVersions([
      {
        id: `ver-sample-client-${Date.now().toString(36)}`,
        name: "业主复核白标版 · 赵主任",
        role: "client",
        tags: ["白标脱敏", "禁报价", "需标样例"],
        notes:
          "发给澄浦港务赵主任：严禁出现沧汀公司名与 9.5 万服务打包价；标题须标注“复检样例”；注意宽表横向 A4 打印避免裁切最右列。",
      },
      {
        id: `ver-sample-partner-${Date.now().toString(36)}`,
        name: "渠道设备报价版 · 王工",
        role: "partner",
        tags: ["锁定抬头", "渠道专供"],
        notes: "抬头锁定为“远航港工服务有限公司”，单独呈现 S2 标准包渠道价，强流悬停与 3B 桩水深待确认项勿瞎编。",
      },
    ]);
    toast.success("已填入测试样例物料，可直接点击「开始 AI 解析」");
  };

  const processFiles = useCallback(async (fileList: FileList | File[] | null) => {
    const arr = fileList ? Array.from(fileList) : [];
    if (arr.length === 0) return;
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
          toast.warning(`跳过不支持的文件格式：${file.name}`);
          continue;
        }
        const item = await parseImportedFile(file);
        parsed.push(item);
      }
      if (parsed.length > 0) {
        setUploadedFiles((prev) => [...prev, ...parsed]);
        toast.success(`成功解析 ${parsed.length} 个附件`);
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "附件解析失败，请检查文件格式"
      );
    } finally {
      setIsParsingFile(false);
    }
  }, []);

  const appliedInitRef = useRef(false);
  useEffect(() => {
    if (!open) {
      appliedInitRef.current = false;
      return;
    }
    if (appliedInitRef.current) return;
    appliedInitRef.current = true;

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
      setPrefilledBannerNote(
        "已填入测试样例物料与受众配置，请核对或按需调整下方表单后点击「开始 AI 解析」。"
      );
      return;
    }

    if (
      !initialPrompt?.trim() &&
      (!initialFiles || initialFiles.length === 0)
    ) {
      resetForm();
      return;
    }

    if (initialPrompt && initialPrompt.trim()) {
      const trimmed = initialPrompt.trim();

      // 1. Check if it matches one of the built-in trial raw fragment samples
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
        setPrefilledBannerNote(
          "已根据首页试跑碎片原料为您预填项目基本信息与各收件人版本草稿，请核对配置后点击「开始 AI 解析」。"
        );
      } else {
        const isShortTitle = !trimmed.includes("\n") && trimmed.length <= 32;
        if (isShortTitle) {
          setName(trimmed);
        } else {
          // Smartly extract explicit "项目：xxx" line or first meaningful non-section-header line
          const explicitProjectLine = trimmed.match(
            /(?:项目名称|项目)[：:\s]+([^\r\n]{3,36})/
          );
          const meaningfulLine = trimmed
            .split(/\r?\n/)
            .map((l) => l.trim())
            .find(
              (l) =>
                l.length >= 4 &&
                !/^[【\[].*[】\]]$/.test(l) &&
                !/^(原跟进记录|线索背景|手机随记|沟通记录)/.test(l)
            );
          const guessedName = (
            explicitProjectLine?.[1]?.trim() ||
            meaningfulLine?.replace(/^[•\-*\d.\s]+/, "").slice(0, 26) ||
            "新建跟进项目"
          ).trim();

          setName(guessedName);
          setRawText(trimmed);

          const deadlineMatch = trimmed.match(
            /((?:本周|下周|明天|后天|周[一二三四五六日天]|\d+月\d+日)[^，。；\r\n]{0,16}前)/
          );
          if (deadlineMatch?.[1]) {
            setDeadline(deadlineMatch[1]);
          }

          const hasPartner = /代理|渠道|抬头开|单独发我|单独报/.test(trimmed);
          setVersions(
            hasPartner
              ? [
                  createVersionDraft("client"),
                  createVersionDraft("partner"),
                  createVersionDraft("internal"),
                ]
              : [createVersionDraft("client"), createVersionDraft("internal")]
          );
          setPrefilledBannerNote(
            "已将首页输入的原始物料带入表单并初步预填版本结构，请核对或补充注意事项后点击「开始 AI 解析」。"
          );
        }
      }
    }

    if (initialFiles && initialFiles.length > 0) {
      void processFiles(initialFiles);
    }
  }, [open, autoFillSample, initialPrompt, initialFiles, processFiles]);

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
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-[700px]">
        <DialogHeader className="border-b border-[#E2E8F0] px-6 pt-5 pb-4">
          <DialogTitle className="flex items-center gap-2 text-[17px] font-semibold text-[#0F172A]">
            <Sparkles className="h-4.5 w-4.5 text-[#2563EB]" />
            新建项目并配置收件人版本
          </DialogTitle>
          <DialogDescription className="text-[12px] text-[#64748B]">
            设定受众版本与注意事项（直接转化为 AI 审校红线），再粘贴聊天记录或拖入 Excel 表格自动建项。
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {prefilledBannerNote ? (
            <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-3.5 py-2.5 text-[12px] leading-relaxed text-[#1E40AF]">
              ✨ {prefilledBannerNote}
            </div>
          ) : null}

          {/* Step 1: Basic Info */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[13px] font-semibold text-[#0F172A]">
                1. 项目基本信息
              </h3>
              <span className="text-[11px] text-[#64748B]">带 * 为必填</span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[12px] font-medium text-[#334155]">
                  项目名称 <span className="text-[#DC2626]">*</span>
                </label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="例如：星河制造产线 AI 质检部署 / 某设备渠道报价项目"
                  className="h-9 text-[13px]"
                />
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#334155]">
                  业务场景标签（可选）
                </label>
                <Input
                  value={sceneTag}
                  onChange={(e) => setSceneTag(e.target.value)}
                  placeholder="例如：工业软件 · 直客交付 / 智能硬件 · 渠道"
                  className="h-9 text-[13px]"
                />
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#334155]">
                  交付死线提醒（可选）
                </label>
                <Input
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  placeholder="例如：下周三 18:00 前发业主"
                  className="h-9 text-[13px]"
                />
              </div>
            </div>
          </div>

          {/* Step 2: Versions & Rules */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[13px] font-semibold text-[#0F172A]">
                2. 受众版本与红线注意事项 ({versions.length})
              </h3>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleAddPreset("client")}
                  className="inline-flex items-center gap-1 rounded-full border border-[#BAE6FD] bg-[#E0F2FE] px-2.5 py-0.5 text-[11px] font-medium text-[#0284C7] hover:bg-[#BAE6FD]/60"
                >
                  <Plus className="h-3 w-3" /> 业主白标版
                </button>
                <button
                  type="button"
                  onClick={() => handleAddPreset("partner")}
                  className="inline-flex items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-medium text-[#B45309] hover:bg-[#FDE68A]/60"
                >
                  <Plus className="h-3 w-3" /> 渠道报价版
                </button>
                <button
                  type="button"
                  onClick={() => handleAddPreset("internal")}
                  className="inline-flex items-center gap-1 rounded-full border border-[#DDD6FE] bg-[#EDE9FE] px-2.5 py-0.5 text-[11px] font-medium text-[#7C3AED] hover:bg-[#DDD6FE]/60"
                >
                  <Plus className="h-3 w-3" /> 内部推进版
                </button>
                <button
                  type="button"
                  onClick={() => handleAddPreset("custom")}
                  className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-medium text-[#475569] hover:bg-[#E2E8F0]"
                >
                  <Plus className="h-3 w-3" /> 自定义
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {versions.map((ver, index) => {
                const meta = getRoleMeta(ver.role);
                return (
                  <div
                    key={ver.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "h-2 w-2 shrink-0 rounded-full",
                          meta.dotColor
                        )}
                      />
                      <span className="text-[11px] font-medium text-[#64748B]">
                        版本 {index + 1}
                      </span>
                      <Input
                        value={ver.name}
                        onChange={(e) =>
                          handleUpdateVersion(ver.id, { name: e.target.value })
                        }
                        placeholder="版本名称"
                        className="h-8 min-w-[160px] flex-1 bg-white text-[13px] font-medium"
                      />
                      <Select
                        value={ver.role}
                        onValueChange={(value) =>
                          handleUpdateVersion(ver.id, {
                            role: value as AudienceRole,
                          })
                        }
                      >
                        <SelectTrigger className="h-8 w-[124px] bg-white text-[12px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="client">业主白标</SelectItem>
                          <SelectItem value="partner">渠道报价</SelectItem>
                          <SelectItem value="internal">内部推进</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => handleRemoveVersion(ver.id)}
                        className="text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                        aria-label="删除版本"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>

                    {/* Tags */}
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      {ver.tags.map((tag) => (
                        <span
                          key={tag}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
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
                            <X className="h-2.5 w-2.5" />
                          </button>
                        </span>
                      ))}
                      <Input
                        value={tagInputs[ver.id] ?? ""}
                        onChange={(e) =>
                          setTagInputs((prev) => ({
                            ...prev,
                            [ver.id]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                            e.preventDefault();
                            handleAddTag(ver.id);
                          }
                        }}
                        placeholder="+ 回车添加标签"
                        className="h-6 w-[112px] rounded-full border-dashed border-[#CBD5E1] bg-white px-2 text-[11px]"
                      />
                    </div>

                    {/* Notes (rules) */}
                    <div className="mt-2.5">
                      <Textarea
                        value={ver.notes}
                        onChange={(e) =>
                          handleUpdateVersion(ver.id, { notes: e.target.value })
                        }
                        rows={2}
                        placeholder="本版本注意事项（将直接转化为 AI 审校红线，如：不要出现公司名、不要带报价、标题注明样例）"
                        className="min-h-[56px] bg-white text-[12px] leading-relaxed"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Step 3: Material Import */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[13px] font-semibold text-[#0F172A]">
                3. 导入原始物料
              </h3>
              <button
                type="button"
                onClick={handleFillSample}
                className="inline-flex items-center gap-1 rounded-full border border-[#DBEAFE] bg-[#EFF6FF] px-3 py-1 text-[11px] font-semibold text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE]"
              >
                <Sparkles className="h-3 w-3" />
                填入测试样例物料
              </button>
            </div>

            <Textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              rows={5}
              placeholder="粘贴微信聊天记录、手机随记、原项目卡或录音转写文本..."
              className="min-h-[112px] bg-[#FFFFFF] text-[12px] leading-relaxed"
            />

            {/* Drag and Drop file zone */}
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
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={cn(
                "flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-4 text-center transition-colors",
                isDragging
                  ? "border-[#2563EB] bg-[#EFF6FF]"
                  : "border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#94A3B8] hover:bg-white"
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
              {isParsingFile ? (
                <Loader2 className="h-5 w-5 animate-spin text-[#2563EB]" />
              ) : (
                <UploadCloud className="h-5 w-5 text-[#64748B]" />
              )}
              <p className="mt-1.5 text-[12px] font-medium text-[#334155]">
                点击上传或拖拽附件到此处
              </p>
              <p className="mt-0.5 text-[11px] text-[#64748B]">
                支持 <code>.xlsx</code> / <code>.xls</code> / <code>.csv</code>（SheetJS 浏览器端真实解析）及 <code>.txt</code> / <code>.md</code> / <code>.json</code>
              </p>
            </div>

            {uploadedFiles.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {uploadedFiles.map((file) => (
                  <div
                    key={file.id}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[12px] text-[#334155]"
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
                      <span className="tabular-nums-sans rounded bg-[#ECFDF5] px-1.5 py-0.5 text-[10px] font-medium text-[#059669]">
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
          </div>
        </div>

        <DialogFooter className="items-center justify-between gap-3 border-t border-[#E2E8F0] bg-[#F8FAFC] px-6 py-3.5 sm:justify-between">
          <div className="text-[11px] text-[#64748B]">
            {isSubmitting ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-[#2563EB]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {parseStage}
              </span>
            ) : (
              <span>
                优先调用 DeepSeek API 解析，未接入或无 Key 时自动降级本地初筛引擎
              </span>
            )}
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
              开始 AI 解析
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
