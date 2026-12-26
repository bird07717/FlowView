"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpen,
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
  manual: {
    label: "产品说明",
    icon: <BookOpen className="h-3.5 w-3.5 text-[#4F46E5]" />,
  },
  appended: {
    label: "追加物料",
    icon: <Paperclip className="h-3.5 w-3.5 text-[#0F172A]" />,
  },
};

function shortDirectoryLabel(mat: SourceMaterial): string {
  const base = MATERIAL_META[mat.type]?.label ?? "资料";
  const parts = mat.title.split("·");
  if (parts.length >= 2) {
    const tail = parts[1].trim().replace(/（.*?）|\(.*?\)/g, "");
    if (tail.length > 0 && tail.length <= 6) {
      return `${base}·${tail}`;
    }
  }
  return base;
}

/**
 * 精准匹配最相关的唯一一份原始物料 ID，避免按首词模糊匹配导致多卡误高亮与 ref 覆盖。
 */
function findBestMatchedMaterialId(
  materials: SourceMaterial[],
  highlightRef: string | null
): string | null {
  if (!highlightRef || materials.length === 0) return null;
  const ref = highlightRef.trim();
  if (!ref) return null;

  // 1. 精确命中 ID 或标题
  const exactId = materials.find((m) => m.id === ref);
  if (exactId) return exactId.id;

  const exactTitle = materials.find((m) => m.title === ref);
  if (exactTitle) return exactTitle.id;

  // 2. 标题包含关系
  const titleInclude = materials.find(
    (m) => m.title.includes(ref) || ref.includes(m.title)
  );
  if (titleInclude) return titleInclude.id;

  // 3. 综合评分（时间戳 + 引文 + 关键片段）
  const timeMatches = ref.match(/\b\d{1,2}:\d{2}\b/g) ?? [];
  const [, quotePart] = ref.split(/[：:]/);
  const cleanQuote = quotePart?.trim();
  const tokens = ref
    .split(/[：:，,。；;\s·|]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);

  let bestId: string | null = null;
  let bestScore = 0;

  for (const mat of materials) {
    let score = 0;

    if (cleanQuote && cleanQuote.length >= 4) {
      if (mat.content.includes(cleanQuote)) score += 10;
      else if (mat.content.includes(cleanQuote.slice(0, 6))) score += 5;
    }

    for (const tm of timeMatches) {
      if (mat.content.includes(tm)) score += 6;
      if (mat.timestamp.includes(tm)) score += 4;
    }

    for (const tok of tokens) {
      if (mat.title.includes(tok)) score += 3;
      else if (mat.content.includes(tok)) score += 2;
    }

    if (score > bestScore) {
      bestScore = score;
      bestId = mat.id;
    }
  }

  return bestScore > 0 ? bestId : null;
}

export function SourceMaterialsDrawer({
  open,
  onOpenChange,
  materials,
  highlightRef,
}: SourceMaterialsDrawerProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [activeMaterialId, setActiveMaterialId] = useState<string | null>(null);

  const scrollToMaterial = useCallback(
    (materialId: string, behavior: ScrollBehavior = "smooth") => {
      const container = scrollContainerRef.current;
      const target = itemRefs.current[materialId];
      if (!container || !target) return;

      const containerRect = container.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const nextTop =
        container.scrollTop + (targetRect.top - containerRect.top) - 12;

      container.scrollTo({
        top: Math.max(0, nextTop),
        behavior,
      });
    },
    []
  );

  // 每次打开抽屉或外部引用变化时，同步精准匹配目标物料
  useEffect(() => {
    if (!open) return;
    const matchedId = findBestMatchedMaterialId(materials, highlightRef);
    setActiveMaterialId(matchedId);
  }, [open, highlightRef, materials]);

  // 等待 Radix Portal 挂载与抽屉滑入布局稳定后执行滚动定位
  useEffect(() => {
    if (!open || !activeMaterialId) return;

    let innerRaf = 0;
    let timer = 0;
    const outerRaf = window.requestAnimationFrame(() => {
      innerRaf = window.requestAnimationFrame(() => {
        timer = window.setTimeout(() => {
          scrollToMaterial(activeMaterialId, "smooth");
        }, 120);
      });
    });

    return () => {
      window.cancelAnimationFrame(outerRaf);
      window.cancelAnimationFrame(innerRaf);
      window.clearTimeout(timer);
    };
  }, [open, activeMaterialId, materials, scrollToMaterial]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex h-full w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-[520px]"
      >
        <SheetHeader className="shrink-0 border-b border-[#E2E8F0] px-5 pt-5 pb-3.5">
          <SheetTitle className="flex items-center gap-2 text-[16px] font-semibold text-[#0F172A]">
            <Paperclip className="h-4 w-4 text-[#2563EB]" />
            原始物料溯源库 ({materials.length})
          </SheetTitle>
          <SheetDescription className="text-[12px] text-[#64748B]">
            完整归档原项目卡、现场转写、随记、微信聊天与表格附件；标有「示例素材」的文档基于原题上下文仿真还原。
          </SheetDescription>
        </SheetHeader>

        {/* Quick Jump Directory Bar */}
        {materials.length > 0 ? (
          <div className="shrink-0 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-0.5 text-[10.5px] font-medium text-[#64748B]">
                快速跳转：
              </span>
              {materials.map((mat) => {
                const isSelected = activeMaterialId === mat.id;
                return (
                  <button
                    key={mat.id}
                    type="button"
                    onClick={() => {
                      setActiveMaterialId(mat.id);
                      scrollToMaterial(mat.id, "smooth");
                    }}
                    className={cn(
                      "cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors",
                      isSelected
                        ? "border-[#2563EB] bg-[#2563EB] text-white shadow-2xs"
                        : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#93C5FD] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                    )}
                  >
                    {shortDirectoryLabel(mat)}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Native Scroll Container (min-h-0 flex-1 prevents Radix ScrollArea flex overflow lock) */}
        <div
          ref={scrollContainerRef}
          className="min-h-0 flex-1 overflow-y-auto px-4 py-4"
        >
          <div className="space-y-3 pb-8">
            {materials.map((mat) => {
              const meta = MATERIAL_META[mat.type] ?? MATERIAL_META.note;
              const matched = activeMaterialId === mat.id;
              return (
                <div
                  key={mat.id}
                  ref={(el) => {
                    itemRefs.current[mat.id] = el;
                  }}
                  className={cn(
                    "scroll-mt-3 rounded-xl border p-4 transition-all",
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
                      {matched ? (
                        <span className="rounded-full bg-[#2563EB] px-2 py-0.5 text-[10px] font-semibold text-white">
                          已定位
                        </span>
                      ) : null}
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
        </div>
      </SheetContent>
    </Sheet>
  );
}
