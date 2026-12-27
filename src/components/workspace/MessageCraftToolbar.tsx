"use client";

import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { runLocalMessageCraft } from "@/lib/ai/local-polish-fallback";
import { cn } from "@/lib/utils";
import type { Project, ProjectGap, ProjectVersion } from "@/types/flowview";

export type CraftTone = "concise" | "polite";

interface MessageCraftToolbarProps {
  kind: "companion" | "followup";
  project: Project;
  version?: ProjectVersion;
  gap?: ProjectGap;
  compact?: boolean;
  onResult: (nextMessage: string) => void;
}

export function MessageCraftToolbar({
  kind,
  project,
  version,
  gap,
  compact = false,
  onResult,
}: MessageCraftToolbarProps) {
  const [tone, setTone] = useState<CraftTone>("concise");
  const [loading, setLoading] = useState(false);

  const handleToneSwitch = (nextTone: CraftTone) => {
    setTone(nextTone);
    const local = runLocalMessageCraft({
      kind,
      tone: nextTone,
      project,
      version,
      gap,
    });
    onResult(local.message);
  };

  const handleAiCraft = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ai/polish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "message_craft",
          kind,
          tone,
          project,
          version,
          gap,
        }),
      });
      const data = (await res.json()) as {
        engine?: "deepseek" | "local_fallback";
        message?: string;
        rateLimited?: boolean;
        error?: string;
      };
      if (data.rateLimited && data.error) {
        toast.warning(data.error);
      }
      if (typeof data.message === "string" && data.message.trim()) {
        onResult(data.message.trim());
        toast.success(
          data.engine === "deepseek"
            ? "AI 已结合文稿正文重新润色话术"
            : "已按最新文稿状态更新话术"
        );
      } else {
        toast.error("未能生成话术，请重试");
      }
    } catch {
      toast.error("话术生成请求失败，请稍后重试");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 text-[10px] font-medium">
        {(
          [
            { key: "concise", label: "干练简短" },
            { key: "polite", label: "礼貌周全" },
          ] as const
        ).map((opt) => (
          <button
            key={opt.key}
            type="button"
            disabled={loading}
            onClick={() => handleToneSwitch(opt.key)}
            className={cn(
              "rounded-md px-1.5 py-0.5 transition-colors",
              tone === opt.key
                ? "bg-white text-[#1D4ED8] shadow-2xs"
                : "text-[#64748B] hover:text-[#0F172A]"
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        disabled={loading}
        onClick={() => void handleAiCraft()}
        className={cn(
          "inline-flex items-center gap-1 rounded-lg border border-[#C7D2FE] bg-[#EEF2FF] font-semibold text-[#4338CA] transition-colors hover:border-[#818CF8] hover:bg-[#4F46E5] hover:text-white disabled:opacity-60",
          compact ? "h-6 px-2 text-[10px]" : "h-7 px-2.5 text-[11px]"
        )}
      >
        {loading ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : (
          <Sparkles className="h-3 w-3" />
        )}
        {loading ? "AI 改写中..." : "AI 结合正文重写"}
      </button>
    </div>
  );
}
