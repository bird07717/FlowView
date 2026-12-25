"use client";

import { useEffect, useRef } from "react";
import { CheckCircle2, Paperclip, Shield, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChatMessage } from "@/types/flowview";

interface ChatQueryTabProps {
  messages: ChatMessage[];
  isLoading: boolean;
  onOpenSource: (sourceRef?: string) => void;
}

export function ChatQueryTab({
  messages,
  isLoading,
  onOpenSource,
}: ChatQueryTabProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isLoading]);

  return (
    <div className="space-y-3">
      {messages.map((msg) => {
        const isUser = msg.role === "user";
        return (
          <div
            key={msg.id}
            className={cn("flex flex-col", isUser ? "items-end" : "items-start")}
          >
            <div
              className={cn(
                "max-w-[94%] rounded-xl px-3 py-2.5 text-[12px] leading-relaxed",
                isUser
                  ? "bg-[#2563EB] text-white"
                  : "border border-[#E2E8F0] bg-[#F8FAFC] text-[#1E293B]"
              )}
            >
              {!isUser ? (
                <div className="mb-1 flex items-center gap-1.5 text-[10px]">
                  {msg.engine === "deepseek" ? (
                    <span className="inline-flex items-center gap-0.5 rounded bg-[#EFF6FF] px-1.5 py-0.5 font-semibold text-[#1D4ED8]">
                      <Zap className="h-2.5 w-2.5" />
                      DeepSeek Flash
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5 rounded bg-[#FFFBEB] px-1.5 py-0.5 font-semibold text-[#B45309]">
                      <Shield className="h-2.5 w-2.5" />
                      本地规则兜底
                    </span>
                  )}
                  <span className="font-mono-tabular text-[#94A3B8]">
                    {msg.timestamp}
                  </span>
                </div>
              ) : null}

              <div className="whitespace-pre-line">
                {msg.content.replace(/\*\*/g, "")}
              </div>

              {msg.appliedSummary ? (
                <div className="mt-2 flex items-center gap-1.5 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1.5 text-[11px] font-medium text-[#047857]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>画布已热更新：{msg.appliedSummary}</span>
                </div>
              ) : null}

              {msg.citations && msg.citations.length > 0 ? (
                <div className="mt-2 space-y-1.5 border-t border-[#E2E8F0] pt-2">
                  <div className="text-[10px] font-semibold text-[#64748B]">
                    原始物料引用溯源
                  </div>
                  {msg.citations.map((cit, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onOpenSource(cit.title)}
                      className="block w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-left text-[11px] transition-colors hover:border-[#2563EB]/40 hover:bg-[#EFF6FF]/40"
                    >
                      <div className="flex items-center gap-1 font-semibold text-[#2563EB]">
                        <Paperclip className="h-2.5 w-2.5 shrink-0" />
                        <span className="truncate">{cit.title}</span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[#475569]">
                        “{cit.quote}”
                      </p>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        );
      })}

      {isLoading ? (
        <div className="flex items-center gap-2 rounded-xl border border-[#DBEAFE] bg-[#EFF6FF] px-3 py-2 text-[12px] text-[#1D4ED8]">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#2563EB]" />
          DeepSeek 正在理解指令并检索物料...
        </div>
      ) : null}

      <div ref={bottomRef} />
    </div>
  );
}
