"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface AutoResizeTextareaProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  minRows?: number;
  readOnly?: boolean;
  ariaLabel?: string;
}

/**
 * 中文 IME 安全的受控自适应高度 textarea：
 * 严禁在 contentEditable 内部动态包裹 React 高亮 span，防止拼音选词时光标跳回段首。
 */
export function AutoResizeTextarea({
  value,
  onChange,
  placeholder,
  className,
  minRows = 1,
  readOnly = false,
  ariaLabel,
}: AutoResizeTextareaProps) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={minRows}
      readOnly={readOnly}
      aria-label={ariaLabel}
      className={cn(
        "w-full resize-none overflow-hidden border-0 bg-transparent p-0 outline-none focus:ring-0",
        className
      )}
    />
  );
}
