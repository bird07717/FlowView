"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Copy,
  Download,
  Eye,
  FileText,
  FileType2,
  MessageSquareText,
  RotateCcw,
  Settings,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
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

  const handleCopyText = async (item: ExportHistoryItem) => {
    try {
      await navigator.clipboard.writeText(item.snapshotText);
      toast.success("已复制微信排版快照至剪贴板");
    } catch {
      toast.error("剪贴板写入失败，请点击「查看」手动复制");
    }
  };

  const handleRedownloadHint = (item: ExportHistoryItem) => {
    if (onRedownloadItem) {
      onRedownloadItem(item);
      return;
    }
    onPreviewItem(item);
  };

  return (
    <aside className="flex h-full w-full shrink-0 flex-col border-r border-[#E2E8F0] bg-[#F8FAFC] lg:w-[272px]">
      {/* Brand header */}
      <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-white px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#0B1733] via-[#1E3A8A] to-[#0284C7] text-white shadow-sm">
            <Sparkles className="h-4 w-4 text-sky-200" />
          </div>
          <div className="leading-tight">
            <div className="text-[15px] font-semibold tracking-tight text-[#0F172A]">
              FlowView
            </div>
            <div className="text-[11px] font-medium text-[#64748B]">
              Multi-View Delivery
            </div>
          </div>
        </div>
        <span className="rounded-full border border-[#DBEAFE] bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-medium text-[#1D4ED8]">
          MVP
        </span>
      </div>

      {/* History header + filter chips */}
      <div className="px-4 pt-4 pb-3">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="text-[13px] font-semibold text-[#0F172A]">
            导出与复制历史
          </h2>
          <span className="font-mono-tabular rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-medium text-[#64748B]">
            {items.length}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1 rounded-lg bg-[#E2E8F0]/70 p-0.5">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFilter(opt.value)}
              className={cn(
                "rounded-md py-1 text-[11px] font-medium transition-all",
                filter === opt.value
                  ? "bg-white text-[#0F172A] shadow-xs"
                  : "text-[#64748B] hover:text-[#0F172A]"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* History list */}
      <ScrollArea className="flex-1 px-3">
        <div className="space-y-2 pb-4">
          {filteredItems.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-3 py-8 text-center">
              <p className="text-[12px] font-medium text-[#64748B]">
                暂无该类型的导出记录
              </p>
              <p className="mt-1 text-[11px] text-[#94A3B8]">
                导出 PDF / DOCX 或复制微信文本后将自动归档于此
              </p>
            </div>
          ) : (
            filteredItems.map((item) => {
              const roleMeta = getRoleMeta(item.role);
              const formatBadge =
                item.format === "pdf"
                  ? {
                      icon: <FileText className="h-3.5 w-3.5 text-[#DC2626]" />,
                      label: "PDF",
                      tint: "bg-[#FEF2F2] text-[#DC2626]",
                    }
                  : item.format === "docx"
                    ? {
                        icon: <FileType2 className="h-3.5 w-3.5 text-[#2563EB]" />,
                        label: "DOCX",
                        tint: "bg-[#EFF6FF] text-[#2563EB]",
                      }
                    : {
                        icon: (
                          <MessageSquareText className="h-3.5 w-3.5 text-[#059669]" />
                        ),
                        label: "微信复制",
                        tint: "bg-[#ECFDF5] text-[#059669]",
                      };

              return (
                <div
                  key={item.id}
                  className="group rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all hover:border-[#CBD5E1] hover:shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold",
                        formatBadge.tint
                      )}
                    >
                      {formatBadge.icon}
                      {formatBadge.label}
                    </span>
                    <span className="tabular-nums-sans text-[10.5px] text-[#64748B]">
                      {item.exportedAt}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onPreviewItem(item)}
                    className="mt-2 block w-full text-left"
                  >
                    <p className="line-clamp-1 text-[13px] font-semibold text-[#0F172A] group-hover:text-[#2563EB]">
                      {item.projectName}
                    </p>
                  </button>

                  <div className="mt-1.5 flex items-center justify-between gap-1.5">
                    <span
                      className={cn(
                        "inline-flex max-w-[148px] items-center gap-1 truncate rounded-full px-2 py-0.5 text-[10px] font-medium",
                        roleMeta.bgColor,
                        roleMeta.textColor
                      )}
                      title={item.versionName}
                    >
                      <span
                        className={cn(
                          "h-1.5 w-1.5 shrink-0 rounded-full",
                          roleMeta.dotColor
                        )}
                      />
                      <span className="truncate">{item.versionName}</span>
                    </span>

                    {item.compliancePassed ? (
                      <span
                        className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-medium text-[#059669]"
                        title="合规已脱敏"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        合规
                      </span>
                    ) : (
                      <span
                        className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-medium text-[#D97706]"
                        title="含风险强制导出"
                      >
                        <AlertTriangle className="h-3 w-3" />
                        强制
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5 flex items-center gap-1.5 border-t border-[#F1F5F9] pt-2">
                    <Button
                      variant="ghost"
                      size="xs"
                      className="h-6 flex-1 justify-center gap-1 rounded-md text-[11px] text-[#334155] hover:bg-[#F1F5F9]"
                      onClick={() => onPreviewItem(item)}
                    >
                      <Eye className="h-3 w-3" />
                      {item.format === "wechat" ? "查看" : "快照"}
                    </Button>
                    {item.format === "wechat" ? (
                      <Button
                        variant="ghost"
                        size="xs"
                        className="h-6 flex-1 justify-center gap-1 rounded-md text-[11px] text-[#059669] hover:bg-[#ECFDF5] hover:text-[#047857]"
                        onClick={() => handleCopyText(item)}
                      >
                        <Copy className="h-3 w-3" />
                        再复制
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="xs"
                        className="h-6 flex-1 justify-center gap-1 rounded-md text-[11px] text-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                        onClick={() => handleRedownloadHint(item)}
                      >
                        <Download className="h-3 w-3" />
                        重下
                      </Button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </ScrollArea>

      {/* Bottom utility toolbar */}
      <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] p-3">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onOpenApiSettings}
            className="h-8 flex-1 justify-start gap-1.5 rounded-lg border-[#E2E8F0] bg-white px-2.5 text-[12px] font-medium text-[#334155] hover:bg-[#F1F5F9]"
          >
            <Settings className="h-3.5 w-3.5 text-[#64748B]" />
            <span className="truncate">AI 额度</span>
            <span
              className={cn(
                "ml-auto h-1.5 w-1.5 shrink-0 rounded-full",
                hasApiKeyConfigured ? "bg-[#059669]" : "bg-[#D97706]"
              )}
            />
          </Button>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-8 shrink-0 gap-1 rounded-lg border-[#E2E8F0] bg-white px-2.5 text-[12px] font-medium text-[#64748B] hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                重置
              </Button>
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
      </div>
    </aside>
  );
}
