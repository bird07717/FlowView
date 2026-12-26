"use client";

import { useState } from "react";
import { Check, Copy, Lock, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AutoResizeTextarea } from "@/components/workspace/AutoResizeTextarea";
import { cn } from "@/lib/utils";
import type { QuoteItem } from "@/types/flowview";

interface QuoteSheetBlockProps {
  quoteHeader?: string;
  quoteItems: QuoteItem[];
  wechatReplyDraft?: string;
  readOnly?: boolean;
  onChangeHeader?: (header: string) => void;
  onChangeItems?: (items: QuoteItem[]) => void;
  onChangeWechatDraft?: (draft: string) => void;
  onRemoveBlock?: () => void;
}

export function QuoteSheetBlock({
  quoteHeader,
  quoteItems,
  wechatReplyDraft,
  readOnly = false,
  onChangeHeader,
  onChangeItems,
  onChangeWechatDraft,
  onRemoveBlock,
}: QuoteSheetBlockProps) {
  const [editingHeader, setEditingHeader] = useState(false);

  const confirmedTotal = quoteItems.reduce(
    (sum, item) =>
      item.unitPrice !== null ? sum + item.unitPrice * item.qty : sum,
    0
  );
  const pendingCount = quoteItems.filter((i) => i.unitPrice === null).length;

  const updateItem = (id: string, patch: Partial<QuoteItem>) => {
    if (!onChangeItems) return;
    onChangeItems(
      quoteItems.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const addItem = () => {
    if (!onChangeItems) return;
    onChangeItems([
      ...quoteItems,
      {
        id: `q-${Date.now().toString(36)}`,
        name: "新增选配项",
        spec: "请补充规格说明",
        qty: 1,
        unitPrice: 0,
      },
    ]);
  };

  const removeItem = (id: string) => {
    if (!onChangeItems) return;
    onChangeItems(quoteItems.filter((i) => i.id !== id));
  };

  const handleCopyReply = async () => {
    if (!wechatReplyDraft) return;
    try {
      await navigator.clipboard.writeText(wechatReplyDraft);
      toast.success("已复制微信回复话术");
    } catch {
      toast.error("复制失败，请手动选中复制");
    }
  };

  return (
    <div className="space-y-4">
      {/* Locked Quote Header Banner */}
      {quoteHeader !== undefined ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-2.5 text-[12px]">
          <div className="flex min-w-0 flex-1 items-center gap-2 text-[#92400E]">
            <Lock className="h-4 w-4 shrink-0 text-[#D97706]" />
            <span className="shrink-0 font-semibold">抬头物理锁定：</span>
            {editingHeader && !readOnly ? (
              <input
                value={quoteHeader}
                onChange={(e) => onChangeHeader?.(e.target.value)}
                onBlur={() => setEditingHeader(false)}
                autoFocus
                className="min-w-[180px] flex-1 rounded border border-[#FCD34D] bg-white px-2 py-0.5 text-[12px] font-semibold text-[#0F172A] outline-none"
              />
            ) : (
              <span className="truncate font-semibold text-[#0F172A]">
                {quoteHeader}
              </span>
            )}
          </div>
          {!readOnly ? (
            <button
              type="button"
              onClick={() => setEditingHeader((v) => !v)}
              className="text-[11px] font-medium text-[#B45309] underline hover:text-[#92400E]"
            >
              {editingHeader ? "完成" : "调整抬头"}
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Quote table */}
      <div className="overflow-hidden rounded-xl border border-[#E2E8F0]">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2">
          <div className="flex items-center gap-2">
            <span className="text-[12px] font-semibold text-[#0F172A]">
              分项报价明细
            </span>
            <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-medium text-[#B45309]">
              示例参考价
            </span>
          </div>
          {!readOnly ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={addItem}
                className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-0.5 text-[11px] font-medium text-[#475569] hover:border-[#2563EB] hover:text-[#2563EB]"
              >
                <Plus className="h-3 w-3" />
                添加行
              </button>
              {onRemoveBlock ? (
                <button
                  type="button"
                  onClick={onRemoveBlock}
                  className="inline-flex items-center gap-1 rounded-md border border-transparent px-2 py-0.5 text-[11px] font-medium text-[#94A3B8] transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                >
                  <Trash2 className="h-3 w-3" />
                  移除报价单
                </button>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="divide-y divide-[#F1F5F9]">
          {quoteItems.map((item) => {
            const isPending = item.unitPrice === null;
            return (
              <div
                key={item.id}
                className={cn(
                  "flex flex-col gap-2.5 px-4 py-3 text-[12px] sm:flex-row sm:items-center sm:justify-between",
                  isPending ? "bg-[#FFFBEB]" : "bg-white"
                )}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  {readOnly ? (
                    <>
                      <div className="font-semibold text-[#0F172A]">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-[#64748B]">
                        {isPending ? item.pendingNote || item.spec : item.spec}
                      </div>
                    </>
                  ) : (
                    <>
                      <input
                        value={item.name}
                        onChange={(e) =>
                          updateItem(item.id, { name: e.target.value })
                        }
                        className="w-full bg-transparent text-[13px] font-semibold text-[#0F172A] outline-none focus:rounded focus:bg-white focus:px-1 focus:ring-1 focus:ring-[#2563EB]/40"
                      />
                      <input
                        value={item.spec}
                        onChange={(e) =>
                          updateItem(item.id, { spec: e.target.value })
                        }
                        className="w-full bg-transparent text-[11px] text-[#64748B] outline-none focus:rounded focus:bg-white focus:px-1 focus:ring-1 focus:ring-[#2563EB]/40"
                      />
                      {isPending && item.pendingNote ? (
                        <div className="inline-flex items-center gap-1 rounded-md border border-[#FDE68A] bg-white px-2 py-0.5 text-[11px] font-medium text-[#B45309]">
                          {item.pendingNote}
                        </div>
                      ) : null}
                    </>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {!readOnly ? (
                    <>
                      <label className="flex items-center gap-1 text-[11px] text-[#64748B]">
                        数量
                        <input
                          type="number"
                          min={1}
                          value={item.qty}
                          onChange={(e) =>
                            updateItem(item.id, {
                              qty: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className="font-mono-tabular h-7 w-12 rounded border border-[#E2E8F0] bg-white px-1.5 text-center text-[12px] text-[#0F172A] outline-none focus:border-[#2563EB]"
                        />
                      </label>
                      {isPending ? (
                        <button
                          type="button"
                          onClick={() =>
                            updateItem(item.id, {
                              unitPrice: 15000,
                              pendingNote: undefined,
                            })
                          }
                          className="inline-flex h-7 items-center gap-1 rounded-md bg-[#D97706] px-2.5 text-[11px] font-medium text-white hover:bg-[#B45309]"
                        >
                          <Check className="h-3 w-3" />
                          快捷补录 ¥15,000
                        </button>
                      ) : (
                        <label className="flex items-center gap-1 text-[11px] text-[#64748B]">
                          ¥
                          <input
                            type="number"
                            min={0}
                            step={500}
                            value={item.unitPrice ?? 0}
                            onChange={(e) =>
                              updateItem(item.id, {
                                unitPrice: Math.max(
                                  0,
                                  Number(e.target.value) || 0
                                ),
                              })
                            }
                            className="font-mono-tabular h-7 w-24 rounded border border-[#E2E8F0] bg-white px-2 text-right text-[12px] font-semibold text-[#0F172A] outline-none focus:border-[#2563EB]"
                          />
                        </label>
                      )}
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label="移除报价行"
                        className="rounded p-1 text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  ) : (
                    <span className="font-mono-tabular text-[13px] font-semibold text-[#0F172A]">
                      {isPending
                        ? "待确认挂起"
                        : `¥${(item.unitPrice! * item.qty).toLocaleString("zh-CN")}`}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-[13px]">
          <span className="text-[#475569]">
            {pendingCount > 0 ? (
              <span className="text-[12px] text-[#B45309]">
                已确认项小计（另有 {pendingCount} 项待定挂起）
              </span>
            ) : (
              <span className="font-medium">含税参考合计</span>
            )}
          </span>
          <span className="font-mono-tabular text-[18px] font-bold text-[#0F172A]">
            ¥{confirmedTotal.toLocaleString("zh-CN")}
          </span>
        </div>
      </div>

      {/* WeChat Reply Draft */}
      {wechatReplyDraft !== undefined ? (
        <div className="space-y-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5]/60 p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold text-[#047857]">
              配套微信回复话术草稿
            </span>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => void handleCopyReply()}
              className="gap-1 border-[#A7F3D0] bg-white text-[#059669] hover:bg-[#ECFDF5]"
            >
              <Copy className="h-3 w-3" />
              复制话术
            </Button>
          </div>
          {readOnly ? (
            <p className="text-[12px] leading-relaxed whitespace-pre-line text-[#1E293B]">
              {wechatReplyDraft}
            </p>
          ) : (
            <AutoResizeTextarea
              value={wechatReplyDraft}
              onChange={(v) => onChangeWechatDraft?.(v)}
              minRows={3}
              className="text-[12px] leading-relaxed text-[#1E293B]"
            />
          )}
        </div>
      ) : null}
    </div>
  );
}
