"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  Lock,
  PlaySquare,
  Plus,
  PrinterCheck,
  ShieldCheck,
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
    badge: "text-sky-100 bg-sky-500/20 border-sky-300/30",
    name: "业主白标版",
    desc: "去原厂 · 禁报价 · 可跳秒",
  },
  {
    dot: "bg-[#FBBF24]",
    badge: "text-amber-100 bg-amber-500/20 border-amber-300/30",
    name: "渠道报价版",
    desc: "锁抬头 · 待定项挂起",
  },
  {
    dot: "bg-[#C084FC]",
    badge: "text-violet-100 bg-violet-500/20 border-violet-300/30",
    name: "内部推进版",
    desc: "核价 Diff · 商机拆分",
  },
];

export function WorkspaceBanner({
  featuredProjectId,
  onCreateProject,
}: WorkspaceBannerProps) {
  return (
    <section className="flowview-hero-banner relative overflow-hidden rounded-2xl px-6 py-7 text-white shadow-sm sm:px-8 sm:py-8">
      {/* High-res deep-ocean indigo silk ribbon & sonar contour artwork */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 360"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <defs>
          <linearGradient id="fvBase" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#091124" />
            <stop offset="48%" stopColor="#142B6E" />
            <stop offset="100%" stopColor="#0369A1" />
          </linearGradient>
          <radialGradient id="fvGlowCyan" cx="84%" cy="18%" r="48%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.46" />
            <stop offset="55%" stopColor="#0284C7" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#0284C7" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="fvGlowIndigo" cx="62%" cy="95%" r="50%">
            <stop offset="0%" stopColor="#6366F1" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#312E81" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="fvRibbonA" x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
            <stop offset="45%" stopColor="#38BDF8" stopOpacity="0.22" />
            <stop offset="80%" stopColor="#818CF8" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#E0F2FE" stopOpacity="0.06" />
          </linearGradient>
          <linearGradient id="fvRibbonB" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#2563EB" stopOpacity="0" />
            <stop offset="55%" stopColor="#0EA5E9" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.04" />
          </linearGradient>
        </defs>

        <rect width="1200" height="360" fill="url(#fvBase)" />
        <rect width="1200" height="360" fill="url(#fvGlowCyan)" />
        <rect width="1200" height="360" fill="url(#fvGlowIndigo)" />

        {/* Subtle topographic sonar contours evoking underwater precision */}
        <g fill="none" stroke="#7DD3FC" strokeOpacity="0.11" strokeWidth="1.2">
          <ellipse cx="980" cy="110" rx="150" ry="74" transform="rotate(-14 980 110)" />
          <ellipse cx="980" cy="110" rx="235" ry="118" transform="rotate(-14 980 110)" />
          <ellipse cx="980" cy="110" rx="330" ry="168" transform="rotate(-14 980 110)" />
          <ellipse cx="980" cy="110" rx="435" ry="222" transform="rotate(-14 980 110)" />
        </g>

        {/* Translucent flowing silk light ribbons */}
        <path
          d="M 240 360 C 460 220, 660 290, 880 140 C 1020 45, 1120 75, 1220 20 L 1220 190 C 1070 220, 950 265, 760 295 C 580 325, 440 360, 240 360 Z"
          fill="url(#fvRibbonA)"
        />
        <path
          d="M 380 360 C 590 270, 740 120, 980 190 C 1090 222, 1160 155, 1220 110 L 1220 360 Z"
          fill="url(#fvRibbonB)"
        />
        <path
          d="M 300 320 C 510 195, 710 260, 930 105 C 1050 20, 1140 50, 1210 10"
          fill="none"
          stroke="#BAE6FD"
          strokeOpacity="0.22"
          strokeWidth="1.2"
        />
      </svg>

      {/* Left-heavy scrim for crisp white typography */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(96deg, rgba(9,17,36,0.72) 0%, rgba(11,18,40,0.42) 48%, rgba(11,18,40,0.08) 100%)",
        }}
      />

      <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Value Prop + CTAs */}
        <div className="max-w-[590px]">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[12px] font-medium text-sky-100 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-sky-300" />
            <span>FlowView · AI 多视角交付与防串台工作台</span>
          </div>

          <h1 className="mt-4 text-[24px] leading-[1.3] font-bold tracking-tight text-white sm:text-[28px]">
            一份杂乱项目物料，
            <br className="hidden sm:block" />
            <span className="bg-gradient-to-r from-white via-sky-100 to-sky-300 bg-clip-text text-transparent">
              安全编排三方交付视角
            </span>
          </h1>

          <p className="mt-2.5 max-w-[510px] text-[13.5px] leading-relaxed text-slate-200/90">
            专为 B2B 销售与项目交付设计：自动拦截原厂身份暴露、价格串台与隐性越界口吻，内置照片↔视频时间轴联动与 A4 横向防截断导出。
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Button
              onClick={onCreateProject}
              size="lg"
              className="h-10 rounded-lg bg-white px-5 text-[13px] font-semibold text-[#0F172A] shadow-sm transition-all hover:bg-sky-50"
            >
              <Plus className="mr-1 h-4 w-4 text-[#2563EB]" />
              新建项目并 AI 解析
            </Button>

            {featuredProjectId ? (
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-10 rounded-lg border-white/25 bg-white/10 px-4 text-[13px] font-medium text-white backdrop-blur-md transition-all hover:bg-white/20 hover:text-white"
              >
                <Link href={`/workspace/${featuredProjectId}`}>
                  直达标杆演示：北洄河巡查
                  <ArrowRight className="ml-1.5 h-4 w-4" />
                </Link>
              </Button>
            ) : null}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] font-medium text-slate-200/95">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
              DeepSeek 三层防串台
            </span>
            <span className="inline-flex items-center gap-1.5">
              <PlaySquare className="h-3.5 w-3.5 text-sky-300" />
              照片↔视频跳秒联动
            </span>
            <span className="inline-flex items-center gap-1.5">
              <PrinterCheck className="h-3.5 w-3.5 text-amber-300" />
              A4 防截断导出
            </span>
          </div>
        </div>

        {/* Right: Glassmorphic "One Source → Three Isolated Views" Miniature Card */}
        <div className="hidden w-[332px] shrink-0 rounded-2xl border border-white/18 bg-[#0F172A]/45 p-4 shadow-xl backdrop-blur-md lg:block">
          <div className="flex items-center justify-between border-b border-white/12 pb-2.5 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-100">
              <FileSpreadsheet className="h-3.5 w-3.5 text-sky-300" />
              1 份原始物料 · 智能隔离
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
              <CheckCircle2 className="h-2.5 w-2.5" />
              防串台
            </span>
          </div>

          <div className="mt-3 space-y-2">
            {PREVIEW_LANES.map((lane) => (
              <div
                key={lane.name}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/8 px-3 py-2 transition-colors hover:bg-white/12"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${lane.dot}`} />
                  <span className="truncate text-[12px] font-semibold text-white">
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

          <div className="mt-3 flex items-center justify-between text-[10.5px] text-slate-200/85">
            <span className="inline-flex items-center gap-1">
              <Lock className="h-3 w-3 text-sky-300" />
              微信 · 随记 · Excel 溯源绑定
            </span>
            <span className="font-mono-tabular text-sky-200">PDF / DOCX</span>
          </div>
        </div>
      </div>
    </section>
  );
}
