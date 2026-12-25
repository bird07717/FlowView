"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  FileType2,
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
import { cn } from "@/lib/utils";
import { getRoleMeta } from "@/lib/role-meta";
import type { ExportHistoryItem } from "@/types/flowview";

type HistoryFilter = "all" | "pdf" | "docx" | "wechat";

interface ExportHistorySidebarProps {
  items: ExportHistoryItem[];
  hasApiKeyConfigured: boolean;
  onPreviewItem: (item: ExportHistoryItem) => void;
  onOpenApiSettings: () => void;
  onResetDemo: () => void;
  onRedownloadItem?: (item: ExportHistoryItem) => void;
}

const FILTER_OPTIONS: { value: HistoryFilter; label: string }[] = [
  { value: "all", label: "全部" },
  { value: "pdf", label: "PDF" },
  { value: "docx", label: "DOCX" },
  { value: "wechat", label: "微信" },
];

export function ExportHistorySidebar({
  items,
  hasApiKeyConfigured,
  onPreviewItem,
  onOpenApiSettings,
  onResetDemo,
  onRedownloadItem,
}: ExportHistorySidebarProps) {
  const [filter, setFilter] = useState<HistoryFilter>("all");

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

  return (
    <aside className="flex h-full w-full shrink-0 flex-col overflow-hidden border-r border-[#E2E8F0] bg-[#F8FAFC] lg:w-[280px]">
      {/* Brand header — clean, no draft MVP pill */}
      <div className="flex items-center gap-2.5 border-b border-[#E2E8F0]/80 bg-white px-4 py-3.5">
        <FlowViewLogo size="md" />
        <div className="min-w-0 leading-tight">
          <div className="text-[15.5px] font-bold tracking-tight text-[#0F172A]">
            FlowView
          </div>
          <div className="text-[11px] font-medium text-[#64748B]">
            多视角交付台
          </div>
        </div>
      </div>

      {/* History header + compact segmented filter */}
      <div className="px-3.5 pt-4 pb-2.5">
        <div className="mb-2 flex items-center justify-between px-0.5">
          <h2 className="text-[12.5px] font-semibold text-[#334155]">
            导出与复制历史
          </h2>
          <span className="tabular-nums-sans text-[11px] font-medium text-[#94A3B8]">
            {items.length}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-0.5 rounded-lg bg-[#E2E8F0]/65 p-0.5">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFilter(opt.value)}
              className={cn(
                "rounded-[6px] py-1 text-[11px] font-medium transition-all",
                filter === opt.value
                  ? "bg-white text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.06)]"
                  : "text-[#64748B] hover:text-[#0F172A]"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Compact 2-row history items — click anywhere on row to preview snapshot */}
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
                        icon: <FileType2 className="h-4 w-4 text-[#2563EB]" />,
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
                  {/* Format icon square */}
                  <div
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset",
                      fmtMeta.bg
                    )}
                  >
                    {fmtMeta.icon}
                  </div>

                  {/* Two crisp lines */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[12.5px] font-semibold text-[#0F172A] transition-colors group-hover:text-[#2563EB]">
                        {item.projectName}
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

                      {/* Subtle single quick-action icon button */}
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

      {/* Seamless lightweight footer utility bar */}
      <div className="flex items-center justify-between gap-1 border-t border-[#E2E8F0]/80 bg-[#F8FAFC] px-2.5 py-2">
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
                此操作将清空您当前在本地创建、编辑或删除的项目与导览状态，恢复为最初的 3 个标准演示项目与 3 条导出历史记录。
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
