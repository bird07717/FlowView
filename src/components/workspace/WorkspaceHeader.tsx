"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  CloudCheck,
  Eye,
  FileText,
  FileType2,
  History,
  Loader2,
  MessageSquareQuote,
  MessageSquareText,
  MoreHorizontal,
  Pencil,
  Plus,
  Share2,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { AiStageProgress } from "@/components/ui/ai-stage-progress";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { runLocalAudit } from "@/lib/ai/local-audit-fallback";
import {
  runLocalAdaptVersion,
  type AdaptVersionResult,
} from "@/lib/ai/local-polish-fallback";
import { buildOutboundCompanionNote } from "@/lib/domain/sales-collab-kit";
import type {
  AudienceRole,
  ExportHistoryItem,
  GuardrailRule,
  Project,
  ProjectVersion,
} from "@/types/flowview";

interface WorkspaceHeaderProps {
  project: Project;
  activeVersion: ProjectVersion;
  projectExportHistory?: ExportHistoryItem[];
  recentlyUpdatedVersionIds?: string[];
  onSelectVersion: (versionId: string) => void;
  onAddVersion: (version: ProjectVersion) => void;
  onUpdateProjectMeta?: (patch: {
    name: string;
    sceneTag: string;
    deadline: string;
  }) => void;
  onUpdateVersionMeta?: (
    versionId: string,
    patch: { name: string; notes: string }
  ) => void;
  onDeleteVersion?: (versionId: string) => void;
  onOpenPreview: () => void;
  onPreviewExportItem?: (item: ExportHistoryItem) => void;
  onToggleComplete?: () => void;
  onRequestExport: (format: "pdf" | "docx" | "wechat") => void;
}

function buildDerivedRules(
  versionId: string,
  role: AudienceRole,
  notes: string
): GuardrailRule[] {
  const rules: GuardrailRule[] = [];
  if (role === "client") {
    rules.push(
      {
        id: `${versionId}-rule-mask-brand`,
        label: "白标与原厂身份脱敏",
        type: "mask_brand",
        enabled: true,
        description: "面向客户对外版本，避免暴露内部原厂身份、生产部门或无关品牌宣传。",
        keywords: ["原厂", "研发部", "企业简介", "公司介绍"],
        sourceRef: "新增版本自动规则",
      },
      {
        id: `${versionId}-rule-block-price`,
        label: "价格与底价隔离",
        type: "block_price",
        enabled: true,
        description: "对外版本不得混入内部成本、结算底价或单独渠道报价金额。",
        keywords: ["底价", "成本价", "渠道价", "结算价"],
        sourceRef: "新增版本自动规则",
      }
    );
  } else if (role === "partner") {
    rules.push({
      id: `${versionId}-rule-lock-header`,
      label: "合作方抬头核对",
      type: "lock_header",
      enabled: true,
      description: "确保合作方版本的单位抬头与报价分项准确无误，不与最终客户版混发。",
      sourceRef: "新增版本自动规则",
    });
  }

  if (notes.trim()) {
    rules.push({
      id: `${versionId}-rule-custom`,
      label: "版本注意事项红线",
      type: "custom_semantic",
      enabled: true,
      description: notes.trim(),
      sourceRef: "新增版本时设定",
    });
  }
  return rules;
}

export function WorkspaceHeader({
  project,
  activeVersion,
  projectExportHistory = [],
  recentlyUpdatedVersionIds = [],
  onSelectVersion,
  onAddVersion,
  onUpdateProjectMeta,
  onUpdateVersionMeta,
  onDeleteVersion,
  onOpenPreview,
  onPreviewExportItem,
  onToggleComplete,
  onRequestExport,
}: WorkspaceHeaderProps) {
  // Add Version dialog state
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("新受众版本");
  const [newRole, setNewRole] = useState<AudienceRole>("client");
  const [newNotes, setNewNotes] = useState("");
  const [aiAdaptEnabled, setAiAdaptEnabled] = useState(true);
  const [isAdapting, setIsAdapting] = useState(false);

  // Edit Project Meta dialog state
  const [editProjectOpen, setEditProjectOpen] = useState(false);
  const [editProjName, setEditProjName] = useState(project.name);
  const [editProjSceneTag, setEditProjSceneTag] = useState(project.sceneTag);
  const [editProjDeadline, setEditProjDeadline] = useState(
    project.deadline ?? ""
  );

  // Rename / Edit Active Version dialog state
  const [editVersionTarget, setEditVersionTarget] =
    useState<ProjectVersion | null>(null);
  const [editVerName, setEditVerName] = useState("");
  const [editVerNotes, setEditVerNotes] = useState("");

  // Delete Version confirmation state
  const [deleteVersionTarget, setDeleteVersionTarget] =
    useState<ProjectVersion | null>(null);

  const openEditProjectDialog = () => {
    setEditProjName(project.name);
    setEditProjSceneTag(project.sceneTag);
    setEditProjDeadline(project.deadline ?? "");
    setEditProjectOpen(true);
  };

  const handleSaveProjectMeta = () => {
    const trimmed = editProjName.trim();
    if (!trimmed) {
      toast.error("项目名称不能为空");
      return;
    }
    onUpdateProjectMeta?.({
      name: trimmed,
      sceneTag: editProjSceneTag.trim(),
      deadline: editProjDeadline.trim(),
    });
    setEditProjectOpen(false);
    toast.success("已更新项目基本信息");
  };

  const openEditVersionDialog = (ver: ProjectVersion) => {
    setEditVersionTarget(ver);
    setEditVerName(ver.name);
    setEditVerNotes(ver.notes);
  };

  const handleSaveVersionMeta = () => {
    if (!editVersionTarget) return;
    const trimmed = editVerName.trim();
    if (!trimmed) {
      toast.error("版本名称不能为空");
      return;
    }
    onUpdateVersionMeta?.(editVersionTarget.id, {
      name: trimmed,
      notes: editVerNotes.trim(),
    });
    setEditVersionTarget(null);
    toast.success(`已更新版本「${trimmed}」`);
  };

  const handleCreateVersion = async () => {
    const trimmed = newName.trim();
    if (!trimmed) {
      toast.error("请输入版本名称");
      return;
    }
    const id = `ver-${Date.now().toString(36)}`;
    const rules = buildDerivedRules(id, newRole, newNotes);

    let adapted: AdaptVersionResult | null = null;
    let engineUsed: "deepseek" | "local_fallback" | null = null;

    if (aiAdaptEnabled) {
      setIsAdapting(true);
      try {
        const res = await fetch("/api/ai/polish", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            task: "adapt_version",
            projectName: project.name,
            targetName: trimmed,
            targetRole: newRole,
            targetNotes: newNotes.trim(),
            sourceVersion: activeVersion,
            materials: project.materials,
          }),
        });
        const data = (await res.json()) as Partial<AdaptVersionResult> & {
          engine?: "deepseek" | "local_fallback";
          rateLimited?: boolean;
          error?: string;
        };
        if (data.rateLimited && data.error) {
          toast.warning(data.error);
        }
        engineUsed = data.engine ?? "local_fallback";
        if (data.docTitle && data.introText && Array.isArray(data.sections)) {
          adapted = {
            docHeaderBrand:
              data.docHeaderBrand || `${project.name} · ${trimmed}`,
            docTitle: data.docTitle,
            docSubtitle: data.docSubtitle || `面向「${trimmed}」定制视角`,
            introText: data.introText,
            sections: data.sections,
            footerNote: data.footerNote ?? "",
          };
        }
      } catch {
        // Fallback smoothly below
      } finally {
        setIsAdapting(false);
      }

      if (!adapted) {
        adapted = runLocalAdaptVersion({
          sourceVersion: activeVersion,
          projectName: project.name,
          targetName: trimmed,
          targetRole: newRole,
          targetNotes: newNotes.trim(),
        });
        engineUsed = "local_fallback";
      }
    }

    const baseVersion: ProjectVersion = {
      id,
      name: trimmed,
      role: newRole,
      tags:
        newRole === "client"
          ? ["白标脱敏"]
          : newRole === "partner"
            ? ["渠道专供"]
            : ["内部可见"],
      notes: newNotes.trim(),
      docHeaderBrand:
        adapted?.docHeaderBrand ??
        (newRole === "client"
          ? `${project.name}项目组（样页）`
          : newRole === "partner"
            ? "渠道合作部 · 报价草稿"
            : "内部协同推进单"),
      docTitle: adapted?.docTitle ?? activeVersion.docTitle,
      docSubtitle: adapted?.docSubtitle ?? `面向「${trimmed}」定制视角`,
      introText: adapted?.introText ?? activeVersion.introText,
      sections:
        adapted?.sections ??
        activeVersion.sections.map((s) => ({
          ...s,
          id: `${id}-${s.id}`,
        })),
      genericTable: activeVersion.genericTable
        ? JSON.parse(JSON.stringify(activeVersion.genericTable))
        : undefined,
      // Enforce strict commercial isolation when deriving a client version
      quoteHeader:
        newRole === "partner" ? activeVersion.quoteHeader : undefined,
      quoteItems:
        newRole === "partner" && activeVersion.quoteItems
          ? JSON.parse(JSON.stringify(activeVersion.quoteItems))
          : undefined,
      footerNote: adapted?.footerNote ?? activeVersion.footerNote,
      printOrientation: activeVersion.printOrientation,
      rules,
      issues: [],
    };

    const auditPreview = runLocalAudit(baseVersion, project.materials);
    const nextVersion: ProjectVersion = {
      ...baseVersion,
      issues: auditPreview.issues,
    };

    onAddVersion(nextVersion);
    setAddOpen(false);
    setNewName("新受众版本");
    setNewNotes("");
    toast.success(
      aiAdaptEnabled
        ? `已按「${trimmed}」角色派生初稿并完成首轮预检（${engineUsed === "deepseek" ? "DeepSeek Flash" : "本地规则"}）`
        : `已新增版本「${trimmed}」`
    );
  };

  return (
    <>
      <header className="flowview-glass-header sticky top-0 z-30 flex flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-4 xl:flex-nowrap">
        {/* Left: Back + Project Title + Quick Edit */}
        <div className="flex min-w-0 shrink items-center gap-1.5">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="h-8 shrink-0 gap-1 rounded-lg px-1.5 text-[12px] text-[#475569] hover:bg-[#F1F5F9]"
          >
            <Link href="/">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline 2xl:hidden">返回</span>
              <span className="hidden 2xl:inline">返回首页</span>
            </Link>
          </Button>
          <span
            title="已自动保存至本地浏览器"
            className="hidden h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#059669] hover:bg-[#ECFDF5] 2xl:inline-flex"
          >
            <CloudCheck className="h-3.5 w-3.5" />
          </span>
          <div className="hidden h-4 w-px shrink-0 bg-[#E2E8F0] sm:block" />
          <div className="flex min-w-0 items-center gap-1">
            <h1
              title={project.name}
              className="max-w-[125px] truncate text-[13.5px] font-semibold text-[#0F172A] sm:max-w-[145px] xl:max-w-[155px] 2xl:max-w-[205px] 2xl:text-[14px]"
            >
              {project.name}
            </h1>
            <span className="font-mono-tabular hidden shrink-0 rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-medium text-[#64748B] 2xl:inline">
              {project.code}
            </span>
            {onUpdateProjectMeta ? (
              <button
                type="button"
                onClick={openEditProjectDialog}
                title="编辑项目名称、场景标签或交付截止时间"
                aria-label="编辑项目信息"
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#64748B] transition-colors hover:bg-white hover:text-[#2563EB]"
              >
                <Pencil className="h-3 w-3" />
              </button>
            ) : null}
            {onToggleComplete ? (
              <button
                type="button"
                onClick={onToggleComplete}
                title={
                  project.status === "completed"
                    ? "点击恢复为进行中项目"
                    : "交付结束后点击标记为已完结"
                }
                className={cn(
                  "hidden shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10.5px] font-semibold transition-colors sm:inline-flex 2xl:px-2",
                  project.status === "completed"
                    ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857] hover:bg-[#D1FAE5]"
                    : "border-[#E2E8F0] bg-white/80 text-[#64748B] hover:border-[#A7F3D0] hover:bg-[#ECFDF5] hover:text-[#047857]"
                )}
              >
                <CheckCircle2 className="h-3 w-3" />
                {project.status === "completed" ? "已完结" : "完成"}
              </button>
            ) : null}
          </div>
        </div>

        {/* Middle: Version Switcher + Always-visible Add Button */}
        <div className="flex min-w-0 flex-1 items-center justify-center gap-1">
          <div className="min-w-0 overflow-x-auto py-0.5 [scrollbar-width:none]">
            <div className="flex w-fit items-center gap-1 px-0.5">
            {project.versions.map((ver) => {
              const meta = getRoleMeta(ver.role);
              const isActive = ver.id === activeVersion.id;
              const verHigh = ver.issues.filter(
                (i) => !i.resolved && i.severity === "high"
              ).length;

              if (isActive && (onUpdateVersionMeta || onDeleteVersion)) {
                return (
                  <div
                    key={ver.id}
                    className={cn(
                      "inline-flex shrink-0 items-center rounded-full border shadow-xs transition-all",
                      meta.bgColor,
                      meta.textColor,
                      meta.borderColor
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectVersion(ver.id)}
                      title={ver.name}
                      className="inline-flex items-center gap-1 py-0.5 pr-1 pl-2 text-[11.5px] font-medium 2xl:gap-1.5 2xl:py-1 2xl:pr-1.5 2xl:pl-2.5 2xl:text-[12px]"
                    >
                      <span
                        className={cn("h-1.5 w-1.5 shrink-0 rounded-full", meta.dotColor)}
                      />
                      <span className="max-w-[88px] truncate xl:max-w-[96px] 2xl:max-w-[132px]">{ver.name}</span>
                      {recentlyUpdatedVersionIds.includes(ver.id) ? (
                        <span className="inline-flex shrink-0 items-center rounded-full bg-[#059669] px-1.5 py-0.2 text-[9.5px] font-semibold text-white">
                          已联动
                        </span>
                      ) : null}
                      {verHigh > 0 ? (
                        <span className="font-mono-tabular inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-bold text-white">
                          {verHigh}
                        </span>
                      ) : null}
                    </button>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          aria-label={`管理版本 ${ver.name}`}
                          title="重命名或删除此版本"
                          className="mr-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full opacity-75 transition-colors hover:bg-black/10 hover:opacity-100"
                        >
                          <MoreHorizontal className="h-3 w-3" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="center" className="w-44">
                        <DropdownMenuLabel className="text-[11px] font-normal text-[#64748B]">
                          管理「{ver.name}」
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        {onUpdateVersionMeta ? (
                          <DropdownMenuItem
                            onClick={() => openEditVersionDialog(ver)}
                            className="cursor-pointer gap-2 text-[12px]"
                          >
                            <Pencil className="h-3.5 w-3.5 text-[#2563EB]" />
                            重命名 / 改注意事项
                          </DropdownMenuItem>
                        ) : null}
                        {onDeleteVersion ? (
                          <DropdownMenuItem
                            disabled={project.versions.length <= 1}
                            onClick={() => setDeleteVersionTarget(ver)}
                            className="cursor-pointer gap-2 text-[12px] text-[#DC2626] focus:text-[#DC2626]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            删除此版本
                          </DropdownMenuItem>
                        ) : null}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                );
              }

              return (
                <button
                  key={ver.id}
                  type="button"
                  onClick={() => onSelectVersion(ver.id)}
                  title={ver.name}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/80 bg-white/75 px-2 py-0.5 text-[11.5px] font-medium text-[#64748B] backdrop-blur-sm transition-all hover:border-[#CBD5E1] hover:bg-white hover:text-[#0F172A] 2xl:gap-1.5 2xl:px-2.5 2xl:py-1 2xl:text-[12px]"
                >
                  <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", meta.dotColor)} />
                  <span className="max-w-[88px] truncate xl:max-w-[96px] 2xl:max-w-[132px]">{ver.name}</span>
                  {recentlyUpdatedVersionIds.includes(ver.id) ? (
                    <span className="inline-flex shrink-0 items-center rounded-full bg-[#059669] px-1.5 py-0.2 text-[9.5px] font-semibold text-white">
                      已联动
                    </span>
                  ) : null}
                  {verHigh > 0 ? (
                    <span className="font-mono-tabular inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-bold text-white">
                      {verHigh}
                    </span>
                  ) : null}
                </button>
              );
            })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAddOpen(true)}
            title="新增受众版本"
            aria-label="新增受众版本"
            className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-dashed border-[#CBD5E1] bg-white text-[#64748B] transition-colors hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Right: Outbound History + Share Preview + Export */}
        <div className="flex shrink-0 items-center gap-1 2xl:gap-1.5">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                title="查看本项目最近导出与复制的外发记录"
                className="h-8 gap-1 rounded-lg border-[#E2E8F0]/90 bg-white/80 px-2 text-[11.5px] font-medium text-[#334155] backdrop-blur-sm hover:bg-white 2xl:gap-1.5 2xl:px-2.5 2xl:text-[12px]"
              >
                <History className="h-3.5 w-3.5 text-[#64748B]" />
                <span className="hidden sm:inline">外发留痕</span>
                {projectExportHistory.length > 0 ? (
                  <span className="font-mono-tabular inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#EFF6FF] px-1 text-[10px] font-bold text-[#2563EB]">
                    {projectExportHistory.length}
                  </span>
                ) : null}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72">
              <DropdownMenuLabel className="flex items-center justify-between text-[11px] font-semibold text-[#334155]">
                <span>本项目外发留痕</span>
                <span className="font-mono-tabular text-[10px] font-normal text-[#94A3B8]">
                  共 {projectExportHistory.length} 条
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {projectExportHistory.length === 0 ? (
                <div className="px-3 py-4 text-center text-[11.5px] leading-relaxed text-[#64748B]">
                  本项目尚未导出或复制外发。
                  <br />
                  导出后会自动记录，方便回查发过哪一版给谁。
                </div>
              ) : (
                <div className="max-h-[260px] space-y-1 overflow-y-auto p-1">
                  {projectExportHistory.map((item) => {
                    const fmtIcon =
                      item.format === "pdf" ? (
                        <FileText className="h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
                      ) : item.format === "docx" ? (
                        <FileType2 className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                      ) : (
                        <MessageSquareText className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
                      );
                    const fmtText =
                      item.format === "pdf"
                        ? "PDF"
                        : item.format === "docx"
                          ? "Word"
                          : "微信";
                    return (
                      <div
                        key={item.id}
                        className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2 text-[11.5px]"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex min-w-0 items-center gap-1.5">
                            {fmtIcon}
                            <span className="truncate font-semibold text-[#0F172A]">
                              {item.versionName}
                            </span>
                          </div>
                          <span
                            className={cn(
                              "shrink-0 rounded-full px-1.5 py-0.2 text-[9.5px] font-semibold",
                              item.compliancePassed
                                ? "bg-[#ECFDF5] text-[#047857]"
                                : "bg-[#FFFBEB] text-[#B45309]"
                            )}
                          >
                            {item.compliancePassed ? "合规" : "带风险"}
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center justify-between gap-2 text-[10.5px] text-[#64748B]">
                          <span className="font-mono-tabular">
                            {fmtText} · {item.exportedAt}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(
                                    item.snapshotText
                                  );
                                  toast.success("已复制外发文本快照");
                                } catch {
                                  toast.error("复制失败");
                                }
                              }}
                              className="rounded bg-white px-1.5 py-0.5 font-medium text-[#475569] hover:text-[#2563EB]"
                            >
                              复制
                            </button>
                            {onPreviewExportItem ? (
                              <button
                                type="button"
                                onClick={() => onPreviewExportItem(item)}
                                className="rounded bg-[#EFF6FF] px-1.5 py-0.5 font-semibold text-[#2563EB] hover:bg-[#DBEAFE]"
                              >
                                快照
                              </button>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            variant="outline"
            size="sm"
            onClick={onOpenPreview}
            className="h-8 gap-1 rounded-lg border-[#E2E8F0]/90 bg-white/80 px-2 text-[11.5px] font-medium text-[#334155] backdrop-blur-sm hover:bg-white 2xl:gap-1.5 2xl:px-2.5 2xl:text-[12px]"
          >
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden sm:inline 2xl:hidden">预览</span>
            <span className="hidden 2xl:inline">预览分享</span>
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="sm"
                className="h-8 gap-1 rounded-lg bg-gradient-to-r from-[#2563EB] to-[#4F46E5] px-2.5 text-[11.5px] font-medium text-white shadow-xs hover:opacity-95 2xl:gap-1.5 2xl:px-3 2xl:text-[12px]"
              >
                <Share2 className="h-3.5 w-3.5" />
                导出
                <ChevronDown className="h-3 w-3 opacity-80" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel className="text-[11px] font-normal text-[#64748B]">
                导出当前「{activeVersion.name}」
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => onRequestExport("pdf")}
                className="cursor-pointer gap-2 text-[12px]"
              >
                <FileText className="h-4 w-4 text-[#DC2626]" />
                <div>
                  <div className="font-medium text-[#0F172A]">导出防截断 PDF</div>
                  <div className="text-[10px] text-[#64748B]">
                    {activeVersion.printOrientation === "landscape"
                      ? "A4 横向无裁切"
                      : "A4 纵向（宽表注意溢出）"}
                  </div>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onRequestExport("docx")}
                className="cursor-pointer gap-2 text-[12px]"
              >
                <FileType2 className="h-4 w-4 text-[#2563EB]" />
                <div>
                  <div className="font-medium text-[#0F172A]">导出 Word (.docx)</div>
                  <div className="text-[10px] text-[#64748B]">
                    微软雅黑 + 宽表自适应
                  </div>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onRequestExport("wechat")}
                className="cursor-pointer gap-2 text-[12px]"
              >
                <MessageSquareText className="h-4 w-4 text-[#059669]" />
                <div>
                  <div className="font-medium text-[#0F172A]">复制微信排版文本</div>
                  <div className="text-[10px] text-[#64748B]">
                    写入剪贴板并记录历史
                  </div>
                </div>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={async () => {
                  const companion = buildOutboundCompanionNote(
                    project,
                    activeVersion
                  );
                  try {
                    await navigator.clipboard.writeText(companion.message);
                    toast.success(
                      `已复制「${companion.recipientBadge}」伴随发送话术`
                    );
                  } catch {
                    toast.error("复制话术失败");
                  }
                }}
                className="cursor-pointer gap-2 text-[12px]"
              >
                <MessageSquareQuote className="h-4 w-4 text-[#4F46E5]" />
                <div>
                  <div className="font-medium text-[#0F172A]">
                    复制伴随发送话术
                  </div>
                  <div className="text-[10px] text-[#64748B]">
                    配 PDF/Word 发对方的微信留言
                  </div>
                </div>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Dialog 1: Add Audience Version with AI Auto-Adapt */}
      <Dialog
        open={addOpen}
        onOpenChange={(next) => {
          if (!isAdapting) setAddOpen(next);
        }}
      >
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[16px]">
              <Sparkles className="h-4 w-4 text-[#2563EB]" />
              新增受众版本
            </DialogTitle>
            <DialogDescription className="text-[12px]">
              基于「{activeVersion.name}」快速派生新收件人版本，并设置专属注意事项。
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#334155]">
                版本名称
              </label>
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="如：领导汇报精简版 / 客户对外脱敏版"
                className="text-[13px] md:text-[13px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#334155]">
                受众角色
              </label>
              <Select
                value={newRole}
                onValueChange={(v) => setNewRole(v as AudienceRole)}
              >
                <SelectTrigger className="text-[13px] md:text-[13px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="client">客户对外（白标与防越界）</SelectItem>
                  <SelectItem value="partner">渠道合作（报价与分工）</SelectItem>
                  <SelectItem value="internal">内部推进（底价与复盘）</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#334155]">
                本版本注意事项（转化为 AI 审校规则）
              </label>
              <Textarea
                rows={3}
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="例如：不提及具体价格，突出进度节点与风险边界"
                className="resize-none text-[13px] md:text-[13px]"
              />
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#DBEAFE] bg-[#EFF6FF]/75 p-3 transition-colors hover:bg-[#EFF6FF]">
              <input
                type="checkbox"
                checked={aiAdaptEnabled}
                onChange={(e) => setAiAdaptEnabled(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded accent-[#2563EB]"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1 text-[12.5px] font-semibold text-[#1E3A8A]">
                  <Sparkles className="h-3.5 w-3.5 text-[#2563EB]" />
                  由 AI 按新收件人角色自动改写初稿
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-[#475569]">
                  自动按新受众权限重构导语、正文与页脚（例如转为客户对外版时剥离价格与原厂信息），并立即完成首轮检查。
                </p>
              </div>
            </label>

            <AiStageProgress
              active={isAdapting}
              compact
              stages={[
                "对比源版本内容与新受众权限边界...",
                "由 DeepSeek Flash 重构各段落口径...",
                "对衍生版本执行首轮发前检查...",
              ]}
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              disabled={isAdapting}
              onClick={() => setAddOpen(false)}
            >
              取消
            </Button>
            <Button
              size="sm"
              disabled={isAdapting}
              onClick={() => void handleCreateVersion()}
              className="gap-1.5 bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
            >
              {isAdapting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {isAdapting ? "正在派生改写..." : "创建版本"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog 2: Edit Project Basic Meta */}
      <Dialog open={editProjectOpen} onOpenChange={setEditProjectOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle className="text-[16px]">编辑项目基本信息</DialogTitle>
            <DialogDescription className="text-[12px]">
              随时修正项目名称、场景标签或交付截止时间，首页列表与时间线将同步更新。
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#334155]">
                项目名称 <span className="text-[#DC2626]">*</span>
              </label>
              <Input
                value={editProjName}
                onChange={(e) => setEditProjName(e.target.value)}
                placeholder="输入项目名称"
                className="text-[13px] md:text-[13px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#334155]">
                场景标签
              </label>
              <Input
                value={editProjSceneTag}
                onChange={(e) => setEditProjSceneTag(e.target.value)}
                placeholder="如：软件交付 / 渠道三方"
                className="text-[13px] md:text-[13px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#334155]">
                交付截止提醒
              </label>
              <Input
                value={editProjDeadline}
                onChange={(e) => setEditProjDeadline(e.target.value)}
                placeholder="如：本周五 18:00 前发客户"
                className="text-[13px] md:text-[13px]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditProjectOpen(false)}
            >
              取消
            </Button>
            <Button
              size="sm"
              onClick={handleSaveProjectMeta}
              className="bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
            >
              保存修改
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog 3: Rename / Edit Version Meta */}
      <Dialog
        open={Boolean(editVersionTarget)}
        onOpenChange={(next) => {
          if (!next) setEditVersionTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle className="text-[16px]">
              重命名或修改版本注意事项
            </DialogTitle>
            <DialogDescription className="text-[12px]">
              更新当前受众版本名称与检查备注说明。
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#334155]">
                版本名称 <span className="text-[#DC2626]">*</span>
              </label>
              <Input
                value={editVerName}
                onChange={(e) => setEditVerName(e.target.value)}
                placeholder="输入版本名称"
                className="text-[13px] md:text-[13px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#334155]">
                版本注意事项
              </label>
              <Textarea
                rows={3}
                value={editVerNotes}
                onChange={(e) => setEditVerNotes(e.target.value)}
                placeholder="补充该版本的发稿口径或防越界要求"
                className="resize-none text-[13px] md:text-[13px]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditVersionTarget(null)}
            >
              取消
            </Button>
            <Button
              size="sm"
              onClick={handleSaveVersionMeta}
              className="bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
            >
              保存版本设置
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* AlertDialog: Confirm Version Deletion */}
      <AlertDialog
        open={Boolean(deleteVersionTarget)}
        onOpenChange={(next) => {
          if (!next) setDeleteVersionTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除该受众版本？</AlertDialogTitle>
            <AlertDialogDescription>
              将从当前项目中移除版本「{deleteVersionTarget?.name}」及其专属文稿草稿（原始物料记录与其它版本不受影响）。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>保留版本</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (deleteVersionTarget && onDeleteVersion) {
                  onDeleteVersion(deleteVersionTarget.id);
                  toast.success(`已移除版本「${deleteVersionTarget.name}」`);
                }
                setDeleteVersionTarget(null);
              }}
            >
              确认删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
