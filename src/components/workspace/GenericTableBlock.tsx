"use client";

import { Plus, Trash2 } from "lucide-react";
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
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={addRow}
              className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-1 text-[11px] font-medium text-[#475569] hover:border-[#2563EB] hover:text-[#2563EB]"
            >
              <Plus className="h-3 w-3" />
              新增一行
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
        <table className="w-full min-w-[560px] border-collapse text-left text-[12px]">
          <thead className="bg-[#F8FAFC] text-[#475569]">
            <tr className="border-b border-[#E2E8F0]">
              {table.columns.map((col, idx) => (
                <th key={`${col}-${idx}`} className="px-3 py-2.5 font-semibold whitespace-nowrap">
                  {col}
                </th>
              ))}
              {!readOnly ? <th className="w-10 px-2 py-2.5" /> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {table.rows.map((row, rIdx) => (
              <tr key={rIdx} className="group bg-white hover:bg-[#F8FAFC]">
                {table.columns.map((_, cIdx) => (
                  <td key={cIdx} className="px-3 py-2">
                    {readOnly ? (
                      <span className="text-[#334155]">{row[cIdx] ?? ""}</span>
                    ) : (
                      <input
                        value={row[cIdx] ?? ""}
                        onChange={(e) => updateCell(rIdx, cIdx, e.target.value)}
                        className="w-full bg-transparent text-[12px] text-[#334155] outline-none focus:rounded focus:bg-white focus:ring-1 focus:ring-[#2563EB]/40"
                      />
                    )}
                  </td>
                ))}
                {!readOnly ? (
                  <td className="px-2 py-2 text-right">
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
