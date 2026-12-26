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
  MessageSquareQuote,
  MessageSquareText,
  Plus,
  Share2,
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
import { getRoleMeta } from "@/lib/role-meta";
import { buildOutboundCompanionNote } from "@/lib/sales-collab-kit";
import type {
  AudienceRole,
  ExportHistoryItem,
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
  onOpenPreview: () => void;
  onPreviewExportItem?: (item: ExportHistoryItem) => void;
  onToggleComplete?: () => void;
  onRequestExport: (format: "pdf" | "docx" | "wechat") => void;
}

export function WorkspaceHeader({
  project,
  activeVersion,
  projectExportHistory = [],
  recentlyUpdatedVersionIds = [],
  onSelectVersion,
  onAddVersion,
  onOpenPreview,
  onPreviewExportItem,
  onToggleComplete,
  onRequestExport,
}: WorkspaceHeaderProps) {
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("新受众版本");
  const [newRole, setNewRole] = useState<AudienceRole>("client");
  const [newNotes, setNewNotes] = useState("");

  const handleCreateVersion = () => {
    const trimmed = newName.trim();
    if (!trimmed) {
      toast.error("请输入版本名称");
      return;
    }
    const id = `ver-${Date.now().toString(36)}`;
    const nextVersion: ProjectVersion = {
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
        newRole === "client"
          ? `${project.name}项目组（样页）`
          : newRole === "partner"
            ? "渠道合作部 · 报价草稿"
            : "内部协同推进单",
      docTitle: activeVersion.docTitle,
      docSubtitle: `面向「${trimmed}」定制视角`,
      introText: activeVersion.introText,
      sections: activeVersion.sections.map((s) => ({ ...s })),
      genericTable: activeVersion.genericTable
        ? JSON.parse(JSON.stringify(activeVersion.genericTable))
        : undefined,
      footerNote: activeVersion.footerNote,
      printOrientation: activeVersion.printOrientation,
      rules: newNotes.trim()
        ? [
            {
              id: `${id}-rule-custom`,
              label: "版本注意事项红线",
              type: "custom_semantic",
              enabled: true,
              description: newNotes.trim(),
              sourceRef: "新增版本时设定",
            },
          ]
        : [],
      issues: [],
    };
    onAddVersion(nextVersion);
    setAddOpen(false);
    setNewName("新受众版本");
    setNewNotes("");
    toast.success(`已新增版本「${trimmed}」`);
  };

  return (
    <>
      <header className="flowview-glass-header sticky top-0 z-30 flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:px-5">
        {/* Left: Back + Project Title */}
        <div className="flex min-w-0 items-center gap-2.5">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="h-8 gap-1 rounded-lg px-2 text-[12px] text-[#475569] hover:bg-[#F1F5F9]"
          >
            <Link href="/">
              <ArrowLeft className="h-3.5 w-3.5" />
              返回首页
            </Link>
          </Button>
          <span
            title="已自动保存至本地浏览器"
            className="hidden h-6 w-6 items-center justify-center rounded-md text-[#059669] hover:bg-[#ECFDF5] sm:inline-flex"
          >
            <CloudCheck className="h-3.5 w-3.5" />
          </span>
          <div className="hidden h-4 w-px bg-[#E2E8F0] sm:block" />
          <div className="flex min-w-0 items-center gap-2">
            <h1 className="max-w-[200px] truncate text-[14px] font-semibold text-[#0F172A] sm:max-w-[260px]">
              {project.name}
            </h1>
            <span className="font-mono-tabular hidden rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-medium text-[#64748B] md:inline">
              {project.code}
            </span>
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
                  "hidden shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold transition-colors sm:inline-flex",
                  project.status === "completed"
                    ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857] hover:bg-[#D1FAE5]"
                    : "border-[#E2E8F0] bg-white/80 text-[#64748B] hover:border-[#A7F3D0] hover:bg-[#ECFDF5] hover:text-[#047857]"
                )}
              >
                <CheckCircle2 className="h-3 w-3" />
                {project.status === "completed" ? "已完结" : "标记完成"}
              </button>
            ) : null}
          </div>
        </div>

        {/* Middle: Version Switcher */}
        <div className="flex flex-wrap items-center gap-1.5">
          {project.versions.map((ver) => {
            const meta = getRoleMeta(ver.role);
            const isActive = ver.id === activeVersion.id;
            const verHigh = ver.issues.filter(
              (i) => !i.resolved && i.severity === "high"
            ).length;

            return (
              <button
                key={ver.id}
                type="button"
                onClick={() => onSelectVersion(ver.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium transition-all",
                  isActive
                    ? cn(
                        meta.bgColor,
                        meta.textColor,
                        meta.borderColor,
                        "shadow-xs"
                      )
                    : "border-white/80 bg-white/75 text-[#64748B] backdrop-blur-sm hover:border-[#CBD5E1] hover:bg-white hover:text-[#0F172A]"
                )}
              >
                <span className={cn("h-1.5 w-1.5 rounded-full", meta.dotColor)} />
                <span className="max-w-[130px] truncate">{ver.name}</span>
                {recentlyUpdatedVersionIds.includes(ver.id) ? (
                  <span className="inline-flex items-center rounded-full bg-[#059669] px-1.5 py-0.2 text-[9.5px] font-semibold text-white">
                    已联动
                  </span>
                ) : null}
                {verHigh > 0 ? (
                  <span className="font-mono-tabular inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-bold text-white">
                    {verHigh}
                  </span>
                ) : null}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setAddOpen(true)}
            title="新增受众版本"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-dashed border-[#CBD5E1] bg-white text-[#64748B] transition-colors hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Right: Outbound History + Share Preview + Export */}
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                title="查看本项目最近导出与复制的外发记录"
                className="h-8 gap-1.5 rounded-lg border-[#E2E8F0]/90 bg-white/80 px-2.5 text-[12px] font-medium text-[#334155] backdrop-blur-sm hover:bg-white"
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
            className="h-8 gap-1.5 rounded-lg border-[#E2E8F0]/90 bg-white/80 px-2.5 text-[12px] font-medium text-[#334155] backdrop-blur-sm hover:bg-white"
          >
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">预览分享</span>
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="sm"
                className="h-8 gap-1.5 rounded-lg bg-gradient-to-r from-[#2563EB] to-[#4F46E5] px-3 text-[12px] font-medium text-white shadow-xs hover:opacity-95"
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

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle className="text-[16px]">新增受众版本</DialogTitle>
            <DialogDescription className="text-[12px]">
              基于当前版本内容复制出一个新视角副本，并设定专属审校注意事项。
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
                placeholder="如：领导汇报精简版"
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
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="client">业主白标</SelectItem>
                  <SelectItem value="partner">渠道报价</SelectItem>
                  <SelectItem value="internal">内部推进</SelectItem>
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
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setAddOpen(false)}>
              取消
            </Button>
            <Button
              size="sm"
              onClick={handleCreateVersion}
              className="bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
            >
              创建版本
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
