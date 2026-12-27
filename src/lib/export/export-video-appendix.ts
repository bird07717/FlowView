import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  ImageRun,
  Packer,
  PageNumber,
  Paragraph,
  TextRun,
} from "docx";
import { saveAs } from "file-saver";
import { jsPDF } from "jspdf";
import { domToPng } from "modern-screenshot";
import {
  buildSafeExportFileName,
  formatEngineeringHeaderMeta,
} from "@/lib/export/export-naming";
import type { ProjectVersion, VideoAppendixFrame } from "@/types/flowview";

const FONT_ZH = "Microsoft YaHei";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function sanitizePart(text: string): string {
  return (
    text
      .trim()
      .replace(/[\\/:*?"<>|\s]+/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_|_$/g, "")
      .slice(0, 40) || "frame"
  );
}

function dataUrlToUint8Array(dataUrl: string): {
  bytes: Uint8Array;
  imageType: "jpg" | "png";
} {
  const commaIdx = dataUrl.indexOf(",");
  const header = commaIdx >= 0 ? dataUrl.slice(0, commaIdx) : "";
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const imageType: "jpg" | "png" = header.includes("image/png") ? "png" : "jpg";

  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return { bytes, imageType };
}

function readImageDimensions(
  dataUrl: string
): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      } else {
        resolve({ width: 720, height: 405 });
      }
    };
    img.onerror = () => resolve({ width: 720, height: 405 });
    img.src = dataUrl;
  });
}

function chunkAppendixFrames(
  frames: VideoAppendixFrame[]
): VideoAppendixFrame[][] {
  if (frames.length === 0) return [];
  const pages: VideoAppendixFrame[][] = [];
  pages.push(frames.slice(0, 4));
  for (let i = 4; i < frames.length; i += 6) {
    pages.push(frames.slice(i, i + 6));
  }
  return pages;
}

function buildAppendixPageHtml(params: {
  projectName: string;
  version: ProjectVersion;
  frames: VideoAppendixFrame[];
  startIndex: number;
  totalFrames: number;
  isFirstPage: boolean;
  pageNumber: number;
  totalPages: number;
  singleColumn: boolean;
  updatedAt?: string;
}): string {
  const {
    projectName,
    version,
    frames,
    startIndex,
    totalFrames,
    isFirstPage,
    pageNumber,
    totalPages,
    singleColumn,
    updatedAt,
  } = params;
  const headerMeta = formatEngineeringHeaderMeta(version, updatedAt);

  const cardsHtml = frames
    .map((frame, idx) => {
      const seq = String(startIndex + idx + 1).padStart(2, "0");
      const metaParts = [frame.bridgeName, frame.pierCode, frame.orientation]
        .filter((s) => Boolean(s && s.trim()))
        .join(" · ");
      const sourceLabel =
        frame.sourceType === "video_frame" ? "原片实截帧" : "演示仿真帧";

      return `<div style="border:1px solid #E2E8F0;border-radius:10px;overflow:hidden;background:#FFFFFF;display:flex;flex-direction:column;">
        <div style="background:#0F172A;padding:0;display:flex;align-items:center;justify-content:center;aspect-ratio:16/9;overflow:hidden;">
          <img src="${frame.imageDataUrl}" alt="附图 ${seq}" style="width:100%;height:100%;object-fit:contain;display:block;background:#0F172A;" />
        </div>
        <div style="padding:10px 12px;display:flex;flex-direction:column;gap:4px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <span style="font-size:12px;font-weight:700;color:#0F172A;">附图 ${seq} · ${escapeHtml(metaParts || frame.pierCode)}</span>
            <span style="font-size:10px;font-weight:600;color:#0369A1;background:#E0F2FE;padding:2px 6px;border-radius:4px;white-space:nowrap;">${escapeHtml(frame.timecode)}</span>
          </div>
          <div style="font-size:11.5px;line-height:1.55;color:#334155;white-space:pre-wrap;word-break:break-word;">${escapeHtml(frame.caption || "（无图注说明）")}</div>
          <div style="font-size:10px;color:#94A3B8;margin-top:2px;display:flex;justify-content:space-between;gap:8px;">
            <span>${escapeHtml(sourceLabel)}</span>
            <span>截取时间：${escapeHtml(frame.capturedAt)}</span>
          </div>
        </div>
      </div>`;
    })
    .join("");

  const headerSection = isFirstPage
    ? `<div style="font-size:11.5px;color:#64748B;border-bottom:1px solid #E2E8F0;padding-bottom:8px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;">
        <span style="font-weight:600;color:#334155;">${escapeHtml(version.docHeaderBrand || projectName)}</span>
        <span>${escapeHtml(headerMeta.docStatusLabel)} · ${escapeHtml(headerMeta.dateText)}</span>
      </div>
      <h1 style="font-size:21px;font-weight:700;color:#0F172A;margin:0 0 4px 0;line-height:1.3;">影像关键帧附录</h1>
      <p style="font-size:12px;color:#64748B;margin:0 0 16px 0;">${escapeHtml(version.docTitle || projectName)} · 共收录 ${totalFrames} 张关键打点截图（按时间码升序排列）</p>`
    : `<div style="font-size:11.5px;color:#64748B;border-bottom:1px solid #E2E8F0;padding-bottom:8px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;">
        <span style="font-weight:600;color:#334155;">${escapeHtml(version.docTitle || projectName)} · 影像关键帧附录（续）</span>
        <span>第 ${pageNumber} / ${totalPages} 页</span>
      </div>`;

  const gridStyle = singleColumn
    ? "display:grid;grid-template-columns:1fr;gap:16px;"
    : "display:grid;grid-template-columns:1fr 1fr;gap:14px;";

  return `<div style="position:relative;width:740px;background:#FFFFFF;color:#0F172A;padding:34px 36px;font-family:'PingFang SC','Microsoft YaHei',Inter,sans-serif;box-sizing:border-box;">
    ${headerSection}
    <div style="${gridStyle}">${cardsHtml}</div>
    ${
      version.footerNote
        ? `<div style="margin-top:18px;padding-top:10px;border-top:1px solid #E2E8F0;font-size:10px;color:#64748B;">${escapeHtml(version.footerNote)}</div>`
        : ""
    }
  </div>`;
}

async function waitForImagesLoaded(container: HTMLElement): Promise<void> {
  const imgs = Array.from(container.querySelectorAll("img"));
  await Promise.all(
    imgs.map((img) => {
      if (img.complete && img.naturalWidth > 0) return Promise.resolve();
      return new Promise<void>((resolve) => {
        img.addEventListener("load", () => resolve(), { once: true });
        img.addEventListener("error", () => resolve(), { once: true });
      });
    })
  );
}

/**
 * 导出高清 A4 影像关键帧附录 PDF：
 * 逐页分块渲染离屏纯 HEX HTML（每页 4/6 帧网格），规避 oklch() 与跨页切图问题。
 */
export async function exportVideoAppendixToPdf(
  projectName: string,
  version: ProjectVersion,
  frames: VideoAppendixFrame[],
  updatedAt?: string
): Promise<string> {
  if (frames.length === 0) {
    throw new Error("请先至少截取一张打点画面再下载附录");
  }

  const ordered = [...frames].sort((a, b) => a.seconds - b.seconds);
  const pages = chunkAppendixFrames(ordered);
  const singleColumn = ordered.length <= 2;

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const margin = 8;
  const usableW = pageW - margin * 2;
  const usableH = pageH - margin * 2 - 4;
  const { dateText } = formatEngineeringHeaderMeta(version, updatedAt);

  let startIndex = 0;
  for (let p = 0; p < pages.length; p++) {
    const pageFrames = pages[p];
    const host = document.createElement("div");
    host.style.position = "fixed";
    host.style.left = "-99999px";
    host.style.top = "0";
    host.style.zIndex = "-1";
    host.style.background = "#FFFFFF";
    host.innerHTML = buildAppendixPageHtml({
      projectName,
      version,
      frames: pageFrames,
      startIndex,
      totalFrames: ordered.length,
      isFirstPage: p === 0,
      pageNumber: p + 1,
      totalPages: pages.length,
      singleColumn,
      updatedAt,
    });
    document.body.appendChild(host);

    try {
      const target = host.firstElementChild as HTMLElement;
      await waitForImagesLoaded(target);
      const dataUrl = await domToPng(target, {
        scale: 2,
        backgroundColor: "#FFFFFF",
      });
      const dims = await readImageDimensions(dataUrl);

      let drawW = usableW;
      let drawH = (dims.height * drawW) / dims.width;
      if (drawH > usableH) {
        drawH = usableH;
        drawW = (dims.width * drawH) / dims.height;
      }
      const offsetX = margin + (usableW - drawW) / 2;

      if (p > 0) pdf.addPage();
      pdf.addImage(dataUrl, "PNG", offsetX, margin, drawW, drawH);
      pdf.setFontSize(8);
      pdf.setTextColor(148, 163, 184);
      pdf.text(
        `${dateText}   |   Appendix Page ${p + 1} / ${pages.length}`,
        pageW - margin,
        pageH - 3.2,
        { align: "right" }
      );
    } finally {
      host.remove();
    }

    startIndex += pageFrames.length;
  }

  const { defaultBaseName } = buildSafeExportFileName(
    projectName,
    version,
    updatedAt
  );
  const finalFileName = `${defaultBaseName}_影像关键帧附录.pdf`;
  pdf.save(finalFileName);
  return finalFileName;
}

/**
 * 导出内嵌真实 JPG 关键帧截图的 Word (.docx) 附录文档。
 */
export async function exportVideoAppendixToDocx(
  projectName: string,
  version: ProjectVersion,
  frames: VideoAppendixFrame[],
  updatedAt?: string
): Promise<string> {
  if (frames.length === 0) {
    throw new Error("请先至少截取一张打点画面再下载附录");
  }

  const ordered = [...frames].sort((a, b) => a.seconds - b.seconds);
  const headerMeta = formatEngineeringHeaderMeta(version, updatedAt);
  const children: Paragraph[] = [];

  children.push(
    new Paragraph({
      spacing: { after: 120 },
      border: {
        bottom: { style: BorderStyle.SINGLE, size: 4, color: "E2E8F0" },
      },
      children: [
        new TextRun({
          text: version.docHeaderBrand || projectName,
          font: FONT_ZH,
          bold: true,
          size: 18,
          color: "334155",
        }),
        new TextRun({
          text: `    |    ${headerMeta.docStatusLabel} · ${headerMeta.dateText}`,
          font: FONT_ZH,
          size: 17,
          color: "64748B",
        }),
      ],
    })
  );

  children.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 80 },
      children: [
        new TextRun({
          text: "影像关键帧附录",
          font: FONT_ZH,
          bold: true,
          size: 34,
          color: "0F172A",
        }),
      ],
    })
  );

  children.push(
    new Paragraph({
      spacing: { after: 220 },
      children: [
        new TextRun({
          text: `${version.docTitle || projectName} · 共收录 ${ordered.length} 张关键打点截图（按时间码升序排列）`,
          font: FONT_ZH,
          size: 20,
          color: "64748B",
        }),
      ],
    })
  );

  for (let i = 0; i < ordered.length; i++) {
    const frame = ordered[i];
    const seq = String(i + 1).padStart(2, "0");
    const dims = await readImageDimensions(frame.imageDataUrl);
    const maxW = 480;
    const width = maxW;
    const height = Math.max(
      120,
      Math.round((dims.height * maxW) / Math.max(1, dims.width))
    );
    const { bytes, imageType } = dataUrlToUint8Array(frame.imageDataUrl);
    const metaLabel = [frame.bridgeName, frame.pierCode, frame.orientation]
      .filter((s) => Boolean(s && s.trim()))
      .join(" · ");

    children.push(
      new Paragraph({
        spacing: { before: i === 0 ? 60 : 220, after: 80 },
        keepNext: true,
        children: [
          new TextRun({
            text: `附图 ${seq} · ${metaLabel || frame.pierCode}`,
            font: FONT_ZH,
            bold: true,
            size: 22,
            color: "0F172A",
          }),
          new TextRun({
            text: `（时间码 ${frame.timecode}）`,
            font: FONT_ZH,
            size: 19,
            color: "0369A1",
          }),
        ],
      })
    );

    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 80 },
        keepNext: true,
        children: [
          new ImageRun({
            type: imageType,
            data: bytes,
            transformation: { width, height },
          }),
        ],
      })
    );

    children.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({
            text: frame.caption || "（无图注说明）",
            font: FONT_ZH,
            size: 19,
            color: "334155",
          }),
        ],
      })
    );

    children.push(
      new Paragraph({
        spacing: { after: 120 },
        border: {
          bottom: { style: BorderStyle.SINGLE, size: 2, color: "F1F5F9" },
        },
        children: [
          new TextRun({
            text: `来源：${frame.sourceType === "video_frame" ? "原片实截帧" : "演示仿真帧"} · 截取于 ${frame.capturedAt}`,
            font: FONT_ZH,
            size: 16,
            color: "94A3B8",
          }),
        ],
      })
    );
  }

  if (version.footerNote) {
    children.push(
      new Paragraph({
        spacing: { before: 240 },
        children: [
          new TextRun({
            text: version.footerNote,
            font: FONT_ZH,
            size: 17,
            color: "64748B",
          }),
        ],
      })
    );
  }

  const doc = new Document({
    sections: [
      {
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: `${headerMeta.dateText}   |   Appendix Page `,
                    font: FONT_ZH,
                    size: 16,
                    color: "94A3B8",
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    font: FONT_ZH,
                    size: 16,
                    color: "94A3B8",
                  }),
                  new TextRun({
                    text: " / ",
                    font: FONT_ZH,
                    size: 16,
                    color: "94A3B8",
                  }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    font: FONT_ZH,
                    size: 16,
                    color: "94A3B8",
                  }),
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
    updatedAt
  );
  const finalFileName = `${defaultBaseName}_影像关键帧附录.docx`;
  saveAs(blob, finalFileName);
  return finalFileName;
}

/**
 * 直接下载单张关键帧截图（.jpg）。
 */
export function downloadSingleAppendixFrame(
  frame: VideoAppendixFrame,
  index: number
): string {
  const seq = String(index + 1).padStart(2, "0");
  const safeCode = sanitizePart(frame.pierCode || `point_${seq}`);
  const safeTc = sanitizePart(frame.timecode.replace(/:/g, "-"));
  const fileName = `附图${seq}_${safeCode}_${safeTc}.jpg`;

  const link = document.createElement("a");
  link.href = frame.imageDataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  return fileName;
}
