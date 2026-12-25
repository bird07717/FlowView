"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  Plus,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface WorkspaceBannerProps {
  featuredProjectId?: string;
  onCreateProject: () => void;
}

const PREVIEW_LANES = [
  {
    dot: "bg-[#38BDF8]",
    badge: "text-sky-100 bg-sky-400/18 border-sky-300/25",
    name: "业主白标版",
    desc: "去原厂 · 禁报价",
  },
  {
    dot: "bg-[#FBBF24]",
    badge: "text-amber-100 bg-amber-400/18 border-amber-300/25",
    name: "渠道报价版",
    desc: "锁抬头 · 挂配件",
  },
  {
    dot: "bg-[#C084FC]",
    badge: "text-violet-100 bg-violet-400/18 border-violet-300/25",
    name: "内部推进版",
    desc: "核价 Diff · 商机",
  },
];

export function WorkspaceBanner({
  featuredProjectId,
  onCreateProject,
}: WorkspaceBannerProps) {
  return (
    <section className="flowview-hero-banner relative overflow-hidden rounded-2xl px-7 py-6 text-white shadow-sm sm:px-9 sm:py-7">
      {/* User-provided deep ocean indigo silk-wave artwork */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/hero-banner-bg.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right"
      />
      {/* Subtle left-side scrim: keeps white text crisp while letting cyan ribbons shine */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(96deg, rgba(4,14,34,0.45) 0%, rgba(4,14,34,0.16) 50%, rgba(4,14,34,0.02) 100%)",
        }}
      />

      <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Ultra-clean, minimal 3-layer typography */}
        <div className="max-w-[540px]">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/18 bg-white/8 px-3 py-1 text-[11.5px] font-medium text-sky-100 backdrop-blur-sm">
            <Sparkles className="h-3 w-3 text-sky-300" />
            <span>FlowView · AI 多视角交付工作台</span>
          </div>

          <h1 className="mt-3.5 text-[24px] leading-[1.25] font-bold tracking-tight text-white sm:text-[29px]">
            一份物料，安全编排三方视角
          </h1>

          <p className="mt-2 text-[13px] font-medium tracking-wide text-sky-100/80">
            三层语义防串台 · 影像跳秒联动 · A4 防截断导出
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <Button
              onClick={onCreateProject}
              size="lg"
              className="h-9.5 rounded-lg bg-white px-4.5 text-[13px] font-semibold text-[#0B1733] shadow-sm transition-all hover:bg-sky-50"
            >
              <Plus className="mr-1 h-4 w-4 text-[#0284C7]" />
              新建项目
            </Button>

            {featuredProjectId ? (
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-9.5 rounded-lg border-white/25 bg-white/10 px-4 text-[13px] font-medium text-white backdrop-blur-sm transition-all hover:bg-white/20 hover:text-white"
              >
                <Link href={`/workspace/${featuredProjectId}`}>
                  体验标杆演示
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </Link>
              </Button>
            ) : null}
          </div>
        </div>

        {/* Right: Compact translucent glass card letting ribbons show through */}
        <div className="hidden w-[292px] shrink-0 rounded-2xl border border-white/15 bg-[#061430]/34 p-3.5 shadow-lg backdrop-blur-md lg:block">
          <div className="flex items-center justify-between border-b border-white/10 pb-2 text-[10.5px]">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-100">
              <FileSpreadsheet className="h-3.5 w-3.5 text-sky-300" />
              一稿三视 · 物理隔离
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-200">
              <CheckCircle2 className="h-2.5 w-2.5" />
              已脱敏
            </span>
          </div>

          <div className="mt-2.5 space-y-1.5">
            {PREVIEW_LANES.map((lane) => (
              <div
                key={lane.name}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/7 px-2.5 py-1.5 transition-colors hover:bg-white/12"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${lane.dot}`} />
                  <span className="truncate text-[11.5px] font-semibold text-white">
                    {lane.name}
                  </span>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${lane.badge}`}
                >
                  {lane.desc}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
