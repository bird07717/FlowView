"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Send, Shield, Sparkles, Zap } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  GlassSlidingTabs,
  type GlassTabOption,
} from "@/components/ui/glass-sliding-tabs";
import { AuditTab } from "@/components/assistant/AuditTab";
import { ChatQueryTab } from "@/components/assistant/ChatQueryTab";
import { MaterialsGapsTab } from "@/components/assistant/MaterialsGapsTab";
import { SourceMaterialsDrawer } from "@/components/assistant/SourceMaterialsDrawer";
import { AppendMaterialModal } from "@/components/assistant/AppendMaterialModal";
import { mergeLocalAuditIssues } from "@/lib/ai/local-audit-fallback";
import type {
  AppendRippleResult,
  AppliedFixRecord,
  AuditIssue,
  ChatMessage,
  GuardrailRule,
  Project,
  ProjectGap,
  ProjectVersion,
  SourceMaterial,
} from "@/types/flowview";

type AssistantTabKey = "audit" | "chat" | "materials";

interface FlowViewAssistantProps {
  project: Project;
  version: ProjectVersion;
  activeTab: string;
  focusedIssueId?: string | null;
  recentFixes?: AppliedFixRecord[];
  latestUndoLabel?: string | null;
  onUndoProjectAction?: () => void;
  isDirty?: boolean;
  onTabChange: (tab: string) => void;
  onPatchVersion: (
    patch: Partial<ProjectVersion>,
    opts?: { skipDirty?: boolean; aiFlash?: boolean; undoLabel?: string }
  ) => void;
  onAuditCompleted?: (versionId: string) => void;
  onOpenPreview?: () => void;
  onQuickExport?: (format: "pdf" | "docx" | "wechat") => void;
  onApplyIssueFix: (issue: AuditIssue) => void;
  onApplyAllFixes: () => void;
  onUndoIssueFix?: (issueId: string) => void;
  onLocateIssue: (blockId?: string, label?: string) => void;
  onToggleRule: (ruleId: string) => void;
  onAddRule: (rule: GuardrailRule) => void;
  onRemoveRule: (ruleId: string) => void;
  onToggleGap: (gapId: string) => void;
  onAddChatMessage: (msg: ChatMessage) => void;
  onApplyCrossViewAppend: (
    material: SourceMaterial,
    ripple: AppendRippleResult
  ) => void;
  onSelectVersion?: (versionId: string) => void;
  externalSourceTrigger?: { nonce: number; ref?: string } | null;
  externalAppendTrigger?: {
    nonce: number;
    text: string;
    autoAnalyze?: boolean;
  } | null;
  externalChatTrigger?: {
    nonce: number;
    prompt: string;
    versionId?: string;
  } | null;
}

function nowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes()
  ).padStart(2, "0")}`;
}

function buildQuickChatChips(
  project: Project,
  version: ProjectVersion
): Array<{ label: string; prompt: string }> {
  const openGaps = project.gaps.filter((g) => !g.resolved).length;

  const chip1 =
    version.role === "client"
      ? {
          label: "✦ 一键脱敏防越界",
          prompt: "一键将当前对外版本做脱敏润色，去掉敏感身份与底价信息",
        }
      : version.role === "partner"
        ? {
            label: "✦ 核对抬头与挂起项",
            prompt: "帮我检查合作方版本抬头是否锁定，并梳理目前待确认挂起项",
          }
        : {
            label: "✦ 提炼内部推进要点",
            prompt: "帮我基于原始记录提炼当前项目内部推进动作与核价风险要点",
          };

  const chip2 =
    openGaps > 0
      ? {
          label: "梳理待确认事项",
          prompt: "结合原始记录，列出目前还没核实、需要找客户或同事确认的问题清单",
        }
      : {
          label: "总结客户核心顾虑",
          prompt: "基于原始记录，总结客户最核心的顾虑与不可触碰的禁忌要求",
        };

  const chip3 =
    version.role !== "internal"
      ? {
          label: "查有无越界承诺",
          prompt: "请对照项目原始记录，检查当前版本有没有写死未核实的技术、价格或排期承诺",
        }
      : {
          label: "挖隐藏延伸商机",
          prompt: "请结合原始记录分析，这个项目里有没有还没单独拆出的隐藏增购或延伸商机？",
        };

  return [chip1, chip2, chip3];
}

export function FlowViewAssistant({
  project,
  version,
  activeTab,
  focusedIssueId,
  recentFixes = [],
  latestUndoLabel = null,
  onUndoProjectAction,
  isDirty = false,
  onTabChange,
  onPatchVersion,
  onAuditCompleted,
  onOpenPreview,
  onQuickExport,
  onApplyIssueFix,
  onApplyAllFixes,
  onUndoIssueFix,
  onLocateIssue,
  onToggleRule,
  onAddRule,
  onRemoveRule,
  onToggleGap,
  onAddChatMessage,
  onApplyCrossViewAppend,
  onSelectVersion,
  externalSourceTrigger,
  externalAppendTrigger,
  externalChatTrigger,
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
  const [appendInitText, setAppendInitText] = useState<string>("");
  const [appendAutoAnalyze, setAppendAutoAnalyze] = useState(false);
  const [appendAutoNonce, setAppendAutoNonce] = useState<number | undefined>(
    undefined
  );
  const [appendTargetGap, setAppendTargetGap] = useState<ProjectGap | null>(
    null
  );
  const handledChatNonceRef = useRef<number | null>(null);
  const sendingChatRef = useRef(false);

  const currentTab: AssistantTabKey =
    activeTab === "chat" || activeTab === "materials" ? activeTab : "audit";

  const unresolvedCount = version.issues.filter((i) => !i.resolved).length;
  const openGapsCount = project.gaps.filter((g) => !g.resolved).length;

  const tabOptions: GlassTabOption<AssistantTabKey>[] = [
    {
      value: "audit",
      label: "发前纠错",
      badge:
        unresolvedCount > 0 ? (
          <span className="font-mono-tabular rounded-full bg-[#DC2626] px-1.5 text-[9.5px] leading-4 font-bold text-white shadow-2xs">
            {unresolvedCount}
          </span>
        ) : undefined,
    },
    {
      value: "chat",
      label: "AI 对话",
    },
    {
      value: "materials",
      label: "资料与待办",
      badge:
        openGapsCount > 0 ? (
          <span className="font-mono-tabular rounded-full bg-[#D97706] px-1.5 text-[9.5px] leading-4 font-bold text-white shadow-2xs">
            {openGapsCount}
          </span>
        ) : undefined,
    },
  ];

  const openSourceDrawer = (ref?: string) => {
    setHighlightRef(ref ?? null);
    setMaterialsOpen(true);
  };

  useEffect(() => {
    if (!externalSourceTrigger) return;
    setHighlightRef(externalSourceTrigger.ref ?? null);
    setMaterialsOpen(true);
  }, [externalSourceTrigger]);

  useEffect(() => {
    if (!externalAppendTrigger) return;
    setAppendTargetGap(null);
    setAppendInitText(externalAppendTrigger.text);
    setAppendAutoAnalyze(Boolean(externalAppendTrigger.autoAnalyze));
    setAppendAutoNonce(externalAppendTrigger.nonce);
    setAppendOpen(true);
  }, [externalAppendTrigger]);

  const handleSendChat = useCallback(
    async (preset?: string) => {
      const text = (preset ?? inputValue).trim();
      if (!text || sendingChatRef.current) return;
      if (!preset) setInputValue("");

      onTabChange("chat");
      onAddChatMessage({
        id: `msg-u-${Date.now().toString(36)}`,
        role: "user",
        content: text,
        timestamp: nowTime(),
      });

      sendingChatRef.current = true;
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

        let auditStatusNote: ChatMessage["auditStatusNote"] = undefined;
        if (data.intent === "edit" && data.patchedVersion) {
          const candidateVersion: ProjectVersion = {
            ...version,
            ...data.patchedVersion,
          };
          const mergedIssues = mergeLocalAuditIssues(
            candidateVersion,
            project.materials
          );
          const nextPatch: Partial<ProjectVersion> = mergedIssues
            ? { ...data.patchedVersion, issues: mergedIssues }
            : data.patchedVersion;
          onPatchVersion(nextPatch, {
            aiFlash: true,
            undoLabel: "AI 对话改稿",
          });

          const finalIssues = mergedIssues ?? candidateVersion.issues;
          const openCount = finalIssues.filter((i) => !i.resolved).length;
          auditStatusNote =
            openCount === 0
              ? {
                  passed: true,
                  unresolvedCount: 0,
                  message: "实时初检无明显风险，建议复检确认后外发",
                }
              : {
                  passed: false,
                  unresolvedCount: openCount,
                  message: `实时初检仍有 ${openCount} 处待处理风险`,
                };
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
          auditStatusNote,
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
        sendingChatRef.current = false;
        setIsChatting(false);
      }
    },
    [inputValue, onTabChange, onAddChatMessage, project, version, onPatchVersion, onAddRule]
  );

  useEffect(() => {
    if (!externalChatTrigger || !externalChatTrigger.prompt.trim()) return;
    if (
      externalChatTrigger.versionId &&
      version.id !== externalChatTrigger.versionId
    ) {
      return;
    }
    if (handledChatNonceRef.current === externalChatTrigger.nonce) return;
    handledChatNonceRef.current = externalChatTrigger.nonce;
    void handleSendChat(externalChatTrigger.prompt);
  }, [externalChatTrigger, handleSendChat, version.id]);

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
        onPatchVersion({ issues: data.issues }, { skipDirty: true });
        onAuditCompleted?.(targetVersion.id);
        toast.success(
          `${data.engine === "deepseek" ? "DeepSeek Flash" : "本地规则"}检查完成：发现 ${data.issues.length} 处待修改`
        );
      }
    } catch {
      toast.error("检查请求失败，请稍后重试");
    } finally {
      setIsAuditing(false);
    }
  };

  return (
    <div className="flowview-glass-panel sticky top-[68px] flex h-[calc(100vh-88px)] min-h-[560px] flex-col overflow-hidden rounded-2xl">
      {/* Clean Frosted Single-Row Header */}
      <div className="flex items-center justify-between gap-2 border-b border-white/75 bg-white/40 px-4 py-3">
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-4 w-4 text-[#2563EB]" />
          <h2 className="text-[14px] font-semibold text-[#0F172A]">
            FlowView 助手
          </h2>
        </div>

        {engine === "deepseek" ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-[#BFDBFE]/80 bg-[#EFF6FF]/90 px-2 py-0.5 text-[10px] font-semibold text-[#1D4ED8] shadow-2xs">
            <Zap className="h-2.5 w-2.5" />
            DeepSeek Flash
          </span>
        ) : engine === "local_fallback" ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-[#FDE68A]/80 bg-[#FFFBEB]/90 px-2 py-0.5 text-[10px] font-semibold text-[#B45309] shadow-2xs">
            <Shield className="h-2.5 w-2.5" />
            本地兜底
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full border border-white/80 bg-white/70 px-2 py-0.5 text-[10px] font-medium text-[#64748B]">
            就绪
          </span>
        )}
      </div>

      {/* Liquid Glass Sliding Tabs */}
      <div className="shrink-0 px-4 pt-3 pb-1.5">
        <GlassSlidingTabs
          options={tabOptions}
          value={currentTab}
          onValueChange={(next) => onTabChange(next)}
          variant="crystal"
          size="sm"
          fullWidth
          ariaLabel="FlowView 助手功能分区"
        />
      </div>

      {/* Active Tab Body with Subtle Fade-Slide Transition */}
      {currentTab === "audit" ? (
        <div
          key="audit"
          role="tabpanel"
          className="flowview-tab-enter min-h-0 flex-1 overflow-y-auto px-4 py-2.5"
        >
          <AuditTab
            version={version}
            isAuditing={isAuditing}
            isDirty={isDirty}
            complianceScore={complianceScore}
            lastSummary={lastSummary}
            focusedIssueId={focusedIssueId}
            recentFixes={recentFixes}
            onRunAudit={() => void handleRunAudit()}
            onLocateIssue={onLocateIssue}
            onApplyFix={onApplyIssueFix}
            onApplyAllFixes={onApplyAllFixes}
            onUndoIssueFix={onUndoIssueFix}
            onOpenSource={openSourceDrawer}
            onToggleRule={onToggleRule}
            onAddRule={onAddRule}
            onRemoveRule={onRemoveRule}
            onOpenPreview={onOpenPreview}
            onQuickExport={onQuickExport}
          />
        </div>
      ) : currentTab === "chat" ? (
        <div
          key="chat"
          role="tabpanel"
          className="flowview-tab-enter flex min-h-0 flex-1 flex-col"
        >
          <div className="shrink-0 border-y border-[#E2E8F0]/65 bg-white/45 px-4 py-2 text-[11px] text-[#64748B]">
            直接发指令修改左侧文稿，或提问项目原始记录（附原文出处）
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
            <ChatQueryTab
              messages={project.chatHistory}
              isLoading={isChatting}
              canUndo={Boolean(latestUndoLabel && onUndoProjectAction)}
              latestUndoLabel={latestUndoLabel}
              onOpenSource={openSourceDrawer}
              onSwitchToAudit={() => onTabChange("audit")}
              onRunAudit={() => {
                onTabChange("audit");
                void handleRunAudit();
              }}
              onUndoLastEdit={onUndoProjectAction}
            />
          </div>

          {/* Chat Input Bar lives exclusively inside AI 对话 Tab */}
          <div className="shrink-0 border-t border-white/75 bg-white/45 p-3 backdrop-blur-md">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {buildQuickChatChips(project, version).map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => void handleSendChat(chip.prompt)}
                  className="rounded-full border border-white/90 bg-white/80 px-2.5 py-0.5 text-[10px] font-medium text-[#475569] shadow-2xs transition-colors hover:border-[#BFDBFE] hover:bg-white hover:text-[#2563EB]"
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <div className="flex items-end gap-2 rounded-xl border border-[#CBD5E1]/90 bg-white/95 p-1.5 shadow-2xs focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]/15">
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
                placeholder="输入改稿指令或提问原始记录..."
                className="min-h-[38px] flex-1 resize-none border-0 bg-transparent px-1.5 py-1 text-[12px] leading-snug text-[#0F172A] outline-none placeholder:text-[#94A3B8]"
              />
              <Button
                type="button"
                size="icon-sm"
                disabled={isChatting || !inputValue.trim()}
                onClick={() => void handleSendChat()}
                className="h-8 w-8 shrink-0 rounded-lg bg-[#2563EB] text-white shadow-2xs hover:bg-[#1D4ED8]"
                aria-label="发送指令"
              >
                <Send className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div
          key="materials"
          role="tabpanel"
          className="flowview-tab-enter min-h-0 flex-1 overflow-y-auto px-4 py-2.5"
        >
          <MaterialsGapsTab
            project={project}
            onOpenAppend={() => {
              setAppendTargetGap(null);
              setAppendOpen(true);
            }}
            onAnswerGap={(gap) => {
              setAppendTargetGap(gap);
              setAppendInitText("");
              setAppendOpen(true);
            }}
            onOpenSource={openSourceDrawer}
            onToggleGap={onToggleGap}
            onJumpToVersion={onSelectVersion}
          />
        </div>
      )}

      {/* Drawers & Modals */}
      <SourceMaterialsDrawer
        open={materialsOpen}
        onOpenChange={setMaterialsOpen}
        materials={project.materials}
        highlightRef={highlightRef}
      />

      <AppendMaterialModal
        open={appendOpen}
        onOpenChange={(next) => {
          setAppendOpen(next);
          if (!next) {
            setAppendInitText("");
            setAppendAutoAnalyze(false);
            setAppendAutoNonce(undefined);
            setAppendTargetGap(null);
          }
        }}
        project={project}
        initialText={appendInitText}
        targetGap={appendTargetGap}
        autoAnalyze={appendAutoAnalyze}
        autoAnalyzeNonce={appendAutoNonce}
        onApplyRipple={(rawText, result) => {
          const material: SourceMaterial = {
            id: `mat-app-${Date.now().toString(36)}`,
            type: "appended",
            title: "补充新进展记录",
            timestamp: nowTime(),
            content: rawText,
          };
          onApplyCrossViewAppend(material, result);
          const impactedSummary = result.versionDispatches
            .filter((d) => d.impacted)
            .map((d) => `${d.versionName}（${d.actionBadge}）`)
            .join(" · ");
          onAddChatMessage({
            id: `msg-app-${Date.now().toString(36)}`,
            role: "assistant",
            intent: "append",
            engine: result.engine,
            content: `已同步更新各版本：${result.summary}`,
            appliedSummary: impactedSummary || "已归档至原始记录",
            timestamp: nowTime(),
          });
          setEngine(result.engine);
          onTabChange("audit");
        }}
      />
    </div>
  );
}
