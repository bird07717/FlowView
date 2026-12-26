import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  Packer,
  PageNumber,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import { saveAs } from "file-saver";
import {
  buildSafeExportFileName,
  formatEngineeringHeaderMeta,
  sanitizeFileBaseName,
} from "@/lib/export-naming";
import type { ExportDocumentOptions } from "@/lib/export-pdf";
import {
  DEFAULT_VIDEO_INDEX_COLUMNS,
  DEFAULT_VIDEO_INDEX_TITLE,
  hasWideVideoIndex,
} from "@/lib/video-index-defaults";
import type { ProjectVersion } from "@/types/flowview";

const FONT_ZH = "Microsoft YaHei";

function makeTextRun(
  text: string,
  opts?: { bold?: boolean; size?: number; color?: string }
): TextRun {
  return new TextRun({
    text,
    font: FONT_ZH,
    bold: opts?.bold ?? false,
    size: opts?.size ?? 21, // 10.5pt
    color: opts?.color ?? "1E293B",
  });
}

function buildDocxTable(headers: string[], rows: string[][]): Table {
  const border = {
    style: BorderStyle.SINGLE,
    size: 4,
    color: "CBD5E1",
  };

  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map(
      (h) =>
        new TableCell({
          shading: { type: ShadingType.CLEAR, fill: "F1F5F9" },
          borders: { top: border, bottom: border, left: border, right: border },
          children: [
            new Paragraph({
              spacing: { before: 60, after: 60 },
              children: [makeTextRun(h, { bold: true, size: 19, color: "0F172A" })],
            }),
          ],
        })
    ),
  });

  const bodyRows = rows.map(
    (r) =>
      new TableRow({
        children: headers.map(
          (_, idx) =>
            new TableCell({
              borders: { top: border, bottom: border, left: border, right: border },
              children: [
                new Paragraph({
                  spacing: { before: 50, after: 50 },
                  children: [
                    makeTextRun(r[idx] ?? "", { size: 18, color: "334155" }),
                  ],
                }),
              ],
            })
        ),
      })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [headerRow, ...bodyRows],
  });
}

export async function exportVersionToDocx(
  projectName: string,
  version: ProjectVersion,
  options?: ExportDocumentOptions
): Promise<string> {
  const hasWideTable = Boolean(
    hasWideVideoIndex(version) ||
      (version.genericTable && version.genericTable.columns.length >= 6)
  );
  const useLandscape =
    version.printOrientation === "landscape" || hasWideTable;
  const headerMeta = formatEngineeringHeaderMeta(version, options?.updatedAt);

  const children: Array<Paragraph | Table> = [];

  children.push(
    new Paragraph({
      spacing: { after: 120 },
      border: {
        bottom: { style: BorderStyle.SINGLE, size: 4, color: "E2E8F0" },
      },
      children: [
        makeTextRun(version.docHeaderBrand || projectName, {
          bold: true,
          size: 18,
          color: "475569",
        }),
        makeTextRun(
          `    |    ${headerMeta.docStatusLabel} · ${headerMeta.dateText}`,
          { size: 17, color: "64748B" }
        ),
        ...(headerMeta.sampleEnabled
          ? [
              makeTextRun("    [样 例 · 仅供版式确认]", {
                bold: true,
                size: 18,
                color: "B91C1C",
              }),
            ]
          : []),
      ],
    })
  );

  children.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 80 },
      children: [
        makeTextRun(version.docTitle || projectName, {
          bold: true,
          size: 36,
          color: "0F172A",
        }),
      ],
    })
  );

  if (version.docSubtitle) {
    children.push(
      new Paragraph({
        spacing: { after: 180 },
        children: [
          makeTextRun(version.docSubtitle, { size: 22, color: "64748B" }),
        ],
      })
    );
  }

  if (version.introText) {
    children.push(
      new Paragraph({
        spacing: { after: 200, line: 340 },
        children: [makeTextRun(version.introText, { size: 21, color: "334155" })],
      })
    );
  }

  if (version.quoteHeader) {
    children.push(
      new Paragraph({
        spacing: { before: 80, after: 120 },
        children: [
          makeTextRun(`客户抬头（已锁定）：${version.quoteHeader}`, {
            bold: true,
            size: 21,
            color: "92400E",
          }),
        ],
      })
    );
  }

  if (version.inspectionRows && version.inspectionRows.length > 0) {
    const sectionTitle = version.videoIndexTitle ?? DEFAULT_VIDEO_INDEX_TITLE;
    children.push(
      new Paragraph({
        spacing: { before: 120, after: 100 },
        children: [
          makeTextRun(sectionTitle, {
            bold: true,
            size: 24,
            color: "0F172A",
          }),
        ],
      })
    );
    if (version.videoIndexMode === "compact") {
      children.push(
        buildDocxTable(
          ["视频时间码", "关键画面说明"],
          version.inspectionRows.map((r) => [r.videoTimecode, r.summary])
        )
      );
    } else {
      const header = version.videoIndexColumns ?? DEFAULT_VIDEO_INDEX_COLUMNS;
      children.push(
        buildDocxTable(
          [...header],
          version.inspectionRows.map((r) => [
            r.bridgeName,
            r.pierCode,
            r.orientation,
            r.capturedAt,
            r.rawFileName,
            r.videoTimecode,
            r.summary,
          ])
        )
      );
    }
  }

  if (version.genericTable) {
    children.push(
      new Paragraph({
        spacing: { before: 160, after: 100 },
        children: [
          makeTextRun(version.genericTable.title, {
            bold: true,
            size: 24,
            color: "0F172A",
          }),
        ],
      })
    );
    children.push(
      buildDocxTable(version.genericTable.columns, version.genericTable.rows)
    );
  }

  if (version.quoteItems && version.quoteItems.length > 0) {
    let total = 0;
    const rows = version.quoteItems.map((item) => {
      if (item.unitPrice !== null) total += item.unitPrice * item.qty;
      return [
        item.name,
        item.spec,
        String(item.qty),
        item.unitPrice === null
          ? "待确认挂起"
          : `¥${(item.unitPrice * item.qty).toLocaleString("zh-CN")}`,
      ];
    });
    rows.push(["合计（已确认项）", "示例参考价", "", `¥${total.toLocaleString("zh-CN")}`]);
    children.push(
      new Paragraph({
        spacing: { before: 160, after: 100 },
        children: [
          makeTextRun("分项报价明细", {
            bold: true,
            size: 24,
            color: "0F172A",
          }),
        ],
      })
    );
    children.push(buildDocxTable(["项目", "规格说明", "数量", "金额"], rows));
  }

  for (const sec of version.sections) {
    children.push(
      new Paragraph({
        spacing: { before: 220, after: 80 },
        children: [
          makeTextRun(sec.heading, { bold: true, size: 24, color: "0F172A" }),
        ],
      })
    );
    for (const line of sec.body.split(/\r?\n/)) {
      if (!line.trim()) continue;
      children.push(
        new Paragraph({
          spacing: { after: 60, line: 320 },
          children: [makeTextRun(line, { size: 21, color: "334155" })],
        })
      );
    }
  }

  if (version.footerNote) {
    children.push(
      new Paragraph({
        spacing: { before: 260 },
        children: [
          makeTextRun(version.footerNote, { size: 18, color: "64748B" }),
        ],
      })
    );
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              orientation: useLandscape
                ? PageOrientation.LANDSCAPE
                : PageOrientation.PORTRAIT,
            },
            margin: {
              top: 720,
              bottom: 720,
              left: 720,
              right: 720,
            },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  makeTextRun(`${headerMeta.dateText}  ·  第 `, {
                    size: 17,
                    color: "94A3B8",
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    font: FONT_ZH,
                    size: 17,
                    color: "64748B",
                  }),
                  makeTextRun(" 页 / 共 ", { size: 17, color: "94A3B8" }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    font: FONT_ZH,
                    size: 17,
                    color: "64748B",
                  }),
                  makeTextRun(" 页", { size: 17, color: "94A3B8" }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const { defaultBaseName } = buildSafeExportFileName(
    projectName,
    version,
    options?.updatedAt
  );
  const baseName = options?.customFileName
    ? sanitizeFileBaseName(options.customFileName, defaultBaseName)
    : defaultBaseName;
  const finalFileName = `${baseName}.docx`;
  saveAs(blob, finalFileName);
  return finalFileName;
}
