"use client";

import { useEffect, useRef } from "react";
import {
  FileSpreadsheet,
  FileText,
  MessageSquareText,
  Mic,
  NotebookPen,
  Paperclip,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type { SourceMaterial } from "@/types/flowview";

interface SourceMaterialsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  materials: SourceMaterial[];
  highlightRef: string | null;
}

const MATERIAL_META: Record<
  SourceMaterial["type"],
  { label: string; icon: React.ReactNode }
> = {
  crm_card: {
    label: "原项目卡",
    icon: <FileText className="h-3.5 w-3.5 text-[#2563EB]" />,
  },
  transcript: {
    label: "录音转写",
    icon: <Mic className="h-3.5 w-3.5 text-[#7C3AED]" />,
  },
  note: {
    label: "销售随记",
    icon: <NotebookPen className="h-3.5 w-3.5 text-[#D97706]" />,
  },
  wechat: {
    label: "微信记录",
    icon: <MessageSquareText className="h-3.5 w-3.5 text-[#059669]" />,
  },
  excel: {
    label: "表格附件",
    icon: <FileSpreadsheet className="h-3.5 w-3.5 text-[#0284C7]" />,
  },
  appended: {
    label: "追加物料",
    icon: <Paperclip className="h-3.5 w-3.5 text-[#0F172A]" />,
  },
};

export function SourceMaterialsDrawer({
  open,
  onOpenChange,
  materials,
  highlightRef,
}: SourceMaterialsDrawerProps) {
  const highlightedRefEl = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open && highlightRef && highlightedRefEl.current) {
      highlightedRefEl.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [open, highlightRef]);

  const isHit = (mat: SourceMaterial) => {
    if (!highlightRef) return false;
    const ref = highlightRef.trim();
    if (!ref) return false;
    const keyword = ref.split(/[：:\s]/)[0] || ref;
    return (
      mat.title.includes(keyword) ||
      mat.content.includes(keyword) ||
      ref.includes(mat.title.slice(0, 6))
    );
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 p-0 sm:max-w-[500px]"
      >
        <SheetHeader className="border-b border-[#E2E8F0] px-5 pt-5 pb-4">
          <SheetTitle className="flex items-center gap-2 text-[16px] font-semibold text-[#0F172A]">
            <Paperclip className="h-4 w-4 text-[#2563EB]" />
            原始物料溯源库 ({materials.length})
          </SheetTitle>
          <SheetDescription className="text-[12px] text-[#64748B]">
            完整归档原项目卡、现场转写、随记、微信聊天与表格附件；标有「示例素材」的文档基于原题上下文仿真还原。
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1 px-4 py-4">
          <div className="space-y-3 pb-6">
            {materials.map((mat) => {
              const meta = MATERIAL_META[mat.type] ?? MATERIAL_META.note;
              const matched = isHit(mat);
              return (
                <div
                  key={mat.id}
                  ref={matched ? highlightedRefEl : undefined}
                  className={cn(
                    "rounded-xl border p-4 transition-all",
                    matched
                      ? "border-[#2563EB] bg-[#EFF6FF]/60 ring-2 ring-[#BFDBFE]"
                      : "border-[#E2E8F0] bg-white"
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {meta.icon}
                      <span className="text-[13px] font-semibold text-[#0F172A]">
                        {mat.title}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {mat.isMock ? (
                        <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-semibold text-[#B45309]">
                          示例素材
                        </span>
                      ) : null}
                      <span className="font-mono-tabular text-[10px] text-[#94A3B8]">
                        {mat.timestamp}
                      </span>
                    </div>
                  </div>
                  <pre className="mt-2.5 font-sans text-[12px] leading-relaxed whitespace-pre-wrap text-[#334155]">
                    {mat.content}
                  </pre>
                </div>
              );
            })}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
