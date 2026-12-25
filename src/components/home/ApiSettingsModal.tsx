"use client";

import { useEffect, useState } from "react";
import { Activity, CheckCircle2, RefreshCw, ShieldCheck, ShieldAlert } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface RateLimitInfo {
  burstLimit: number;
  burstRemaining: number;
  windowMinutes: number;
  windowLimit: number;
  windowRemaining: number;
  dailyLimit: number;
  dailyRemaining: number;
  dailyDate: string;
}

interface StatusPayload {
  hasServerKey: boolean;
  model: string;
  baseUrl: string;
  rateLimit?: RateLimitInfo;
}

interface ApiSettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ApiSettingsModal({
  open,
  onOpenChange,
}: ApiSettingsModalProps) {
  const [status, setStatus] = useState<StatusPayload | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ai/status", { cache: "no-store" });
      if (res.ok) {
        setStatus((await res.json()) as StatusPayload);
      }
    } catch {
      setStatus(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) void fetchStatus();
  }, [open]);

  const rl = status?.rateLimit;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[16px] font-semibold text-[#0F172A]">
            <Activity className="h-4.5 w-4.5 text-[#2563EB]" />
            AI 引擎与防刷额度状态
          </DialogTitle>
          <DialogDescription className="text-[12px] text-[#64748B]">
            本站已由服务端统一托管 DeepSeek API（无需用户自行配置密钥），并内置防恶意刷量限流保护。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2 text-[12px]">
          <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
            <span className="font-medium text-[#334155]">服务端连接状态</span>
            {status?.hasServerKey ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#059669]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                已连接（托管）
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-semibold text-[#D97706]">
                <ShieldAlert className="h-3.5 w-3.5" />
                {loading ? "探测中..." : "本地规则兜底"}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5">
            <span className="font-medium text-[#334155]">当前推理模型</span>
            <span className="font-mono-tabular rounded bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-semibold text-[#1D4ED8]">
              {status?.model || "deepseek-flash"}
            </span>
          </div>

          {rl ? (
            <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-3.5">
              <div className="flex items-center gap-1.5 font-semibold text-[#0F172A]">
                <ShieldCheck className="h-4 w-4 text-[#059669]" />
                防刷限流剩余额度
              </div>

              <div className="space-y-1.5 pt-1 text-[11px]">
                <div className="flex items-center justify-between text-[#475569]">
                  <span>30 秒突发限流</span>
                  <span className="font-mono-tabular font-semibold text-[#0F172A]">
                    {rl.burstRemaining} / {rl.burstLimit} 次
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#475569]">
                  <span>{rl.windowMinutes} 分钟单 IP 滑动窗口</span>
                  <span className="font-mono-tabular font-semibold text-[#0F172A]">
                    {rl.windowRemaining} / {rl.windowLimit} 次
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#475569]">
                  <span>今日全站总量（{rl.dailyDate}）</span>
                  <span className="font-mono-tabular font-semibold text-[#0F172A]">
                    {rl.dailyRemaining} / {rl.dailyLimit} 次
                  </span>
                </div>
              </div>
            </div>
          ) : null}

          <p className="rounded-lg bg-[#EFF6FF] px-3 py-2 text-[11px] leading-relaxed text-[#1D4ED8]">
            触发限流保护或网络超时时，系统会自动无缝切换至「本地确定性规则兜底引擎」，确保审校与演示流程始终可用。
          </p>
        </div>

        <DialogFooter className="items-center justify-between sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void fetchStatus()}
            disabled={loading}
            className="gap-1 text-[12px] text-[#475569]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            刷新额度
          </Button>
          <Button
            size="sm"
            onClick={() => onOpenChange(false)}
            className="bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
          >
            知道了
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
