"use client";

import { Compass, X } from "lucide-react";

interface QuickTourBannerProps {
  onDismiss: () => void;
}

export function QuickTourBanner({ onDismiss }: QuickTourBannerProps) {
  return (
    <section className="relative rounded-2xl border border-[#E2E8F0] bg-white/85 px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <button
        type="button"
        onClick={onDismiss}
        aria-label="关闭快速导览"
        className="absolute top-3.5 right-3.5 inline-flex h-7 w-7 items-center justify-center rounded-md text-[#64748B] transition-colors hover:bg-white hover:text-[#0F172A]"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="flex items-start gap-3 pr-8">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563EB]/10 text-[#2563EB]">
          <Compass className="h-4 w-4" />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-[13px] font-semibold text-[#0F172A]">
            核心亮点快速导览
          </h3>
          <div className="space-y-1 text-[12px] leading-relaxed text-[#475569]">
            <p>
              <span className="mr-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#2563EB] text-[10px] font-bold text-white">
                1
              </span>
              点进「<strong>北洄河跨河桥梁水下巡查</strong>」，顶部一键切换「<strong>多视角隔离对照</strong>」矩阵，体验行内波浪线高亮 + 红绿 Diff 脱敏撤回、视频跳秒联动及对外伴随发送话术包。
            </p>
            <p>
              <span className="mr-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#2563EB] text-[10px] font-bold text-white">
                2
              </span>
              在工作台右侧点击「<strong>追加内容</strong>」输入补充信息，查看<strong>跨视角联动分发路线图</strong>并一键更新多版本；或在首页点击「<strong>填入碎片原料试跑</strong>」➔「<strong>开始编排</strong>」进入表单核对建项。
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
