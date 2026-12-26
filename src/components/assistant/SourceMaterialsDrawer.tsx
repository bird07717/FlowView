"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Database,
  FileSpreadsheet,
  FileText,
  MessageSquareText,
  Mic,
  NotebookPen,
  Paperclip,
  Sparkles,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { SourceMaterial } from "@/types/flowview";

interface SourceMaterialsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  materials: SourceMaterial[];
  highlightRef: string | null;
}

const MATERIAL_META: Record<
  SourceMaterial["type"],
  { label: string; badgeClass: string; icon: React.ReactNode }
> = {
  crm_card: {
    label: "CRM 原项目卡",
    badgeClass: "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]",
    icon: <Database className="h-3.5 w-3.5 text-[#2563EB]" />,
  },
  transcript: {
    label: "录音转写纪要",
    badgeClass: "bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]",
    icon: <Mic className="h-3.5 w-3.5 text-[#7C3AED]" />,
  },
  note: {
    label: "手机现场随记",
    badgeClass: "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]",
    icon: <NotebookPen className="h-3.5 w-3.5 text-[#D97706]" />,
  },
  wechat: {
    label: "微信沟通记录",
    badgeClass: "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]",
    icon: <MessageSquareText className="h-3.5 w-3.5 text-[#059669]" />,
  },
  excel: {
    label: "原始表格附件",
    badgeClass: "bg-[#E0F2FE] text-[#0369A1] border-[#BAE6FD]",
    icon: <FileSpreadsheet className="h-3.5 w-3.5 text-[#0284C7]" />,
  },
  manual: {
    label: "产品边界说明",
    badgeClass: "bg-[#EEF2FF] text-[#4338CA] border-[#C7D2FE]",
    icon: <BookOpen className="h-3.5 w-3.5 text-[#4F46E5]" />,
  },
  appended: {
    label: "后续补充进展",
    badgeClass: "bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]",
    icon: <FileText className="h-3.5 w-3.5 text-[#0F172A]" />,
  },
};

function shortDirectoryLabel(mat: SourceMaterial): string {
  const shortMap: Record<SourceMaterial["type"], string> = {
    crm_card: "原项目卡",
    transcript: "录音转写",
    note: "手机随记",
    wechat: "微信记录",
    excel: "表格附件",
    manual: "产品说明",
    appended: "补充进展",
  };
  const base = shortMap[mat.type] ?? "资料";
  const parts = mat.title.split("·");
  if (parts.length >= 2) {
    const tail = parts[1].trim().replace(/（.*?）|\(.*?\)/g, "");
    if (tail.length > 0 && tail.length <= 6) {
      return `${base}·${tail}`;
    }
  }
  return base;
}

/**
 * 推断手机随记单条记录在工作台中的落地去向（纯前端语义微标，零 AI 延迟）。
 */
function inferMemoDestination(
  line: string
): { label: string; className: string } | null {
  if (/写样例|标.*样例|样页/.test(line)) {
    return {
      label: "→ 样例工程章",
      className: "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]",
    };
  }
  if (/跳到视频|时间码|几秒|原片/.test(line)) {
    return {
      label: "→ 视频跳秒模块",
      className: "bg-[#E0F2FE] text-[#0369A1] border-[#BAE6FD]",
    };
  }
  if (/7\s*号墩|8\s*号墩|分不出来|标位置|对着看/.test(line)) {
    return {
      label: "→ 点位空间对照",
      className: "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]",
    };
  }
  if (/自己买|自购|第二台|维修框架/.test(line)) {
    return {
      label: "→ 已捕获商机",
      className: "bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]",
    };
  }
  if (/怎么算|问闫姐|问下|找研发|水深|爪子/.test(line)) {
    return {
      label: "→ 已转跟进待办",
      className: "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]",
    };
  }
  if (/公司介绍别发|别放|全填进去|没听过|单列/.test(line)) {
    return {
      label: "→ 版本防错规则",
      className: "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]",
    };
  }
  if (/小表|一列|横向/.test(line)) {
    return {
      label: "→ 宽表排版核对",
      className: "bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]",
    };
  }
  return null;
}

/**
 * 解析 Excel 附件文本为表头 + 数据行 + 说明，支持小许残表与 SheetJS 导入表预览。
 */
function parseExcelMaterial(content: string): {
  headers: string[];
  rows: string[][];
  noteLines: string[];
} | null {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  let headers: string[] = [];
  const rows: string[][] = [];
  const noteLines: string[] = [];

  for (const line of lines) {
    if (line.startsWith("表头列：") || line.startsWith("表头:")) {
      const raw = line.replace(/^表头列?[:：]\s*/, "");
      headers = raw.split("|").map((c) => c.trim());
    } else if (/^原始第\s*\d+\s*行[:：]/.test(line)) {
      const raw = line.replace(/^原始第\s*\d+\s*行[:：]\s*/, "");
      rows.push(raw.split("|").map((c) => c.trim()));
    } else if (line.includes("|") && line.split("|").length >= 4) {
      const cols = line
        .split("|")
        .map((c) => c.trim())
        .filter((c, i, arr) => !(i === 0 && !c) && !(i === arr.length - 1 && !c));
      if (cols.every((c) => /^-+$/.test(c))) continue;
      if (headers.length === 0) headers = cols;
      else rows.push(cols);
    } else {
      noteLines.push(line);
    }
  }

  if (headers.length < 2) return null;
  return { headers, rows, noteLines };
}

function ExcelGridPreview({
  content,
  compact = false,
}: {
  content: string;
  compact?: boolean;
}) {
  const parsed = parseExcelMaterial(content);
  if (!parsed) {
    return (
      <pre className="font-sans text-[12px] leading-relaxed whitespace-pre-wrap text-[#334155]">
        {content}
      </pre>
    );
  }

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto rounded-lg border border-[#BAE6FD] bg-white">
        <table className="w-full border-collapse text-left text-[11px]">
          <thead>
            <tr className="border-b border-[#BAE6FD] bg-[#F0F9FF] text-[#0369A1]">
              {parsed.headers.map((h, idx) => (
                <th
                  key={`${h}-${idx}`}
                  className="border-r border-[#E0F2FE] px-2 py-1.5 font-semibold whitespace-nowrap last:border-r-0"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {parsed.rows.map((r, rIdx) => (
              <tr key={rIdx} className="bg-white">
                {parsed.headers.map((_, cIdx) => {
                  const cell = r[cIdx] ?? "";
                  const isEmptyPlaceholder =
                    !cell || cell === "(空)" || cell === "（空）";
                  return (
                    <td
                      key={cIdx}
                      className="border-r border-[#F1F5F9] px-2 py-1.5 whitespace-nowrap last:border-r-0"
                    >
                      {isEmptyPlaceholder ? (
                        <span className="inline-block rounded border border-dashed border-[#FCD34D] bg-[#FFFBEB] px-1.5 py-0.2 text-[10px] font-medium text-[#B45309]">
                          未填 (空)
                        </span>
                      ) : (
                        <span className="font-medium text-[#0F172A]">{cell}</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!compact && parsed.noteLines.length > 0 ? (
        <div className="rounded-lg bg-[#F8FAFC] px-2.5 py-1.5 text-[11px] leading-relaxed text-[#475569]">
          {parsed.noteLines.join("\n")}
        </div>
      ) : null}
    </div>
  );
}

function WechatConversationView({
  content,
  siblingExcel,
}: {
  content: string;
  siblingExcel?: SourceMaterial;
}) {
  const [expandedFile, setExpandedFile] = useState(true);
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  type ChatNode =
    | { kind: "divider"; label: string }
    | {
        kind: "msg";
        time: string;
        sender: string;
        text: string;
        isSelf: boolean;
        fileName?: string;
      };

  const nodes: ChatNode[] = [];
  for (const line of lines) {
    if (
      (line.startsWith("[") && line.endsWith("]")) ||
      (line.startsWith("【") && line.endsWith("】"))
    ) {
      nodes.push({
        kind: "divider",
        label: line.slice(1, -1).trim(),
      });
      continue;
    }

    const msgMatch = line.match(/^(\d{1,2}:\d{2})\s+([^：:]+)[：:]\s*(.+)$/);
    if (msgMatch) {
      const [, time, rawSender, body] = msgMatch;
      const sender = rawSender.trim();
      const isSelf = sender.includes("林可") || sender === "我" || sender.includes("我方");
      const fileMatch =
        body.match(/^\[附件\]\s*(.+)$/) ||
        body.match(/^发送附件\s*(.+\.(?:xlsx|xls|csv|docx|pdf))$/i);
      nodes.push({
        kind: "msg",
        time,
        sender,
        text: body,
        isSelf,
        fileName: fileMatch ? fileMatch[1].trim() : undefined,
      });
      continue;
    }

    // 非标准对话行（如通用自由粘贴）直接回退常规文本展示
    return (
      <pre className="mt-2 font-sans text-[12px] leading-relaxed whitespace-pre-wrap text-[#334155]">
        {content}
      </pre>
    );
  }

  return (
    <div className="mt-2.5 space-y-2.5 rounded-xl border border-[#E2E8F0] bg-[#F3F4F6] p-3">
      {nodes.map((node, idx) => {
        if (node.kind === "divider") {
          return (
            <div key={idx} className="flex justify-center py-0.5">
              <span className="rounded-full bg-[#E5E7EB] px-2.5 py-0.5 text-[10.5px] font-medium text-[#4B5563]">
                {node.label}
              </span>
            </div>
          );
        }

        const initial = node.sender.slice(0, 1);
        return (
          <div
            key={idx}
            className={cn(
              "flex items-start gap-2",
              node.isSelf ? "flex-row-reverse" : "flex-row"
            )}
          >
            <div
              className={cn(
                "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold shadow-2xs",
                node.isSelf
                  ? "bg-[#2563EB] text-white"
                  : "bg-white text-[#0F172A] ring-1 ring-[#E2E8F0]"
              )}
            >
              {initial}
            </div>

            <div
              className={cn(
                "max-w-[84%] space-y-1",
                node.isSelf ? "items-end text-right" : "items-start text-left"
              )}
            >
              <div
                className={cn(
                  "flex items-center gap-1.5 text-[10px] text-[#6B7280]",
                  node.isSelf && "justify-end"
                )}
              >
                <span className="font-medium">{node.sender}</span>
                <span className="font-mono-tabular">{node.time}</span>
              </div>

              {node.fileName ? (
                <div className="rounded-xl border border-[#CBD5E1] bg-white p-2.5 text-left shadow-2xs">
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex min-w-0 items-center gap-2">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#059669]">
                        <FileSpreadsheet className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-[12px] font-semibold text-[#0F172A]">
                          {node.fileName}
                        </div>
                        <div className="text-[10px] text-[#64748B]">
                          微信表格附件 · {siblingExcel ? "点击预览原表空项" : "已关联归档"}
                        </div>
                      </div>
                    </div>
                    {siblingExcel ? (
                      <button
                        type="button"
                        onClick={() => setExpandedFile((p) => !p)}
                        className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-[#F1F5F9] px-2 py-1 text-[10.5px] font-medium text-[#334155] hover:bg-[#E2E8F0]"
                      >
                        {expandedFile ? (
                          <>
                            收起 <ChevronUp className="h-3 w-3" />
                          </>
                        ) : (
                          <>
                            原表 <ChevronDown className="h-3 w-3" />
                          </>
                        )}
                      </button>
                    ) : null}
                  </div>

                  {siblingExcel && expandedFile ? (
                    <div className="mt-2 border-t border-[#F1F5F9] pt-2">
                      <ExcelGridPreview content={siblingExcel.content} compact />
                    </div>
                  ) : null}
                </div>
              ) : (
                <div
                  className={cn(
                    "inline-block rounded-xl px-3 py-2 text-left text-[12px] leading-relaxed shadow-2xs",
                    node.isSelf
                      ? "bg-[#95EC69]/90 text-[#0F172A]"
                      : "border border-[#E5E7EB] bg-white text-[#1F2937]"
                  )}
                >
                  {node.text}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MobileMemoNoteView({ content }: { content: string }) {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return (
    <div className="mt-2.5 rounded-xl border border-[#FDE68A] bg-[#FFFDF5] p-3">
      <div className="space-y-2">
        {lines.map((rawLine, idx) => {
          const clean = rawLine.replace(/^[•\-*]\s*/, "");
          const dest = inferMemoDestination(clean);
          return (
            <div
              key={idx}
              className="flex flex-wrap items-start justify-between gap-2 border-b border-dashed border-[#FDE68A]/75 pb-1.5 last:border-b-0 last:pb-0"
            >
              <div className="flex min-w-0 flex-1 items-start gap-2 text-[12px] leading-relaxed text-[#1E293B]">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D97706]" />
                <span>{clean}</span>
              </div>
              {dest ? (
                <span
                  className={cn(
                    "shrink-0 rounded-full border px-2 py-0.2 text-[10px] font-semibold",
                    dest.className
                  )}
                >
                  {dest.label}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CrmTicketView({ content }: { content: string }) {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const systemHead: string[] = [];
  const fields: Array<{ key: string; val: string }> = [];
  const followUp: string[] = [];
  let inFollowUp = false;

  const knownKeys = [
    "项目",
    "代理单位",
    "业主单位",
    "客户",
    "对接",
    "来源",
    "阶段",
    "预估金额",
    "预估",
    "需求",
    "预算摸底",
  ];

  for (const line of lines) {
    if (line === "跟进记录" || line.startsWith("备注")) {
      inFollowUp = true;
      if (line.startsWith("备注") && line.length > 2) {
        followUp.push(line.replace(/^备注[:：\s]*/, ""));
      }
      continue;
    }
    if (inFollowUp) {
      followUp.push(line);
      continue;
    }

    const matchedKey = knownKeys.find(
      (k) => line.startsWith(`${k} `) || line.startsWith(`${k}：`) || line.startsWith(`${k}:`)
    );
    if (matchedKey) {
      const val = line
        .slice(matchedKey.length)
        .replace(/^[:：\s]+/, "")
        .trim();
      fields.push({ key: matchedKey, val });
    } else if (fields.length === 0 && systemHead.length < 2) {
      systemHead.push(line);
    } else {
      followUp.push(line);
    }
  }

  if (fields.length < 2) {
    return (
      <pre className="mt-2.5 font-sans text-[12px] leading-relaxed whitespace-pre-wrap text-[#334155]">
        {content}
      </pre>
    );
  }

  return (
    <div className="mt-2.5 overflow-hidden rounded-xl border border-[#DBEAFE] bg-[#F8FAFC]">
      {systemHead.length > 0 ? (
        <div className="border-b border-[#DBEAFE] bg-[#EFF6FF]/75 px-3 py-1.5 font-mono text-[10.5px] text-[#1E40AF]">
          {systemHead.join(" · ")}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-px bg-[#E2E8F0] sm:grid-cols-2">
        {fields.map((f, idx) => (
          <div
            key={`${f.key}-${idx}`}
            className={cn(
              "bg-white px-3 py-2",
              f.val.length > 20 && "sm:col-span-2"
            )}
          >
            <div className="text-[10px] font-medium text-[#64748B]">
              {f.key}
            </div>
            <div className="mt-0.5 text-[12px] font-semibold text-[#0F172A]">
              {f.val}
            </div>
          </div>
        ))}
      </div>

      {followUp.length > 0 ? (
        <div className="border-t border-[#E2E8F0] bg-white px-3 py-2.5">
          <div className="mb-1 text-[10px] font-semibold text-[#64748B]">
            历史跟进摘要
          </div>
          <p className="text-[12px] leading-relaxed whitespace-pre-line text-[#334155]">
            {followUp.join("\n")}
          </p>
        </div>
      ) : null}
    </div>
  );
}

function TranscriptDialogueView({
  content,
  isMock,
}: {
  content: string;
  isMock?: boolean;
}) {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .filter((l) => !l.startsWith("【示例素材"));

  const metaLines: string[] = [];
  const turns: Array<{ speaker: string; text: string }> = [];

  for (const line of lines) {
    if (/^(地点|参会|时间)[:：]/.test(line)) {
      metaLines.push(line);
      continue;
    }
    const m = line.match(/^([^：:]{1,18})[：:]\s*(.+)$/);
    if (m) {
      turns.push({ speaker: m[1].trim(), text: m[2].trim() });
    } else {
      metaLines.push(line);
    }
  }

  return (
    <div className="mt-2.5 space-y-2.5">
      {isMock ? (
        <div className="flex items-center gap-1.5 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-1.5 text-[11px] text-[#92400E]">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
          <span>
            <strong>示例仿真素材</strong>：原赛题仅提供录音转写文件名，以下对话根据业务上下文仿真还原。
          </span>
        </div>
      ) : null}

      {metaLines.length > 0 ? (
        <div className="rounded-lg bg-[#F8FAFC] px-3 py-1.5 text-[11px] text-[#475569]">
          {metaLines.join(" ｜ ")}
        </div>
      ) : null}

      {turns.length > 0 ? (
        <div className="space-y-2 rounded-xl border border-[#EDE9FE] bg-[#FAF8FF] p-3">
          {turns.map((turn, idx) => {
            const isSelf = turn.speaker.includes("林可");
            return (
              <div key={idx} className="text-[12px] leading-relaxed">
                <span
                  className={cn(
                    "mr-1.5 inline-block rounded px-1.5 py-0.2 text-[11px] font-semibold",
                    isSelf
                      ? "bg-[#DBEAFE] text-[#1D4ED8]"
                      : "bg-[#EDE9FE] text-[#5B21B6]"
                  )}
                >
                  {turn.speaker}
                </span>
                <span className="text-[#334155]">{turn.text}</span>
              </div>
            );
          })}
        </div>
      ) : (
        <pre className="font-sans text-[12px] leading-relaxed whitespace-pre-wrap text-[#334155]">
          {content}
        </pre>
      )}
    </div>
  );
}

/**
 * 精准匹配最相关的唯一一份原始物料 ID，避免按首词模糊匹配导致多卡误高亮与 ref 覆盖。
 */
function findBestMatchedMaterialId(
  materials: SourceMaterial[],
  highlightRef: string | null
): string | null {
  if (!highlightRef || materials.length === 0) return null;
  const ref = highlightRef.trim();
  if (!ref) return null;

  const exactId = materials.find((m) => m.id === ref);
  if (exactId) return exactId.id;

  const exactTitle = materials.find((m) => m.title === ref);
  if (exactTitle) return exactTitle.id;

  const titleInclude = materials.find(
    (m) => m.title.includes(ref) || ref.includes(m.title)
  );
  if (titleInclude) return titleInclude.id;

  const timeMatches = ref.match(/\b\d{1,2}:\d{2}\b/g) ?? [];
  const [, quotePart] = ref.split(/[：:]/);
  const cleanQuote = quotePart?.trim();
  const tokens = ref
    .split(/[：:，,。；;\s·|]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);

  let bestId: string | null = null;
  let bestScore = 0;

  for (const mat of materials) {
    let score = 0;

    if (cleanQuote && cleanQuote.length >= 4) {
      if (mat.content.includes(cleanQuote)) score += 10;
      else if (mat.content.includes(cleanQuote.slice(0, 6))) score += 5;
    }

    for (const tm of timeMatches) {
      if (mat.content.includes(tm)) score += 6;
      if (mat.timestamp.includes(tm)) score += 4;
    }

    for (const tok of tokens) {
      if (mat.title.includes(tok)) score += 3;
      else if (mat.content.includes(tok)) score += 2;
    }

    if (score > bestScore) {
      bestScore = score;
      bestId = mat.id;
    }
  }

  return bestScore > 0 ? bestId : null;
}

export function SourceMaterialsDrawer({
  open,
  onOpenChange,
  materials,
  highlightRef,
}: SourceMaterialsDrawerProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [activeMaterialId, setActiveMaterialId] = useState<string | null>(null);

  const siblingExcel = materials.find((m) => m.type === "excel");

  const scrollToMaterial = useCallback(
    (materialId: string, behavior: ScrollBehavior = "smooth") => {
      const container = scrollContainerRef.current;
      const target = itemRefs.current[materialId];
      if (!container || !target) return;

      const containerRect = container.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const nextTop =
        container.scrollTop + (targetRect.top - containerRect.top) - 12;

      container.scrollTo({
        top: Math.max(0, nextTop),
        behavior,
      });
    },
    []
  );

  useEffect(() => {
    if (!open) return;
    const matchedId = findBestMatchedMaterialId(materials, highlightRef);
    setActiveMaterialId(matchedId);
  }, [open, highlightRef, materials]);

  useEffect(() => {
    if (!open || !activeMaterialId) return;

    let innerRaf = 0;
    let timer = 0;
    const outerRaf = window.requestAnimationFrame(() => {
      innerRaf = window.requestAnimationFrame(() => {
        timer = window.setTimeout(() => {
          scrollToMaterial(activeMaterialId, "smooth");
        }, 120);
      });
    });

    return () => {
      window.cancelAnimationFrame(outerRaf);
      window.cancelAnimationFrame(innerRaf);
      window.clearTimeout(timer);
    };
  }, [open, activeMaterialId, materials, scrollToMaterial]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex h-full w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-[540px]"
      >
        <SheetHeader className="shrink-0 border-b border-[#E2E8F0] px-5 pt-5 pb-3.5">
          <SheetTitle className="flex items-center gap-2 text-[16px] font-semibold text-[#0F172A]">
            <Paperclip className="h-4 w-4 text-[#2563EB]" />
            原始项目资料库 ({materials.length})
          </SheetTitle>
          <SheetDescription className="text-[12px] text-[#64748B]">
            完整归档 CRM 原项目卡、现场录音转写、手机随记、微信对话与附件原表；录音转写显式标明「示例仿真素材」。
          </SheetDescription>
        </SheetHeader>

        {/* Quick Jump Directory Bar */}
        {materials.length > 0 ? (
          <div className="shrink-0 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-0.5 text-[10.5px] font-medium text-[#64748B]">
                资料定位：
              </span>
              {materials.map((mat) => {
                const isSelected = activeMaterialId === mat.id;
                return (
                  <button
                    key={mat.id}
                    type="button"
                    onClick={() => {
                      setActiveMaterialId(mat.id);
                      scrollToMaterial(mat.id, "smooth");
                    }}
                    className={cn(
                      "cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors",
                      isSelected
                        ? "border-[#2563EB] bg-[#2563EB] text-white shadow-2xs"
                        : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#93C5FD] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                    )}
                  >
                    {shortDirectoryLabel(mat)}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <div
          ref={scrollContainerRef}
          className="min-h-0 flex-1 overflow-y-auto px-4 py-4"
        >
          <div className="space-y-3.5 pb-8">
            {materials.map((mat) => {
              const meta = MATERIAL_META[mat.type] ?? MATERIAL_META.note;
              const matched = activeMaterialId === mat.id;
              return (
                <div
                  key={mat.id}
                  ref={(el) => {
                    itemRefs.current[mat.id] = el;
                  }}
                  className={cn(
                    "scroll-mt-3 rounded-2xl border p-4 transition-all",
                    matched
                      ? "border-[#2563EB] bg-[#EFF6FF]/50 ring-2 ring-[#BFDBFE]"
                      : "border-[#E2E8F0] bg-white shadow-2xs"
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-semibold",
                          meta.badgeClass
                        )}
                      >
                        {meta.icon}
                        {meta.label}
                      </span>
                      <span className="text-[13px] font-semibold text-[#0F172A]">
                        {mat.title}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {matched ? (
                        <span className="rounded-full bg-[#2563EB] px-2 py-0.5 text-[10px] font-semibold text-white">
                          溯源命中
                        </span>
                      ) : null}
                      {mat.isMock ? (
                        <span className="rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-semibold text-[#B45309]">
                          示例仿真素材
                        </span>
                      ) : null}
                      <span className="font-mono-tabular text-[10px] text-[#94A3B8]">
                        {mat.timestamp}
                      </span>
                    </div>
                  </div>

                  {mat.type === "wechat" ? (
                    <WechatConversationView
                      content={mat.content}
                      siblingExcel={siblingExcel}
                    />
                  ) : mat.type === "note" ? (
                    <MobileMemoNoteView content={mat.content} />
                  ) : mat.type === "crm_card" ? (
                    <CrmTicketView content={mat.content} />
                  ) : mat.type === "transcript" ? (
                    <TranscriptDialogueView
                      content={mat.content}
                      isMock={mat.isMock}
                    />
                  ) : mat.type === "excel" ? (
                    <div className="mt-2.5">
                      <ExcelGridPreview content={mat.content} />
                    </div>
                  ) : (
                    <pre className="mt-2.5 rounded-xl bg-[#F8FAFC] p-3 font-sans text-[12px] leading-relaxed whitespace-pre-wrap text-[#334155]">
                      {mat.content}
                    </pre>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
