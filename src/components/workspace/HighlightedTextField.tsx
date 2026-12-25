"use client";

import { useRef, useState } from "react";
import { AutoResizeTextarea } from "@/components/workspace/AutoResizeTextarea";
import { cn } from "@/lib/utils";
import type { AuditIssue } from "@/types/flowview";

interface HighlightedTextFieldProps {
  value: string;
  onChange: (next: string) => void;
  issues: AuditIssue[];
  multiline?: boolean;
  minRows?: number;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  onClickHighlight?: (issue: AuditIssue) => void;
}

interface Segment {
  text: string;
  issue?: AuditIssue;
}

function splitWithIssues(text: string, issues: AuditIssue[]): Segment[] {
  const validIssues = issues.filter(
    (i) =>
      !i.resolved &&
      i.matchedText &&
      i.matchedText.trim().length > 0 &&
      i.suggestedFix !== "SWITCH_LANDSCAPE" &&
      text.includes(i.matchedText.trim())
  );

  if (validIssues.length === 0) {
    return [{ text }];
  }

  let segments: Segment[] = [{ text }];

  for (const issue of validIssues) {
    const needle = issue.matchedText.trim();
    const nextSegments: Segment[] = [];

    for (const seg of segments) {
      if (seg.issue || !seg.text.includes(needle)) {
        nextSegments.push(seg);
        continue;
      }
      const parts = seg.text.split(needle);
      parts.forEach((part, idx) => {
        if (part) nextSegments.push({ text: part });
        if (idx < parts.length - 1) {
          nextSegments.push({ text: needle, issue });
        }
      });
    }
    segments = nextSegments;
  }

  return segments;
}

/**
 * IME-safe dual-mode field:
 * - When focused (or when there are no inline text matches), renders native <input> / <AutoResizeTextarea> so Chinese IME cursor never jumps.
 * - When blurred AND containing unresolved matched phrases, renders exact typography with Grammarly/Cursor-style inline highlighted <mark> spans.
 */
export function HighlightedTextField({
  value,
  onChange,
  issues,
  multiline = true,
  minRows = 2,
  placeholder,
  ariaLabel,
  className,
  onClickHighlight,
}: HighlightedTextFieldProps) {
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const segments = splitWithIssues(value, issues);
  const hasInlineMatch = segments.some((s) => Boolean(s.issue));

  const activateEditor = () => {
    setFocused(true);
    window.requestAnimationFrame(() => {
      if (!multiline) {
        inputRef.current?.focus();
      } else {
        const ta = wrapperRef.current?.querySelector("textarea");
        ta?.focus();
      }
    });
  };

  if (focused || !hasInlineMatch) {
    return (
      <div
        ref={wrapperRef}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      >
        {multiline ? (
          <AutoResizeTextarea
            value={value}
            onChange={onChange}
            minRows={minRows}
            placeholder={placeholder}
            ariaLabel={ariaLabel}
            className={className}
          />
        ) : (
          <input
            ref={inputRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            aria-label={ariaLabel}
            className={cn("w-full bg-transparent outline-none", className)}
          />
        )}
      </div>
    );
  }

  return (
    <div
      role="textbox"
      tabIndex={0}
      aria-label={ariaLabel}
      title="点击直接编辑正文"
      onClick={activateEditor}
      onFocus={activateEditor}
      className={cn(
        "cursor-text whitespace-pre-wrap transition-colors",
        className
      )}
    >
      {segments.map((seg, idx) => {
        if (!seg.issue) {
          return <span key={idx}>{seg.text}</span>;
        }
        const isHigh = seg.issue.severity === "high";
        return (
          <mark
            key={idx}
            onClick={(e) => {
              if (onClickHighlight && seg.issue) {
                e.stopPropagation();
                onClickHighlight(seg.issue);
              }
            }}
            title={`${seg.issue.title}（点击查看下方红绿 Diff 或采纳改写）`}
            className={cn(
              "mx-0.5 cursor-pointer rounded px-1 py-0.5 font-medium underline decoration-wavy underline-offset-4 transition-all",
              isHigh
                ? "bg-[#FEE2E2] text-[#991B1B] decoration-[#EF4444] hover:bg-[#FECACA]"
                : "bg-[#FEF3C7] text-[#92400E] decoration-[#F59E0B] hover:bg-[#FDE68A]"
            )}
          >
            {seg.text}
          </mark>
        );
      })}
    </div>
  );
}
