"use client";

import Link from "next/link";
import { ArrowRight, PlaySquare, Plus, PrinterCheck, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

interface WorkspaceBannerProps {
  featuredProjectId?: string;
  onCreateProject: () => void;
}

export function WorkspaceBanner({
  featuredProjectId,
  onCreateProject,
}: WorkspaceBannerProps) {
  return (
    <section className="flowview-hero-banner relative overflow-hidden rounded-2xl px-6 py-7 text-white shadow-sm sm:px-8 sm:py-9">
      <div className="flowview-hero-grid pointer-events-none absolute inset-0 opacity-60" />
      <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#38BDF8]/20 blur-3xl" />

      <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[12px] font-medium text-sky-100 backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5 text-sky-300" />
            <span>FlowView · AI 多视角交付与防串台工作台</span>
          </div>

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-[28px] sm:leading-[1.25]">
            一份杂乱项目物料，安全编排出
            <span className="text-sky-200">业主白标、渠道报价与内部推进版</span>
          </h1>

          <p className="mt-2.5 max-w-xl text-[14px] leading-relaxed text-slate-200/90">
            专为 B2B 销售与项目交付设计：自动识别原厂身份暴露、价格串台与隐性越界口吻，内置照片↔视频时间轴联动与 A4 防截断导出闭环。
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-[12px] text-sky-100/90">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 backdrop-blur-xs">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
              三层语义防串台
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 backdrop-blur-xs">
              <PlaySquare className="h-3.5 w-3.5 text-sky-300" />
              照片↔视频跳秒联动
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 backdrop-blur-xs">
              <PrinterCheck className="h-3.5 w-3.5 text-amber-300" />
              A4 防截断导出
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 lg:shrink-0">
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
              className="h-10 rounded-lg border-white/25 bg-white/10 px-4 text-[13px] font-medium text-white backdrop-blur-sm transition-all hover:bg-white/20 hover:text-white"
            >
              <Link href={`/workspace/${featuredProjectId}`}>
                直达标杆演示：北洄河巡查
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Link>
            </Button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
