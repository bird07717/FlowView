"use client";

import { useEffect, useState } from "react";
import {
  MessageSquarePlus,
  Paperclip,
  Send,
  Settings2,
  Shield,
  Sparkles,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { AuditTab } from "@/components/assistant/AuditTab";
import { ChatQueryTab } from "@/components/assistant/ChatQueryTab";
import { RuleSettingsTab } from "@/components/assistant/RuleSettingsTab";
import { SourceMaterialsDrawer } from "@/components/assistant/SourceMaterialsDrawer";
import { AppendMaterialModal } from "@/components/assistant/AppendMaterialModal";
import type {
  AuditIssue,
  ChatMessage,
  GuardrailRule,
  Project,
  ProjectVersion,
  SourceMaterial,
} from "@/types/flowview";

interface FlowViewAssistantProps {
  project: Project;
  version: ProjectVersion;
  activeTab: string;
  onTabChange: (tab: string) => void;
  onPatchVersion: (patch: Partial<ProjectVersion>) => void;
  onApplyIssueFix: (issue: AuditIssue) => void;
  onApplyAllFixes: () => void;
  onLocateIssue: (blockId?: string, label?: string) => void;
  onToggleRule: (ruleId: string) => void;
  onAddRule: (rule: GuardrailRule) => void;
  onRemoveRule: (ruleId: string) => void;
  onToggleGap: (gapId: string) => void;
  onAddChatMessage: (msg: ChatMessage) => void;
  onAppendMaterial: (material: SourceMaterial) => void;
  onResolveGapsById: (ids: string[]) => void;
  externalSourceTrigger?: { nonce: number; ref?: string } | null;
}

function nowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes()
  ).padStart(2, "0")}`;
}

export function FlowViewAssistant({
  project,
  version,
  activeTab,
  onTabChange,
  onPatchVersion,
  onApplyIssueFix,
  onApplyAllFixes,
  onLocateIssue,
  onToggleRule,
  onAddRule,
  onRemoveRule,
  onToggleGap,
  onAddChatMessage,
  onAppendMaterial,
  onResolveGapsById,
  externalSourceTrigger,
}: FlowViewAssistantProps) {
  const [engine, setEngine] = useState<"deepseek" | "local_fallback" | null>(
    null
  );
  const [isAuditing, setIsAuditing] = useState(false);
  const [isChatting, setIsChatting] = useState(false);
  const [complianceScore, setComplianceScore] = useState<number | null>(null);
  const [lastSummary, setLastSummary] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [materialsOpen, setMaterialsOpen] = useState(false);
  const [highlightRef, setHighlightRef] = useState<string | null>(null);
  const [appendOpen, setAppendOpen] = useState(false);

  const unresolvedCount = version.issues.filter((i) => !i.resolved).length;

  const openSourceDrawer = (ref?: string) => {
    setHighlightRef(ref ?? null);
    setMaterialsOpen(true);
  };

  useEffect(() => {
    if (!externalSourceTrigger) return;
    setHighlightRef(externalSourceTrigger.ref ?? null);
    setMaterialsOpen(true);
  }, [externalSourceTrigger]);

  const handleRunAudit = async (overrideVersion?: ProjectVersion) => {
    const targetVersion = overrideVersion ?? version;
    setIsAuditing(true);
    try {
      const res = await fetch("/api/ai/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          version: targetVersion,
          materials: project.materials,
        }),
      });
      const data = (await res.json()) as {
        engine?: "deepseek" | "local_fallback";
        complianceScore?: number;
        summary?: string;
        issues?: AuditIssue[];
        rateLimited?: boolean;
        error?: string;
      };
      if (data.rateLimited && data.error) {
        toast.warning(data.error);
      }
      setEngine(data.engine ?? "local_fallback");
      if (typeof data.complianceScore === "number") {
        setComplianceScore(data.complianceScore);
      }
      if (data.summary) setLastSummary(data.summary);
      if (Array.isArray(data.issues)) {
        onPatchVersion({ issues: data.issues });
        toast.success(
          `${data.engine === "deepseek" ? "DeepSeek Flash" : "本地规则"}审校完成：发现 ${data.issues.length} 项待审风险`
        );
      }
    } catch {
      toast.error("审校请求失败，请稍后重试");
    } finally {
      setIsAuditing(false);
    }
  };

  const handleSendChat = async (preset?: string) => {
    const text = (preset ?? inputValue).trim();
    if (!text || isChatting) return;
    if (!preset) setInputValue("");

    onTabChange("chat");
    onAddChatMessage({
      id: `msg-u-${Date.now().toString(36)}`,
      role: "user",
      content: text,
      timestamp: nowTime(),
    });

    setIsChatting(true);
    try {
      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          project,
          version,
        }),
      });
      const data = (await res.json()) as {
        engine?: "deepseek" | "local_fallback";
        intent?: "edit" | "query";
        reply?: string;
        appliedSummary?: string;
        patchedVersion?: Partial<ProjectVersion>;
        addedRules?: GuardrailRule[];
        citations?: { title: string; quote: string }[];
        rateLimited?: boolean;
        error?: string;
      };

      if (data.rateLimited && data.error) {
        toast.warning(data.error);
      }
      const nextEngine = data.engine ?? "local_fallback";
      setEngine(nextEngine);

      if (data.intent === "edit" && data.patchedVersion) {
        onPatchVersion(data.patchedVersion);
      }
      if (Array.isArray(data.addedRules) && data.addedRules.length > 0) {
        data.addedRules.forEach((rule) => onAddRule(rule));
      }

      onAddChatMessage({
        id: `msg-a-${Date.now().toString(36)}`,
        role: "assistant",
        intent: data.intent,
        engine: nextEngine,
        content: data.reply || "已完成处理。",
        appliedSummary: data.appliedSummary,
        citations: data.citations,
        timestamp: nowTime(),
      });
    } catch {
      onAddChatMessage({
        id: `msg-e-${Date.now().toString(36)}`,
        role: "assistant",
        engine: "local_fallback",
        content: "请求超时或网络异常，请稍后重试。",
        timestamp: nowTime(),
      });
    } finally {
      setIsChatting(false);
    }
  };

  return (
    <div className="sticky top-[68px] flex h-[calc(100vh-88px)] min-h-[560px] flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
      {/* Header */}
      <div className="border-b border-[#E2E8F0] px-4 pt-3.5 pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-[#2563EB]" />
            <h2 className="text-[14px] font-semibold text-[#0F172A]">
              FlowView 助手
            </h2>
          </div>

          {engine === "deepseek" ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-semibold text-[#1D4ED8]">
              <Zap className="h-2.5 w-2.5" />
              DeepSeek Flash
            </span>
          ) : engine === "local_fallback" ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-semibold text-[#B45309]">
              <Shield className="h-2.5 w-2.5" />
              本地兜底
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-medium text-[#64748B]">
              待推理
            </span>
          )}
        </div>

        <div className="mt-2.5 flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => openSourceDrawer()}
            className="h-7 flex-1 gap-1 rounded-lg border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-medium text-[#334155] hover:bg-[#F1F5F9]"
          >
            <Paperclip className="h-3 w-3 text-[#64748B]" />
            原始物料 ({project.materials.length})
          </Button>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => setAppendOpen(true)}
            className="h-7 flex-1 gap-1 rounded-lg border-[#DBEAFE] bg-[#EFF6FF] text-[11px] font-medium text-[#1D4ED8] hover:bg-[#DBEAFE]"
          >
            <MessageSquarePlus className="h-3 w-3" />
            追加内容
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={onTabChange}
        className="flex min-h-0 flex-1 flex-col"
      >
        <TabsList className="mx-4 mt-2.5 grid h-8 grid-cols-3 rounded-lg bg-[#F1F5F9] p-0.5">
          <TabsTrigger value="audit" className="text-[11px]">
            审校提醒
            {unresolvedCount > 0 ? (
              <span className="font-mono-tabular ml-1 rounded-full bg-[#DC2626] px-1 text-[9px] font-bold text-white">
                {unresolvedCount}
              </span>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="chat" className="text-[11px]">
            对话查料
          </TabsTrigger>
          <TabsTrigger value="rules" className="gap-0.5 text-[11px]">
            <Settings2 className="h-3 w-3" />
            规则
          </TabsTrigger>
        </TabsList>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          <TabsContent value="audit" className="mt-0">
            <AuditTab
              project={project}
              version={version}
              isAuditing={isAuditing}
              complianceScore={complianceScore}
              lastSummary={lastSummary}
              onRunAudit={() => void handleRunAudit()}
              onLocateIssue={onLocateIssue}
              onApplyFix={onApplyIssueFix}
              onApplyAllFixes={onApplyAllFixes}
              onToggleGap={onToggleGap}
              onOpenSource={openSourceDrawer}
            />
          </TabsContent>

          <TabsContent value="chat" className="mt-0">
            <ChatQueryTab
              messages={project.chatHistory}
              isLoading={isChatting}
              onOpenSource={openSourceDrawer}
            />
          </TabsContent>

          <TabsContent value="rules" className="mt-0">
            <RuleSettingsTab
              version={version}
              onToggleRule={onToggleRule}
              onAddRule={onAddRule}
              onRemoveRule={onRemoveRule}
              onRunAudit={() => {
                onTabChange("audit");
                void handleRunAudit();
              }}
            />
          </TabsContent>
        </div>
      </Tabs>

      {/* Bottom Natural-Language Input Bar */}
      <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] p-3">
        <div className="mb-2 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => void handleSendChat("一键将当前页面做合规脱敏润色并去掉敏感报价")}
            className="rounded-full border border-[#E2E8F0] bg-white px-2.5 py-0.5 text-[10px] font-medium text-[#475569] hover:border-[#2563EB] hover:text-[#2563EB]"
          >
            ✦ 一键合规润色
          </button>
          <button
            type="button"
            onClick={() => void handleSendChat("去年拍的照片具体有什么问题？")}
            className="rounded-full border border-[#E2E8F0] bg-white px-2.5 py-0.5 text-[10px] font-medium text-[#475569] hover:border-[#2563EB] hover:text-[#2563EB]"
          >
            查去年照片问题
          </button>
        </div>

        <div className="flex items-end gap-2 rounded-xl border border-[#CBD5E1] bg-white p-1.5 focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]/15">
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                void handleSendChat();
              }
            }}
            rows={2}
            placeholder="输入改稿指令或提问原始物料..."
            className="min-h-[38px] flex-1 resize-none border-0 bg-transparent px-1.5 py-1 text-[12px] leading-snug text-[#0F172A] outline-none placeholder:text-[#94A3B8]"
          />
          <Button
            type="button"
            size="icon-sm"
            disabled={isChatting || !inputValue.trim()}
            onClick={() => void handleSendChat()}
            className="h-8 w-8 shrink-0 rounded-lg bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
            aria-label="发送指令"
          >
            <Send className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Drawers & Modals */}
      <SourceMaterialsDrawer
        open={materialsOpen}
        onOpenChange={setMaterialsOpen}
        materials={project.materials}
        highlightRef={highlightRef}
      />

      <AppendMaterialModal
        open={appendOpen}
        onOpenChange={setAppendOpen}
        project={project}
        activeVersion={version}
        onApplyAppend={(rawText, result) => {
          onAppendMaterial({
            id: `mat-app-${Date.now().toString(36)}`,
            type: "appended",
            title: "追加新物料记录",
            timestamp: nowTime(),
            content: rawText,
          });
          result.newRules.forEach((rule) => onAddRule(rule));
          if (result.resolvedGapIds.length > 0) {
            onResolveGapsById(result.resolvedGapIds);
          }
          if (result.suggestedPatch) {
            onPatchVersion(result.suggestedPatch);
          }
          onAddChatMessage({
            id: `msg-app-${Date.now().toString(36)}`,
            role: "assistant",
            intent: "append",
            engine: result.engine,
            content: `已归档追加物料。${result.summary}`,
            appliedSummary: result.suggestedPatchDescription,
            timestamp: nowTime(),
          });
          setEngine(result.engine);
          onTabChange("audit");
        }}
      />
    </div>
  );
}
