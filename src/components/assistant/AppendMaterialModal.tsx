"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, MessageSquarePlus, Sparkles } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import type { GuardrailRule, Project, ProjectVersion } from "@/types/flowview";

interface AppendResult {
  engine: "deepseek" | "local_fallback";
  summary: string;
  newRules: GuardrailRule[];
  newGaps: { text: string; sourceRef: string }[];
  resolvedGapIds: string[];
  suggestedPatch?: Partial<ProjectVersion>;
  suggestedPatchDescription?: string;
}

interface AppendMaterialModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: Project;
  activeVersion: ProjectVersion;
  onApplyAppend: (rawText: string, result: AppendResult) => void;
}

const TEST_CHIPS = [
  {
    label: "💬 模拟晚间微信：确认配件 + 禁提南渡桥",
    text: `12月18日 20:15 贺旭：小林，问过我们水下干活的师傅了，配件确定加一个「水下定位信标附件」（按你们目录价 1.5 万算进沅砺那份报价里）。另外周一给袁工看的那页样例里，千万别提“南渡桥”三个字，中心这次只批了望桐桥的专项经费。`,
  },
  {
    label: "💬 模拟后续反馈：许工反馈打印丢列",
    text: `12月22日 17:33 贺旭：还有望桐 7 号墩那张表，许工说打出来最右边一列没了，你调一下再发我个 PDF 吧`,
  },
];

export function AppendMaterialModal({
  open,
  onOpenChange,
  project,
  activeVersion,
  onApplyAppend,
}: AppendMaterialModalProps) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AppendResult | null>(null);

  const handleAnalyze = async () => {
    if (!text.trim()) {
      toast.warning("请先粘贴新消息或点击上方一键模拟芯片");
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/ai/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "append",
          appendedText: text.trim(),
          project,
          activeVersion,
        }),
      });
      const data = (await res.json()) as AppendResult & {
        rateLimited?: boolean;
        error?: string;
      };
      if (data.rateLimited && data.error) {
        toast.warning(data.error);
      }
      setResult({
        engine: data.engine ?? "local_fallback",
        summary: data.summary ?? "已完成增量解析。",
        newRules: Array.isArray(data.newRules) ? data.newRules : [],
        newGaps: Array.isArray(data.newGaps) ? data.newGaps : [],
        resolvedGapIds: Array.isArray(data.resolvedGapIds)
          ? data.resolvedGapIds
          : [],
        suggestedPatch: data.suggestedPatch,
        suggestedPatchDescription: data.suggestedPatchDescription,
      });
    } catch {
      toast.error("增量解析请求失败，请重试");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmApply = () => {
    if (!result) return;
    onApplyAppend(text.trim(), result);
    setText("");
    setResult(null);
    onOpenChange(false);
    toast.success("已归档新物料并同步应用增量建议");
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!loading) onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-[580px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[16px] font-semibold text-[#0F172A]">
            <MessageSquarePlus className="h-4.5 w-4.5 text-[#2563EB]" />
            追加新物料并增量解析
          </DialogTitle>
          <DialogDescription className="text-[12px] text-[#64748B]">
            粘贴新收到的微信消息、会议反馈或表外说明，DeepSeek 将自动提炼新红线规则、核销已解决缺口并给出改稿建议。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          <div className="flex flex-wrap gap-1.5">
            {TEST_CHIPS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => {
                  setText(chip.text);
                  setResult(null);
                }}
                className="rounded-full border border-[#DBEAFE] bg-[#EFF6FF] px-2.5 py-1 text-[11px] font-medium text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE]"
              >
                {chip.label}
              </button>
            ))}
          </div>

          <Textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (result) setResult(null);
            }}
            rows={4}
            placeholder="在此粘贴新的微信聊天记录、客户补充要求或现场反馈..."
            className="text-[12px] leading-relaxed"
          />

          {result ? (
            <div className="space-y-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5]/70 p-3.5 text-[12px]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#047857]">
                  <CheckCircle2 className="h-4 w-4" />
                  解析完成（
                  {result.engine === "deepseek"
                    ? "DeepSeek Flash"
                    : "本地兜底"}
                  ）
                </span>
              </div>
              <p className="text-[#1E293B]">{result.summary}</p>
              {result.newRules.length > 0 ? (
                <div className="text-[11px] text-[#0F172A]">
                  <strong>拟新增规则：</strong>
                  {result.newRules.map((r) => r.label).join("、")}
                </div>
              ) : null}
              {result.resolvedGapIds.length > 0 ? (
                <div className="text-[11px] text-[#047857]">
                  <strong>将自动核销缺口：</strong>
                  {result.resolvedGapIds.length} 项
                </div>
              ) : null}
              {result.suggestedPatchDescription ? (
                <div className="text-[11px] text-[#1D4ED8]">
                  <strong>建议同步修改画布：</strong>
                  {result.suggestedPatchDescription}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            取消
          </Button>
          {result ? (
            <Button
              size="sm"
              onClick={handleConfirmApply}
              className="gap-1.5 bg-[#059669] text-white hover:bg-[#047857]"
            >
              <CheckCircle2 className="h-4 w-4" />
              应用全部建议并归档
            </Button>
          ) : (
            <Button
              size="sm"
              disabled={loading}
              onClick={() => void handleAnalyze()}
              className="gap-1.5 bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {loading ? "正在解析..." : "开始增量解析"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
