"use client";

import { useState } from "react";
import { Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import type { GuardrailRule, ProjectVersion } from "@/types/flowview";

interface RuleSettingsTabProps {
  version: ProjectVersion;
  onToggleRule: (ruleId: string) => void;
  onAddRule: (rule: GuardrailRule) => void;
  onRemoveRule: (ruleId: string) => void;
  onRunAudit: () => void;
}

export function RuleSettingsTab({
  version,
  onToggleRule,
  onAddRule,
  onRemoveRule,
  onRunAudit,
}: RuleSettingsTabProps) {
  const [label, setLabel] = useState("");
  const [keywords, setKeywords] = useState("");
  const [description, setDescription] = useState("");

  const handleAdd = () => {
    if (!label.trim() && !description.trim()) {
      toast.error("请输入规则名称或自然语言红线描述");
      return;
    }
    const kwList = keywords
      .split(/[,，、\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    onAddRule({
      id: `rule-${Date.now().toString(36)}`,
      label: label.trim() || "自定义语义红线",
      type: "custom_semantic",
      enabled: true,
      description: description.trim() || `禁止出现：${kwList.join("、")}`,
      keywords: kwList.length > 0 ? kwList : undefined,
      sourceRef: "规则面板手动新增",
    });

    setLabel("");
    setKeywords("");
    setDescription("");
    toast.success("已添加自定义规则，点击下方按钮可立即重跑审校");
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-semibold text-[#0F172A]">
            当前版本审校规则 ({version.rules.length})
          </span>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={onRunAudit}
            className="gap-1 text-[11px]"
          >
            <RefreshCw className="h-3 w-3" />
            保存并重检
          </Button>
        </div>

        {version.rules.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 text-center text-[11px] text-[#64748B]">
            暂无规则，可在下方新增自然语言红线
          </div>
        ) : (
          <div className="space-y-2">
            {version.rules.map((rule) => (
              <div
                key={rule.id}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-[12px]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-[#0F172A]">
                      {rule.label}
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#475569]">
                      {rule.description}
                    </p>
                    {rule.keywords && rule.keywords.length > 0 ? (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {rule.keywords.map((kw) => (
                          <span
                            key={kw}
                            className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#DC2626] ring-1 ring-[#FECACA]"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <Switch
                      checked={rule.enabled}
                      onCheckedChange={() => onToggleRule(rule.id)}
                    />
                    <button
                      type="button"
                      aria-label="删除规则"
                      onClick={() => onRemoveRule(rule.id)}
                      className="rounded p-1 text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add new rule */}
      <div className="space-y-2.5 rounded-xl border border-[#DBEAFE] bg-[#EFF6FF]/60 p-3">
        <div className="text-[12px] font-semibold text-[#1D4ED8]">
          + 新增自定义红线规则
        </div>
        <Input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="规则短名，如：禁提内部底价 / 未定交期"
          className="h-8 bg-white text-[12px]"
        />
        <Input
          value={keywords}
          onChange={(e) => setKeywords(e.target.value)}
          placeholder="敏感词（逗号分隔，可选）"
          className="h-8 bg-white text-[12px]"
        />
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          placeholder="自然语言约束（将直接拼入 DeepSeek 语义审校 Prompt）"
          className="min-h-[54px] bg-white text-[12px]"
        />
        <Button
          type="button"
          size="xs"
          onClick={handleAdd}
          className="h-7 w-full gap-1 bg-[#2563EB] text-[11px] font-medium text-white hover:bg-[#1D4ED8]"
        >
          <Plus className="h-3.5 w-3.5" />
          添加规则
        </Button>
      </div>
    </div>
  );
}
