import * as XLSX from "xlsx";
import type { GenericTableData } from "@/types/flowview";

export interface ParsedImportedFile {
  id: string;
  fileName: string;
  fileType: "excel" | "text";
  sizeBytes: number;
  textSummary: string;
  tableData?: GenericTableData;
  rowCount?: number;
  colCount?: number;
}

function toSafeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function cellToString(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function buildMarkdownTable(columns: string[], rows: string[][]): string {
  const header = `| ${columns.join(" | ")} |`;
  const sep = `| ${columns.map(() => "---").join(" | ")} |`;
  const body = rows
    .slice(0, 20)
    .map((r) => `| ${columns.map((_, idx) => r[idx] ?? "").join(" | ")} |`)
    .join("\n");
  return [header, sep, body].filter(Boolean).join("\n");
}

export async function parseImportedFile(
  file: File
): Promise<ParsedImportedFile> {
  const lower = file.name.toLowerCase();
  const isExcel =
    lower.endsWith(".xlsx") ||
    lower.endsWith(".xls") ||
    lower.endsWith(".csv");

  if (isExcel) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array" });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      throw new Error(`文件「${file.name}」中未读取到有效工作表`);
    }
    const sheet = workbook.Sheets[firstSheetName];
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      blankrows: false,
      defval: "",
    });

    const nonEmptyRows = matrix
      .map((row) => (Array.isArray(row) ? row.map(cellToString) : []))
      .filter((row) => row.some((cell) => cell.length > 0));

    if (nonEmptyRows.length === 0) {
      throw new Error(`工作表「${firstSheetName}」为空`);
    }

    const rawHeaders = nonEmptyRows[0];
    const maxCols = nonEmptyRows.reduce(
      (max, row) => Math.max(max, row.length),
      rawHeaders.length
    );

    const columns = Array.from({ length: maxCols }, (_, idx) => {
      const h = rawHeaders[idx]?.trim();
      return h && h.length > 0 ? h : `列${idx + 1}`;
    });

    const rows = nonEmptyRows.slice(1).map((row) =>
      columns.map((_, idx) => row[idx] ?? "")
    );

    const tableData: GenericTableData = {
      id: toSafeId("tbl"),
      title: file.name.replace(/\.(xlsx|xls|csv)$/i, ""),
      columns,
      rows,
    };

    const mdPreview = buildMarkdownTable(columns, rows);
    return {
      id: toSafeId("file"),
      fileName: file.name,
      fileType: "excel",
      sizeBytes: file.size,
      textSummary: `【表格附件：${file.name}（工作表：${firstSheetName}，${columns.length} 列 × ${rows.length} 行）】\n${mdPreview}`,
      tableData,
      rowCount: rows.length,
      colCount: columns.length,
    };
  }

  const content = await file.text();
  return {
    id: toSafeId("file"),
    fileName: file.name,
    fileType: "text",
    sizeBytes: file.size,
    textSummary: `【文本附件：${file.name}】\n${content.trim()}`,
  };
}
