"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Compass,
  Film,
  Layers,
  MessageSquarePlus,
  Printer,
  ShieldCheck,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ScenarioStoryGuideProps {
  placement?: "home" | "workspace";
  variant?: "floating" | "sidebar-dock" | "toolbar-pill";
  /** 当前若已在 ct-26110 工作台内，可直接触发页内联动免刷新跳转 */
  inFeaturedWorkspace?: boolean;
  onAfterNavigate?: () => void;
  onStepOpenMaterials?: () => void;
  onStepFocusClientAudit?: () => void;
  onStepSimulateEveningWechat?: (text: string) => void;
  onStepInspectPrintAndShare?: () => void;
}

const EVENING_WECHAT_TEXT =
  "刚确认一线作业人员需求：选配确定加一个「水下定位信标附件」（按目录价 1.5 万算进沅砺那份渠道报价里）。另外周一给袁工看的那页样例里，千万别提“南渡桥”三个字，中心这次只批了望桐桥专项经费。";

export function ScenarioStoryGuide({
  placement = "workspace",
  variant = "floating",
  inFeaturedWorkspace = false,
  onAfterNavigate,
  onStepOpenMaterials,
  onStepFocusClientAudit,
  onStepSimulateEveningWechat,
  onStepInspectPrintAndShare,
}: ScenarioStoryGuideProps) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!open || (variant !== "sidebar-dock" && variant !== "toolbar-pill")) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        panelRef.current &&
        !panelRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open, variant]);

  const navigateWithHook = (url: string) => {
    onAfterNavigate?.();
    router.push(url);
  };

  const steps = [
    {
      time: "12/18 14:10 · 现场刚回",
      title: "碎片资料入库与三方分稿",
      desc: "查看贺旭微信、小许仅填 P07 的原始空表与 11:58 手机随记，看同一份记录如何拆给业主、渠道与内部。",
      btnLabel: "看原始资料与三方版本",
      icon: <Layers className="h-3.5 w-3.5 text-[#2563EB]" />,
      onAction: () => {
        setOpen(false);
        if (inFeaturedWorkspace && onStepOpenMaterials) {
          onStepOpenMaterials();
          return;
        }
        navigateWithHook("/workspace/ct-26110?openMaterials=1");
      },
    },
    {
      time: "12/18 15:00 · 发前核对",
      title: "业主样页防穿帮与页眉状态确认",
      desc: "揪出给袁工样页里残留的原厂名称与 6.8 万打包价，确认页眉已标「版式确认样页」。",
      btnLabel: "去业主版做发前检查",
      icon: <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" />,
      onAction: () => {
        setOpen(false);
        if (inFeaturedWorkspace && onStepFocusClientAudit) {
          onStepFocusClientAudit();
          return;
        }
        navigateWithHook("/workspace/ct-26110?version=ver-b-client");
      },
    },
    {
      time: "12/18 20:15 · 晚间新消息",
      title: "贺旭补报配件微信分流更新",
      desc: "模拟晚间收到贺旭确认增配定位信标（+1.5 万）且业主页禁提南渡桥，按各版本权限自动分流改稿。",
      btnLabel: "模拟收到晚间新微信",
      icon: <MessageSquarePlus className="h-3.5 w-3.5 text-[#7C3AED]" />,
      onAction: () => {
        setOpen(false);
        if (inFeaturedWorkspace && onStepSimulateEveningWechat) {
          onStepSimulateEveningWechat(EVENING_WECHAT_TEXT);
          return;
        }
        navigateWithHook(
          `/workspace/ct-26110?appendNote=${encodeURIComponent(EVENING_WECHAT_TEXT)}`
        );
      },
    },
    {
      time: "12/22 17:33 · 售后返工",
      title: "修纵向打印缺列 & 物理隔离外发",
      desc: "解决许工打印缺失最右列问题，一键切 A4 横向 1 页容纳，编辑去敏文件名导出或新窗口体验客户隔离链接。",
      btnLabel: "定位宽表排版与导出",
      icon: <Printer className="h-3.5 w-3.5 text-[#D97706]" />,
      onAction: () => {
        setOpen(false);
        if (inFeaturedWorkspace && onStepInspectPrintAndShare) {
          onStepInspectPrintAndShare();
          return;
        }
        navigateWithHook(
          "/workspace/ct-26110?version=ver-b-client&locate=inspectionRows&printCheck=1"
        );
      },
    },
  ];

  const guidePanel = open ? (
    <div
      ref={panelRef}
      className={cn(
        "overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white shadow-[0_18px_48px_-12px_rgba(15,23,42,0.28)]",
        variant === "sidebar-dock"
          ? "fixed bottom-16 left-3 z-50 w-[356px] max-w-[calc(100vw-24px)]"
          : variant === "toolbar-pill"
            ? "absolute top-full right-0 z-50 mt-2 w-[360px] max-w-[calc(100vw-24px)] text-left"
            : "mb-2.5 w-[340px] sm:w-[376px]"
      )}
    >
      <div className="flex items-start justify-between gap-2 border-b border-[#E2E8F0] bg-gradient-to-r from-[#EFF6FF] via-white to-[#F8FAFC] px-4 py-3">
        <div>
          <div className="flex items-center gap-1.5 text-[13px] font-bold text-[#0F172A]">
            <Compass className="h-4 w-4 text-[#2563EB]" />
            场景二故事线导览 · 北洄河巡查
          </div>
          <p className="mt-0.5 text-[11px] text-[#64748B]">
            跟随销售林可的 4 个真实业务时间节点体验闭环
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="收起场景故事导览"
          className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="max-h-[62vh] space-y-2 overflow-y-auto p-3">
        {steps.map((step, idx) => (
          <div
            key={step.time}
            className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/70 p-2.5 transition-colors hover:border-[#BFDBFE] hover:bg-white"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#0F172A]">
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#2563EB] text-[10px] font-bold text-white">
                  {idx + 1}
                </span>
                {step.title}
              </span>
              <span className="font-mono-tabular text-[10px] text-[#64748B]">
                {step.time}
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[#475569]">
              {step.desc}
            </p>
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                onClick={step.onAction}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1 text-[11px] font-semibold text-[#1D4ED8] transition-colors hover:bg-[#2563EB] hover:text-white"
              >
                {step.icon}
                <span>{step.btnLabel}</span>
                <ArrowUpRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* 诚实透明图例说明（对齐赛题提交规范第 3 条） */}
      <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-[10.5px] leading-relaxed text-[#64748B]">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="inline-flex items-center gap-1 font-medium text-[#1D4ED8]">
            <Zap className="h-3 w-3" />
            DeepSeek 实时推理：解析/问答/检查/改写
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-[#047857]">
            <Film className="h-3 w-3" />
            真实交互：读表 / 导 PDF·Word / 本地 .mp4 跳秒
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-[#B45309]">
            <Sparkles className="h-3 w-3" />
            示例仿真：录音正文与默认水下 SVG 帧
          </span>
        </div>
      </div>
    </div>
  ) : null;

  if (variant === "toolbar-pill") {
    return (
      <div className="relative inline-flex">
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className={cn(
            "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold transition-all active:scale-[0.98]",
            open
              ? "border-[#2563EB] bg-[#2563EB] text-white shadow-xs"
              : "border-[#BFDBFE] bg-[#EFF6FF]/90 text-[#1E3A8A] hover:border-[#60A5FA] hover:bg-white"
          )}
        >
          <Compass
            className={cn(
              "h-3.5 w-3.5 shrink-0",
              open ? "text-white" : "text-[#2563EB]"
            )}
          />
          <span>北洄河导览</span>
          <span
            className={cn(
              "rounded-full px-1.5 py-0.2 text-[9.5px] font-semibold",
              open
                ? "bg-white/20 text-white"
                : "bg-white text-[#2563EB]"
            )}
          >
            4 幕
          </span>
        </button>
        {guidePanel}
      </div>
    );
  }

  if (variant === "sidebar-dock") {
    return (
      <>
        <div className="border-t border-white/75 bg-white/35 px-2.5 pt-2 pb-1">
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className={cn(
              "inline-flex h-8.5 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 text-[12px] font-semibold transition-all active:scale-[0.99]",
              open
                ? "border-[#2563EB] bg-[#2563EB] text-white shadow-xs"
                : "border-[#BFDBFE] bg-[#EFF6FF]/85 text-[#1E3A8A] hover:border-[#60A5FA] hover:bg-white"
            )}
          >
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <Compass
                className={cn(
                  "h-3.5 w-3.5 shrink-0",
                  open ? "text-white" : "text-[#2563EB]"
                )}
              />
              <span className="truncate">场景故事导览</span>
            </span>
            <span
              className={cn(
                "shrink-0 rounded-full px-1.5 py-0.2 text-[10px] font-semibold",
                open
                  ? "bg-white/20 text-white"
                  : "bg-white text-[#2563EB]"
              )}
            >
              北洄河 4 幕
            </span>
          </button>
        </div>
        {open && typeof document !== "undefined"
          ? createPortal(guidePanel, document.body)
          : null}
      </>
    );
  }

  return (
    <div
      className={cn(
        "fixed bottom-4 left-4 z-40 flex flex-col items-start",
        placement === "home" && "lg:left-[296px]"
      )}
    >
      {guidePanel}

      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-[12px] font-semibold shadow-[0_8px_24px_-6px_rgba(37,99,235,0.3)] backdrop-blur-md transition-all active:scale-[0.98]",
          open
            ? "border-[#2563EB] bg-[#2563EB] text-white"
            : "border-[#BFDBFE] bg-white/95 text-[#1E3A8A] hover:border-[#60A5FA] hover:bg-white"
        )}
      >
        <Compass
          className={cn(
            "h-4 w-4",
            open ? "text-white" : "text-[#2563EB]"
          )}
        />
        <span>场景故事导览</span>
        <span
          className={cn(
            "rounded-full px-1.5 py-0.2 text-[10px] font-semibold",
            open
              ? "bg-white/20 text-white"
              : "bg-[#EFF6FF] text-[#2563EB]"
          )}
        >
          北洄河 4 幕
        </span>
      </button>
    </div>
  );
}
