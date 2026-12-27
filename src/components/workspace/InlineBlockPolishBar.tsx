"use client";

import { useEffect, useRef, useState } from "react";
import {
  Loader2,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { BlockRewritePreset } from "@/lib/ai/local-polish-fallback";
import { cn } from "@/lib/utils";
import type { ProjectVersion } from "@/types/flowview";

interface InlineBlockPolishBarProps {
  blockId: string;
  blockLabel: string;
  text: string;
  version: ProjectVersion;
  materialsSummary: string;
  canUndo: boolean;
  popoverSide?: "bottom" | "top";
  onApplyText: (nextText: string, summary: string) => void;
  onUndo: () => void;
}

const PRESET_OPTIONS: Array<{
  preset: Exclude<BlockRewritePreset, "custom">;
  label: string;
  desc: string;
}> = [
  {
    preset: "soften",
    label: "改稳妥（去绝对承诺）",
    desc: "把写死的指标与排期改为留有核实余地的稳健措辞",
  },
  {
    preset: "concise",
    label: "精简成要点",
    desc: "保留核心信息与数字，提炼为清晰条目",
  },
  {
    preset: "desensitize",
    label: "去敏感身份与价格",
    desc: "按当前版本启用规则过滤品牌、内部称谓或金额",
  },
];

export function InlineBlockPolishBar({
  blockId,
  blockLabel,
  text,
  version,
  materialsSummary,
  canUndo,
  popoverSide = "bottom",
  onApplyText,
  onUndo,
}: InlineBlockPolishBarProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [loadingPreset, setLoadingPreset] = useState<BlockRewritePreset | null>(
    null
  );
  const [customInput, setCustomInput] = useState("");

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const runRewrite = async (
    preset: BlockRewritePreset,
    instruction?: string
  ) => {
    if (!text.trim()) {
      toast.warning(`${blockLabel}暂无内容可改写`);
      return;
    }
    if (preset === "custom" && !instruction?.trim()) {
      toast.warning("请输入微调要求");
      return;
    }

    setLoadingPreset(preset);
    try {
      const res = await fetch("/api/ai/polish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "block_rewrite",
          blockId,
          blockLabel,
          text,
          preset,
          instruction: instruction?.trim(),
          versionName: version.name,
          versionRole: version.role,
          enabledRules: version.rules.filter((r) => r.enabled),
          materialsSummary,
        }),
      });
      const data = (await res.json()) as {
        engine?: "deepseek" | "local_fallback";
        rewrittenText?: string;
        summary?: string;
        rateLimited?: boolean;
        error?: string;
      };
      if (data.rateLimited && data.error) {
        toast.warning(data.error);
      }
      if (
        typeof data.rewrittenText === "string" &&
        data.rewrittenText.trim()
      ) {
        const summary = data.summary || `已改写${blockLabel}`;
        onApplyText(data.rewrittenText, summary);
        setOpen(false);
        setCustomInput("");
        toast.success(`${summary}（可点右上角「撤回改写」恢复）`);
      } else {
        toast.error("未能生成有效改写结果，请重试");
      }
    } catch {
      toast.error("AI 改写请求失败，请稍后重试");
    } finally {
      setLoadingPreset(null);
    }
  };

  return (
    <div ref={containerRef} className="relative flex items-center gap-1">
      {canUndo ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onUndo();
          }}
          title={`撤回最近一次 AI 对「${blockLabel}」的改写`}
          className="inline-flex h-6 items-center gap-1 rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2 text-[10.5px] font-medium text-[#1D4ED8] shadow-2xs transition-colors hover:bg-[#DBEAFE]"
        >
          <RotateCcw className="h-2.5 w-2.5" />
          撤回改写
        </button>
      ) : null}

      <button
        type="button"
        disabled={Boolean(loadingPreset)}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        title={`用 AI 就地改写「${blockLabel}」`}
        className={cn(
          "inline-flex h-6 items-center gap-1 rounded-full border px-2 text-[10.5px] font-medium transition-all",
          open
            ? "border-[#2563EB] bg-[#2563EB] text-white shadow-xs opacity-100"
            : "border-[#DBEAFE] bg-white/95 text-[#1D4ED8] shadow-2xs opacity-0 group-hover/block:opacity-100 group-focus-within/block:opacity-100 hover:border-[#2563EB] hover:bg-[#EFF6FF]"
        )}
      >
        {loadingPreset ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : (
          <Sparkles className="h-3 w-3" />
        )}
        AI 改写
      </button>

      {open ? (
        <div
          onClick={(e) => e.stopPropagation()}
          className={cn(
            "absolute right-0 z-40 w-[290px] rounded-xl border border-[#CBD5E1] bg-white p-2.5 shadow-xl",
            popoverSide === "top" ? "bottom-full mb-1.5" : "top-full mt-1.5"
          )}
        >
          <div className="mb-2 flex items-center justify-between gap-2 border-b border-[#F1F5F9] pb-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F172A]">
              <Wand2 className="h-3 w-3 text-[#2563EB]" />
              就地改写 · {blockLabel}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="关闭改写浮条"
              className="rounded p-0.5 text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#475569]"
            >
              <X className="h-3 w-3" />
            </button>
          </div>

          <div className="space-y-1">
            {PRESET_OPTIONS.map((opt) => (
              <button
                key={opt.preset}
                type="button"
                disabled={Boolean(loadingPreset)}
                onClick={() => void runRewrite(opt.preset)}
                className="flex w-full items-start gap-2 rounded-lg border border-transparent px-2 py-1.5 text-left transition-colors hover:border-[#DBEAFE] hover:bg-[#EFF6FF]/70 disabled:opacity-60"
              >
                {loadingPreset === opt.preset ? (
                  <Loader2 className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin text-[#2563EB]" />
                ) : (
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-[11.5px] font-semibold text-[#0F172A]">
                    {opt.label}
                  </div>
                  <div className="text-[10px] leading-snug text-[#64748B]">
                    {opt.desc}
                  </div>
                </div>
              </button>
            ))}
          </div>

          <div className="mt-2 border-t border-[#F1F5F9] pt-2">
            <div className="flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-1 focus-within:border-[#2563EB] focus-within:bg-white">
              <input
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    void runRewrite("custom", customInput);
                  }
                }}
                disabled={Boolean(loadingPreset)}
                placeholder="一句话指令，如“更客气一点”"
                className="min-w-0 flex-1 bg-transparent text-[11.5px] text-[#0F172A] outline-none placeholder:text-[#94A3B8]"
              />
              <button
                type="button"
                disabled={Boolean(loadingPreset) || !customInput.trim()}
                onClick={() => void runRewrite("custom", customInput)}
                aria-label="执行自定义改写"
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#2563EB] text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-45"
              >
                {loadingPreset === "custom" ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Send className="h-3 w-3" />
                )}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
