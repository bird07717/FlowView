"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  FileSpreadsheet,
  FolderSearch,
  Paperclip,
  Sparkles,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface WorkspaceBannerProps {
  featuredProjectId?: string;
  onStartPrompt: (payload: { prompt: string; files: File[] }) => void;
  onStartSample: () => void;
  onOpenAllProjects: () => void;
}

export function WorkspaceBanner({
  featuredProjectId,
  onStartPrompt,
  onStartSample,
  onOpenAllProjects,
}: WorkspaceBannerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [prompt, setPrompt] = useState("");
  const [files, setFiles] = useState<File[]>([]);

  const handleSubmit = () => {
    onStartPrompt({ prompt: prompt.trim(), files });
    setPrompt("");
    setFiles([]);
  };

  const handlePickFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    setFiles((prev) => [...prev, ...Array.from(list)]);
  };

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

      <div className="relative z-10 mx-auto flex max-w-[700px] flex-col items-center text-center">
        {/* Subtle brand pill */}
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#DBEAFE] bg-white/80 px-3.5 py-1 text-[11.5px] font-medium text-[#3B5BDB] shadow-[0_1px_2px_rgba(37,99,235,0.06)] backdrop-blur-sm">
          <Sparkles className="h-3 w-3 text-[#6366F1]" />
          <span>FlowView · 多视角交付与防串台工作台</span>
        </div>

        {/* Crisp centered heading */}
        <h1 className="mt-4 text-[26px] leading-[1.25] font-bold tracking-tight text-[#0F172A] sm:text-[32px]">
          今天想编排哪份多视角交付件？
        </h1>

        {/* Live floating Prompt-to-Workspace Command Bar */}
        <div className="flowview-command-shadow mt-6 w-full rounded-2xl bg-white/95 p-3 text-left backdrop-blur-md transition-shadow duration-200 sm:p-3.5">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            rows={2}
            placeholder="粘贴微信聊天记录、手机随记，或输入项目名称开始编排..."
            className="min-h-[48px] w-full resize-none border-0 bg-transparent px-1.5 py-1 text-[14px] leading-relaxed text-[#0F172A] outline-none placeholder:text-[#94A3B8]"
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
            <div className="flex items-center gap-2">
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
                上传 Excel / 文本
              </button>
              <span className="hidden text-[11px] text-[#94A3B8] sm:inline">
                自动拆分 业主 / 渠道 / 内部版
              </span>
            </div>

            <button
              type="button"
              onClick={handleSubmit}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#2563EB] to-[#4F46E5] px-4 text-[12.5px] font-semibold text-white shadow-sm transition-all hover:opacity-95 hover:shadow-md active:scale-[0.99]"
              )}
            >
              <Sparkles className="h-3.5 w-3.5" />
              开始编排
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
            onClick={onStartSample}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/90 bg-white/75 px-3.5 py-1.5 text-[12px] font-medium text-[#334155] shadow-[0_1px_2px_rgba(15,23,42,0.04)] backdrop-blur-sm transition-all hover:border-[#BFDBFE] hover:bg-white hover:text-[#2563EB]"
          >
            <FileSpreadsheet className="h-3 w-3 text-[#6366F1]" />
            一键填入样例建项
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
