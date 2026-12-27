"use client";

import { Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { AutoResizeTextarea } from "@/components/workspace/AutoResizeTextarea";
import { cn } from "@/lib/utils";
import type { GenericTableData } from "@/types/flowview";

interface GenericTableBlockProps {
  table: GenericTableData;
  readOnly?: boolean;
  onChange?: (table: GenericTableData) => void;
  onRemoveBlock?: () => void;
}

export function GenericTableBlock({
  table,
  readOnly = false,
  onChange,
  onRemoveBlock,
}: GenericTableBlockProps) {
  const updateCell = (rIdx: number, cIdx: number, val: string) => {
    if (!onChange) return;
    onChange({
      ...table,
      rows: table.rows.map((row, ri) =>
        ri === rIdx ? row.map((cell, ci) => (ci === cIdx ? val : cell)) : row
      ),
    });
  };

  const addRow = () => {
    if (!onChange) return;
    onChange({
      ...table,
      rows: [...table.rows, table.columns.map(() => "")],
    });
  };

  const removeRow = (rIdx: number) => {
    if (!onChange) return;
    onChange({
      ...table,
      rows: table.rows.filter((_, idx) => idx !== rIdx),
    });
  };

  const updateColumnHeader = (cIdx: number, val: string) => {
    if (!onChange) return;
    onChange({
      ...table,
      columns: table.columns.map((col, idx) => (idx === cIdx ? val : col)),
    });
  };

  const addColumn = () => {
    if (!onChange) return;
    onChange({
      ...table,
      columns: [...table.columns, `新列 ${table.columns.length + 1}`],
      rows: table.rows.map((row) => [...row, ""]),
    });
  };

  const removeColumn = (cIdx: number) => {
    if (!onChange) return;
    if (table.columns.length <= 1) {
      toast.warning("表格至少保留 1 列；如需删除整张表请点击「移除表格」");
      return;
    }
    onChange({
      ...table,
      columns: table.columns.filter((_, idx) => idx !== cIdx),
      rows: table.rows.map((row) => row.filter((_, idx) => idx !== cIdx)),
    });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        {readOnly ? (
          <h3 className="text-[14px] font-semibold text-[#0F172A]">
            {table.title}
          </h3>
        ) : (
          <input
            value={table.title}
            onChange={(e) =>
              onChange?.({ ...table, title: e.target.value })
            }
            className="flex-1 bg-transparent text-[14px] font-semibold text-[#0F172A] outline-none focus:rounded focus:bg-[#F8FAFC] focus:ring-1 focus:ring-[#2563EB]/30"
          />
        )}
        {!readOnly ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={addRow}
              className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-1 text-[11px] font-medium text-[#475569] hover:border-[#2563EB] hover:text-[#2563EB]"
            >
              <Plus className="h-3 w-3" />
              新增一行
            </button>
            <button
              type="button"
              onClick={addColumn}
              className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-1 text-[11px] font-medium text-[#475569] hover:border-[#2563EB] hover:text-[#2563EB]"
            >
              <Plus className="h-3 w-3" />
              新增一列
            </button>
            {onRemoveBlock ? (
              <button
                type="button"
                onClick={onRemoveBlock}
                className="inline-flex items-center gap-1 rounded-md border border-transparent px-2 py-1 text-[11px] font-medium text-[#94A3B8] transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
              >
                <Trash2 className="h-3 w-3" />
                移除表格
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
        <table
          className={cn(
            "w-full border-collapse text-left text-[12px]",
            table.columns.length >= 6
              ? "min-w-[740px] table-auto"
              : "table-fixed"
          )}
        >
          <thead className="bg-[#F8FAFC] text-[#475569]">
            <tr className="border-b border-[#E2E8F0]">
              {table.columns.map((col, idx) => (
                <th
                  key={idx}
                  className="group/col px-2.5 py-2 font-semibold whitespace-normal"
                >
                  {readOnly ? (
                    col
                  ) : (
                    <div className="flex items-center gap-1">
                      <input
                        size={1}
                        value={col}
                        onChange={(e) => updateColumnHeader(idx, e.target.value)}
                        title="点击修改列头名称"
                        className="min-w-0 w-full flex-1 bg-transparent text-[12px] font-semibold text-[#475569] outline-none focus:rounded focus:bg-white focus:px-1 focus:ring-1 focus:ring-[#2563EB]/40"
                      />
                      <button
                        type="button"
                        onClick={() => removeColumn(idx)}
                        aria-label={`删除列 ${col}`}
                        title="删除此列"
                        className="rounded p-0.5 text-[#94A3B8] opacity-0 transition-opacity group-hover/col:opacity-100 hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </th>
              ))}
              {!readOnly ? <th className="w-8 px-1.5 py-2" /> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {table.rows.map((row, rIdx) => (
              <tr key={rIdx} className="group bg-white hover:bg-[#F8FAFC]">
                {table.columns.map((_, cIdx) => (
                  <td key={cIdx} className="px-2.5 py-2 align-top">
                    {readOnly ? (
                      <span className="block leading-snug whitespace-pre-wrap text-[#334155]">
                        {row[cIdx] ?? ""}
                      </span>
                    ) : (
                      <AutoResizeTextarea
                        value={row[cIdx] ?? ""}
                        onChange={(val) => updateCell(rIdx, cIdx, val)}
                        minRows={1}
                        className={cn(
                          "w-full text-[12px] leading-snug text-[#334155] focus:rounded focus:bg-white focus:px-1 focus:ring-1 focus:ring-[#2563EB]/40",
                          table.columns.length >= 6 ? "min-w-[72px]" : "min-w-0"
                        )}
                      />
                    )}
                  </td>
                ))}
                {!readOnly ? (
                  <td className="px-1.5 py-2 text-right align-top">
                    <button
                      type="button"
                      onClick={() => removeRow(rIdx)}
                      aria-label="删除行"
                      className="text-[#94A3B8] opacity-0 transition-opacity group-hover:opacity-100 hover:text-[#DC2626]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
