"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, KeyRound, ShieldAlert, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ApiSettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customApiKey: string;
  onSaveKey: (key: string) => void;
}

export function ApiSettingsModal({
  open,
  onOpenChange,
  customApiKey,
  onSaveKey,
}: ApiSettingsModalProps) {
  const [hasServerKey, setHasServerKey] = useState<boolean | null>(null);
  const [draftKey, setDraftKey] = useState(customApiKey);

  useEffect(() => {
    if (!open) return;
    setDraftKey(customApiKey);
    let cancelled = false;
    fetch("/api/ai/status")
      .then((res) => res.json())
      .then((data: { hasServerKey?: boolean }) => {
        if (!cancelled) setHasServerKey(Boolean(data.hasServerKey));
      })
      .catch(() => {
        if (!cancelled) setHasServerKey(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, customApiKey]);

  const statusBadge = customApiKey.trim() ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-medium text-[#059669]">
      <CheckCircle2 className="h-3.5 w-3.5" />
      使用自定义 Key
    </span>
  ) : hasServerKey ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-medium text-[#059669]">
      <CheckCircle2 className="h-3.5 w-3.5" />
      已连接服务端 Key
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-medium text-[#D97706]">
      <ShieldAlert className="h-3.5 w-3.5" />
      本地兜底模式
    </span>
  );

  const handleSave = () => {
    onSaveKey(draftKey.trim());
    toast.success(
      draftKey.trim()
        ? "已保存自定义 DeepSeek API Key（仅存于本地浏览器）"
        : "已清除自定义 Key"
    );
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[16px] font-semibold text-[#0F172A]">
            <KeyRound className="h-4.5 w-4.5 text-[#2563EB]" />
            DeepSeek API 设置
          </DialogTitle>
          <DialogDescription className="text-[12px] text-[#64748B]">
            优先级：自定义 Key ＞ 服务端环境变量 <code>DEEPSEEK_API_KEY</code> ＞ 本地确定性规则兜底引擎。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
            <span className="text-[12px] font-medium text-[#334155]">
              当前连接状态
            </span>
            {statusBadge}
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-[#334155]">
              自定义 DeepSeek API Key（可选）
            </label>
            <Input
              type="password"
              value={draftKey}
              onChange={(e) => setDraftKey(e.target.value)}
              placeholder="sk-..."
              className="font-mono-tabular h-9 text-[13px]"
            />
            <p className="text-[11px] leading-relaxed text-[#64748B]">
              自定义 Key 仅保存在当前浏览器 <code>localStorage</code>，通过请求头 <code>x-custom-deepseek-key</code> 透传至服务端调用 <code>https://api.deepseek.com</code>（<code>deepseek-chat</code>），不会持久化至服务器。
            </p>
          </div>
        </div>

        <DialogFooter className="items-center justify-between gap-2 sm:justify-between">
          {customApiKey.trim() ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setDraftKey("");
                onSaveKey("");
                toast.success("已清除自定义 Key");
              }}
              className="gap-1 text-[12px] text-[#DC2626] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              清除 Key
            </Button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              取消
            </Button>
            <Button
              size="sm"
              onClick={handleSave}
              className="bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
            >
              保存设置
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
