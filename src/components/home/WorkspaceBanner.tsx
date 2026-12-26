"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowRight,
  FileSpreadsheet,
  FolderSearch,
  Paperclip,
  RefreshCw,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { TRIAL_RAW_FRAGMENT_SAMPLES } from "@/data/seed-projects";
import { cn } from "@/lib/utils";

interface WorkspaceBannerProps {
  featuredProjectId?: string;
  resetNonce?: number;
  onStartPrompt: (payload: { prompt: string; files: File[] }) => void;
  onOpenAllProjects: () => void;
}

const SUPPORTED_EXT_RE = /\.(txt|md|json|xlsx|xls|csv)$/i;

export function WorkspaceBanner({
  featuredProjectId,
  resetNonce,
  onStartPrompt,
  onOpenAllProjects,
}: WorkspaceBannerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [prompt, setPrompt] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [trialIndex, setTrialIndex] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!resetNonce) return;
    setPrompt("");
    setFiles([]);
    setTrialIndex(null);
  }, [resetNonce]);

  const handleSubmit = () => {
    onStartPrompt({ prompt: prompt.trim(), files });
  };

  const handlePickFiles = (list: FileList | File[] | null) => {
    if (!list || list.length === 0) return;
    const valid: File[] = [];
    for (const file of Array.from(list)) {
      if (SUPPORTED_EXT_RE.test(file.name)) {
        valid.push(file);
      } else {
        toast.warning(`暂不支持该文件格式：${file.name}`);
      }
    }
    if (valid.length > 0) {
      setFiles((prev) => [...prev, ...valid]);
    }
  };

  const handleFillTrialSample = () => {
    const nextIdx =
      trialIndex === null
        ? 0
        : (trialIndex + 1) % TRIAL_RAW_FRAGMENT_SAMPLES.length;
    const sample = TRIAL_RAW_FRAGMENT_SAMPLES[nextIdx];
    if (!sample) return;
    setTrialIndex(nextIdx);
    setPrompt(sample.rawText);
  };

  const activeSample =
    trialIndex !== null ? TRIAL_RAW_FRAGMENT_SAMPLES[trialIndex] : null;

  return (
    <section className="flowview-hero-banner relative overflow-hidden rounded-3xl border border-[#DBEAFE]/90 px-5 py-9 sm:px-10 sm:py-11">
      {/* Light pearl-indigo flowing glass banner artwork */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/hero-banner-bg.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />
      {/* Gentle bright halo at center so typography & prompt bar pop effortlessly */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 68% 60% at 50% 44%, rgba(255,255,255,0.68) 0%, rgba(255,255,255,0.12) 72%, rgba(255,255,255,0) 100%)",
        }}
      />

      <div className="relative z-10 mx-auto flex max-w-[720px] flex-col items-center text-center">
        {/* Subtle brand pill */}
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#DBEAFE] bg-white/80 px-3.5 py-1 text-[11.5px] font-medium text-[#3B5BDB] shadow-[0_1px_2px_rgba(37,99,235,0.06)] backdrop-blur-sm">
          <Sparkles className="h-3 w-3 text-[#6366F1]" />
          <span>FlowView · AI 项目工作台</span>
        </div>

        {/* Crisp centered heading */}
        <h1 className="mt-4 text-[26px] leading-[1.25] font-bold tracking-tight text-[#0F172A] sm:text-[32px]">
          今天想处理哪个项目？
        </h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-[#475569]">
          把零散记录整理成给不同人的交付稿，发前自动查漏纠错
        </p>

        {/* Live floating Command Bar (always opens configuration form on submit) */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handlePickFiles(e.dataTransfer.files);
          }}
          className={cn(
            "flowview-command-shadow mt-6 w-full rounded-2xl p-3 text-left backdrop-blur-md transition-all duration-200 sm:p-3.5",
            isDragging
              ? "border-2 border-dashed border-[#2563EB] bg-[#EFF6FF]/95"
              : "bg-white/95"
          )}
        >
          {activeSample ? (
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DBEAFE] bg-[#EFF6FF]/85 px-2.5 py-1.5 text-[11px]">
              <span className="font-medium text-[#1D4ED8]">
                ⚡ 已载入{activeSample.chipLabel}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleFillTrialSample}
                  className="inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:underline"
                >
                  <RefreshCw className="h-2.5 w-2.5" />
                  换一组样例
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPrompt("");
                    setTrialIndex(null);
                  }}
                  aria-label="清空试跑原料"
                  className="text-[#64748B] hover:text-[#0F172A]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : null}

          <textarea
            value={prompt}
            onChange={(e) => {
              setPrompt(e.target.value);
              if (trialIndex !== null) setTrialIndex(null);
            }}
            onKeyDown={(e) => {
              if (
                (e.metaKey || e.ctrlKey) &&
                e.key === "Enter" &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            rows={prompt.includes("\n") ? 5 : 2}
            placeholder="粘贴聊天记录、需求或发稿要求，也可拖入表格/文档，点击开始整理将自动归纳建项"
            className="min-h-[52px] w-full resize-none border-0 bg-transparent px-1.5 py-1 text-[13.5px] leading-relaxed text-[#0F172A] outline-none placeholder:text-[#94A3B8]"
          />

          {/* Selected files preview chips */}
          {files.length > 0 ? (
            <div className="mt-1.5 flex flex-wrap gap-1.5 px-1">
              {files.map((file, idx) => (
                <span
                  key={`${file.name}-${idx}`}
                  className="inline-flex items-center gap-1 rounded-full border border-[#DBEAFE] bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-medium text-[#1D4ED8]"
                >
                  <FileSpreadsheet className="h-3 w-3" />
                  <span className="max-w-[160px] truncate">{file.name}</span>
                  <button
                    type="button"
                    aria-label={`移除文件 ${file.name}`}
                    onClick={() =>
                      setFiles((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="opacity-70 hover:opacity-100"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          ) : null}

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".txt,.md,.json,.xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => {
                  handlePickFiles(e.target.files);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-[12px] font-medium text-[#475569] transition-colors hover:border-[#BFDBFE] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
              >
                <Paperclip className="h-3.5 w-3.5" />
                添加表格 / 文档
              </button>

              <button
                type="button"
                onClick={handleFillTrialSample}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#DBEAFE] bg-[#EFF6FF]/80 px-2.5 text-[12px] font-medium text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE]"
              >
                <Wand2 className="h-3.5 w-3.5 text-[#4F46E5]" />
                {trialIndex === null ? "填入碎片原料试跑" : "切换试跑原料"}
              </button>
            </div>

            <button
              type="button"
              onClick={handleSubmit}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#2563EB] to-[#4F46E5] px-4 text-[12.5px] font-semibold text-white shadow-sm transition-all hover:opacity-95 hover:shadow-md active:scale-[0.99]"
              )}
            >
              <Sparkles className="h-3.5 w-3.5" />
              开始整理
            </button>
          </div>
        </div>

        {/* 3 delicate starter chips below command bar */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {featuredProjectId ? (
            <Link
              href={`/workspace/${featuredProjectId}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/90 bg-white/75 px-3.5 py-1.5 text-[12px] font-medium text-[#1E293B] shadow-[0_1px_2px_rgba(15,23,42,0.04)] backdrop-blur-sm transition-all hover:border-[#BFDBFE] hover:bg-white hover:text-[#2563EB]"
            >
              <Sparkles className="h-3 w-3 text-[#2563EB]" />
              体验标杆：北洄河桥梁巡查
              <ArrowRight className="h-3 w-3 opacity-70" />
            </Link>
          ) : null}

          <button
            type="button"
            onClick={handleFillTrialSample}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/90 bg-white/75 px-3.5 py-1.5 text-[12px] font-medium text-[#334155] shadow-[0_1px_2px_rgba(15,23,42,0.04)] backdrop-blur-sm transition-all hover:border-[#BFDBFE] hover:bg-white hover:text-[#2563EB]"
          >
            <Wand2 className="h-3 w-3 text-[#6366F1]" />
            一键载入真实销售碎片试跑
          </button>

          <button
            type="button"
            onClick={onOpenAllProjects}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/90 bg-white/75 px-3.5 py-1.5 text-[12px] font-medium text-[#334155] shadow-[0_1px_2px_rgba(15,23,42,0.04)] backdrop-blur-sm transition-all hover:border-[#BFDBFE] hover:bg-white hover:text-[#2563EB]"
          >
            <FolderSearch className="h-3 w-3 text-[#64748B]" />
            搜索全部项目
          </button>
        </div>
      </div>
    </section>
  );
}
