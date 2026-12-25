"use client";

import { Compass, X } from "lucide-react";

interface QuickTourBannerProps {
  onDismiss: () => void;
}

export function QuickTourBanner({ onDismiss }: QuickTourBannerProps) {
  return (
    <section className="relative rounded-xl border border-[#DBEAFE] bg-gradient-to-r from-[#EFF6FF] via-[#F8FAFC] to-[#FFFFFF] px-5 py-4">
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
            首次体验快速导览
          </h3>
          <div className="space-y-1 text-[12px] leading-relaxed text-[#475569]">
            <p>
              <span className="mr-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#2563EB] text-[10px] font-bold text-white">
                1
              </span>
              点击「<strong>北洄河跨河桥梁水下巡查</strong>」进入标杆工作页，查看 3 个受众版本、预埋串台风险与待拆雷清单（Phase 2–3 将完整解锁左 70% 编辑与右 30% DeepSeek 审校）。
            </p>
            <p>
              <span className="mr-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#2563EB] text-[10px] font-bold text-white">
                2
              </span>
              点击右上角「<strong>+ 新建项目</strong>」可配置多版本注意事项并导入 <code>.xlsx</code> / 文本，体验一键填入样例快速建项并自动归入首页。
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
