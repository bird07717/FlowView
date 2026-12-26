"use client";

import * as React from "react";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface GlassTabOption<T extends string> {
  value: T;
  label: React.ReactNode;
  badge?: React.ReactNode;
  title?: string;
}

interface GlassSlidingTabsProps<T extends string> {
  options: GlassTabOption<T>[];
  value: T;
  onValueChange: (next: T) => void;
  variant?: "crystal" | "accent";
  size?: "xs" | "sm" | "md";
  fullWidth?: boolean;
  className?: string;
  ariaLabel?: string;
}

const SIZE_CLASSES: Record<"xs" | "sm" | "md", { track: string; item: string; thumbInset: string }> = {
  xs: {
    track: "rounded-[10px] p-[3px]",
    item: "h-[26px] rounded-[7px] px-2 text-[11px]",
    thumbInset: "top-[3px] bottom-[3px] rounded-[7px]",
  },
  sm: {
    track: "rounded-[11px] p-[3px]",
    item: "h-[30px] rounded-[8px] px-2.5 text-[11.5px]",
    thumbInset: "top-[3px] bottom-[3px] rounded-[8px]",
  },
  md: {
    track: "rounded-xl p-[3.5px]",
    item: "h-[32px] rounded-[8.5px] px-3 text-[12px]",
    thumbInset: "top-[3.5px] bottom-[3.5px] rounded-[8.5px]",
  },
};

/**
 * 零重型依赖的液态玻璃滑动 Tab / 分段控件原语。
 * 参考 motion-primitives / animate-ui / liquid-glass 的物理滑动滑块范式：
 * 使用 ResizeObserver + translate3d GPU 变换实现 60fps 弹性滑行。
 */
export function GlassSlidingTabs<T extends string>({
  options,
  value,
  onValueChange,
  variant = "crystal",
  size = "md",
  fullWidth = false,
  className,
  ariaLabel,
}: GlassSlidingTabsProps<T>) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{
    left: number;
    width: number;
    visible: boolean;
  }>({ left: 0, width: 0, visible: false });
  const [ready, setReady] = useState(false);

  const measure = useCallback(() => {
    const activeEl = itemRefs.current[value];
    if (!activeEl) {
      setIndicator((prev) => ({ ...prev, visible: false }));
      return;
    }
    const left = activeEl.offsetLeft;
    const width = activeEl.offsetWidth;
    setIndicator((prev) => {
      if (prev.left === left && prev.width === width && prev.visible) {
        return prev;
      }
      return { left, width, visible: width > 0 };
    });
  }, [value]);

  useLayoutEffect(() => {
    measure();
    const raf = window.requestAnimationFrame(() => {
      setReady(true);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [measure, options.length]);

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(track);
    Object.values(itemRefs.current).forEach((el) => {
      if (el) ro.observe(el);
    });
    return () => ro.disconnect();
  }, [measure, options]);

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const delta = e.key === "ArrowRight" ? 1 : -1;
    const nextIdx = (idx + delta + options.length) % options.length;
    const nextOpt = options[nextIdx];
    if (!nextOpt) return;
    onValueChange(nextOpt.value);
    itemRefs.current[nextOpt.value]?.focus();
  };

  const sz = SIZE_CLASSES[size];

  return (
    <div
      ref={trackRef}
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "flowview-glass-track relative items-center gap-0.5 select-none",
        fullWidth ? "flex w-full" : "inline-flex",
        sz.track,
        className
      )}
    >
      {/* Floating Liquid Glass Indicator Thumb */}
      <span
        aria-hidden="true"
        className={cn(
          "flowview-glass-slider-indicator pointer-events-none absolute left-0 z-0 will-change-transform",
          sz.thumbInset,
          variant === "accent"
            ? "flowview-glass-thumb-accent"
            : "flowview-glass-thumb",
          ready &&
            "transition-[transform,width,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]",
          indicator.visible ? "opacity-100" : "opacity-0"
        )}
        style={{
          transform: `translate3d(${indicator.left}px, 0, 0)`,
          width: `${indicator.width}px`,
        }}
      />

      {options.map((opt, idx) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              itemRefs.current[opt.value] = el;
            }}
            type="button"
            role="tab"
            title={opt.title}
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onValueChange(opt.value)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={cn(
              "relative z-10 inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40",
              fullWidth && "min-w-0 flex-1",
              sz.item,
              variant === "accent"
                ? isActive
                  ? "font-semibold text-white"
                  : "text-[#475569] hover:text-[#0F172A]"
                : isActive
                  ? "font-semibold text-[#0F172A]"
                  : "text-[#64748B] hover:text-[#0F172A]"
            )}
          >
            {opt.label}
            {opt.badge}
          </button>
        );
      })}
    </div>
  );
}
