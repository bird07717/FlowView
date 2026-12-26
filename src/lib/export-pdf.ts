import { domToPng } from "modern-screenshot";
import { jsPDF } from "jspdf";
import {
  buildSafeExportFileName,
  estimateA4PageCount,
  formatEngineeringHeaderMeta,
  sanitizeFileBaseName,
} from "@/lib/export-naming";
import {
  DEFAULT_VIDEO_INDEX_COLUMNS,
  DEFAULT_VIDEO_INDEX_TITLE,
} from "@/lib/video-index-defaults";
import type { ProjectVersion } from "@/types/flowview";

export interface ExportDocumentOptions {
  customFileName?: string;
  updatedAt?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildPrintableHtml(
  projectName: string,
  version: ProjectVersion,
  isLandscape: boolean,
  updatedAt?: string
): string {
  const widthPx = isLandscape ? 1100 : 740;
  const parts: string[] = [];
  const headerMeta = formatEngineeringHeaderMeta(version, updatedAt);
  const estPages = estimateA4PageCount(version);

  if (headerMeta.sampleEnabled) {
    parts.push(
      `<div style="position:absolute;top:52px;right:48px;transform:rotate(-7deg);border:2px solid #DC2626;background:#FEF2F2;border-radius:6px;padding:4px 10px;text-align:center;">
        <div style="border:1px dashed #EF4444;border-radius:3px;padding:3px 9px;">
          <div style="font-size:12px;font-weight:700;letter-spacing:3px;color:#B91C1C;line-height:1.2;">样 例 · SAMPLE</div>
          <div style="font-size:9px;font-weight:600;letter-spacing:1.5px;color:#DC2626;margin-top:2px;">仅供版式确认</div>
        </div>
      </div>`
    );
  }

  parts.push(
    `<div style="font-size:12px;color:#64748B;border-bottom:1px solid #E2E8F0;padding-bottom:10px;margin-bottom:18px;display:flex;justify-content:space-between;align-items:center;">
      <span style="font-weight:600;color:#334155;">${escapeHtml(version.docHeaderBrand || "")}</span>
      <span>${escapeHtml(headerMeta.docStatusLabel)} · ${escapeHtml(headerMeta.dateText)} · 第 1 页 / 共 ${estPages} 页</span>
    </div>`
  );

  parts.push(
    `<h1 style="font-size:24px;font-weight:700;color:#0F172A;margin:0 0 6px 0;line-height:1.3;${headerMeta.sampleEnabled ? "padding-right:150px;" : ""}">${escapeHtml(
      version.docTitle || projectName
    )}</h1>`
  );
  if (version.docSubtitle) {
    parts.push(
      `<p style="font-size:13px;color:#64748B;margin:0 0 18px 0;">${escapeHtml(
        version.docSubtitle
      )}</p>`
    );
  }
  if (version.introText) {
    parts.push(
      `<div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:14px 16px;font-size:13px;line-height:1.7;color:#334155;margin-bottom:18px;">${escapeHtml(
        version.introText
      )}</div>`
    );
  }

  if (version.quoteHeader) {
    parts.push(
      `<div style="background:#FFFBEB;border:1px solid #FDE68A;border-radius:8px;padding:10px 14px;font-size:13px;color:#92400E;font-weight:600;margin-bottom:16px;">客户抬头（已锁定）：${escapeHtml(
        version.quoteHeader
      )}</div>`
    );
  }

  if (version.inspectionRows && version.inspectionRows.length > 0) {
    const sectionTitle = version.videoIndexTitle ?? DEFAULT_VIDEO_INDEX_TITLE;
    if (version.videoIndexMode === "compact") {
      const compactRowsHtml = version.inspectionRows
        .map(
          (r) => `<tr>
            <td style="padding:8px 10px;border:1px solid #E2E8F0;color:#0284C7;font-weight:600;width:120px;white-space:nowrap;">${escapeHtml(r.videoTimecode)}</td>
            <td style="padding:8px 10px;border:1px solid #E2E8F0;color:#334155;">${escapeHtml(r.summary)}</td>
          </tr>`
        )
        .join("");
      parts.push(
        `<h2 style="font-size:14px;font-weight:600;color:#0F172A;margin:18px 0 8px 0;">${escapeHtml(
          sectionTitle
        )}</h2>
        <table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:18px;">
          <thead><tr>
            <th style="background:#F1F5F9;padding:9px 10px;border:1px solid #CBD5E1;text-align:left;color:#0F172A;font-weight:600;width:120px;">视频时间码</th>
            <th style="background:#F1F5F9;padding:9px 10px;border:1px solid #CBD5E1;text-align:left;color:#0F172A;font-weight:600;">关键画面说明</th>
          </tr></thead>
          <tbody>${compactRowsHtml}</tbody>
        </table>`
      );
    } else {
      const header = version.videoIndexColumns ?? DEFAULT_VIDEO_INDEX_COLUMNS;
      const rowsHtml = version.inspectionRows
        .map(
          (r) => `<tr>
            <td style="padding:8px 10px;border:1px solid #E2E8F0;">${escapeHtml(r.bridgeName)}</td>
            <td style="padding:8px 10px;border:1px solid #E2E8F0;font-weight:700;color:#0369A1;">${escapeHtml(r.pierCode)}</td>
            <td style="padding:8px 10px;border:1px solid #E2E8F0;">${escapeHtml(r.orientation)}</td>
            <td style="padding:8px 10px;border:1px solid #E2E8F0;color:#475569;font-size:11px;">${escapeHtml(r.capturedAt)}</td>
            <td style="padding:8px 10px;border:1px solid #E2E8F0;color:#475569;font-size:11px;">${escapeHtml(r.rawFileName)}</td>
            <td style="padding:8px 10px;border:1px solid #E2E8F0;color:#0284C7;font-weight:600;">${escapeHtml(r.videoTimecode)}</td>
            <td style="padding:8px 10px;border:1px solid #E2E8F0;color:#334155;">${escapeHtml(r.summary)}</td>
          </tr>`
        )
        .join("");
      parts.push(
        `<h2 style="font-size:14px;font-weight:600;color:#0F172A;margin:18px 0 8px 0;">${escapeHtml(
          sectionTitle
        )}</h2>
        <table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:18px;table-layout:auto;">
          <thead><tr>${header
            .map(
              (h) =>
                `<th style="background:#F1F5F9;padding:9px 10px;border:1px solid #CBD5E1;text-align:left;color:#0F172A;font-weight:600;white-space:nowrap;">${escapeHtml(
                  h
                )}</th>`
            )
            .join("")}</tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>`
      );
    }
  }

  if (version.genericTable) {
    parts.push(
      `<h2 style="font-size:14px;font-weight:600;color:#0F172A;margin:18px 0 8px 0;">${escapeHtml(
        version.genericTable.title
      )}</h2>
      <table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:18px;">
        <thead><tr>${version.genericTable.columns
          .map(
            (c) =>
              `<th style="background:#F1F5F9;padding:8px 10px;border:1px solid #CBD5E1;text-align:left;color:#0F172A;font-weight:600;">${escapeHtml(
                c
              )}</th>`
          )
          .join("")}</tr></thead>
        <tbody>${version.genericTable.rows
          .map(
            (r) =>
              `<tr>${version.genericTable!.columns
                .map(
                  (_, idx) =>
                    `<td style="padding:8px 10px;border:1px solid #E2E8F0;color:#334155;">${escapeHtml(
                      r[idx] ?? ""
                    )}</td>`
                )
                .join("")}</tr>`
          )
          .join("")}</tbody>
      </table>`
    );
  }

  if (version.quoteItems && version.quoteItems.length > 0) {
    let total = 0;
    const rowsHtml = version.quoteItems
      .map((item) => {
        if (item.unitPrice !== null) total += item.unitPrice * item.qty;
        return `<tr>
          <td style="padding:8px 10px;border:1px solid #E2E8F0;font-weight:600;">${escapeHtml(item.name)}</td>
          <td style="padding:8px 10px;border:1px solid #E2E8F0;color:#475569;">${escapeHtml(item.spec)}</td>
          <td style="padding:8px 10px;border:1px solid #E2E8F0;text-align:center;">${item.qty}</td>
          <td style="padding:8px 10px;border:1px solid #E2E8F0;text-align:right;font-weight:600;">${
            item.unitPrice === null
              ? "待确认挂起"
              : `¥${(item.unitPrice * item.qty).toLocaleString("zh-CN")}`
          }</td>
        </tr>`;
      })
      .join("");
    parts.push(
      `<h2 style="font-size:14px;font-weight:600;color:#0F172A;margin:18px 0 8px 0;">分项报价明细（示例参考价）</h2>
      <table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:18px;">
        <thead><tr>
          <th style="background:#F1F5F9;padding:8px 10px;border:1px solid #CBD5E1;text-align:left;">项目</th>
          <th style="background:#F1F5F9;padding:8px 10px;border:1px solid #CBD5E1;text-align:left;">规格说明</th>
          <th style="background:#F1F5F9;padding:8px 10px;border:1px solid #CBD5E1;text-align:center;">数量</th>
          <th style="background:#F1F5F9;padding:8px 10px;border:1px solid #CBD5E1;text-align:right;">金额</th>
        </tr></thead>
        <tbody>${rowsHtml}
          <tr>
            <td colspan="3" style="padding:9px 10px;border:1px solid #E2E8F0;background:#F8FAFC;font-weight:600;">已确认项合计</td>
            <td style="padding:9px 10px;border:1px solid #E2E8F0;background:#F8FAFC;text-align:right;font-weight:700;">¥${total.toLocaleString("zh-CN")}</td>
          </tr>
        </tbody>
      </table>`
    );
  }

  for (const sec of version.sections) {
    parts.push(
      `<h2 style="font-size:14px;font-weight:600;color:#0F172A;margin:18px 0 6px 0;">${escapeHtml(
        sec.heading
      )}</h2>
      <div style="font-size:13px;line-height:1.75;color:#475569;white-space:pre-wrap;margin-bottom:12px;">${escapeHtml(
        sec.body
      )}</div>`
    );
  }

  if (version.footerNote) {
    parts.push(
      `<div style="margin-top:24px;padding-top:12px;border-top:1px solid #E2E8F0;font-size:11px;color:#64748B;">${escapeHtml(
        version.footerNote
      )}</div>`
    );
  }

  return `<div style="position:relative;width:${widthPx}px;background:#FFFFFF;color:#0F172A;padding:44px 48px;font-family:'PingFang SC','Microsoft YaHei',Inter,sans-serif;box-sizing:border-box;">${parts.join(
    ""
  )}</div>`;
}

/**
 * 使用 modern-screenshot + jsPDF 导出高清中文防截断 A4 PDF：
 * 独立离屏纯 HEX 容器确保 100% 规避 Tailwind v4 oklch() 解析崩溃问题。
 * 返回最终保存的文件名（含 .pdf）。
 */
export async function exportVersionToPdf(
  projectName: string,
  version: ProjectVersion,
  options?: ExportDocumentOptions
): Promise<string> {
  const isLandscape = version.printOrientation === "landscape";
  const host = document.createElement("div");
  host.style.position = "fixed";
  host.style.left = "-99999px";
  host.style.top = "0";
  host.style.zIndex = "-1";
  host.style.background = "#FFFFFF";
  host.innerHTML = buildPrintableHtml(
    projectName,
    version,
    isLandscape,
    options?.updatedAt
  );
  document.body.appendChild(host);

  try {
    const target = host.firstElementChild as HTMLElement;
    const dataUrl = await domToPng(target, {
      scale: 2,
      backgroundColor: "#FFFFFF",
    });

    const img = new Image();
    img.src = dataUrl;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("PDF 图像加载失败"));
    });

    const pdf = new jsPDF({
      orientation: isLandscape ? "landscape" : "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const margin = 8;
    const usableW = pageW - margin * 2;
    const usableH = pageH - margin * 2;
    const imgH = (img.height * usableW) / img.width;

    let heightLeft = imgH;
    let positionY = margin;

    pdf.addImage(dataUrl, "PNG", margin, positionY, usableW, imgH);
    heightLeft -= usableH;

    while (heightLeft > 0) {
      positionY = margin - (imgH - heightLeft);
      pdf.addPage();
      pdf.addImage(dataUrl, "PNG", margin, positionY, usableW, imgH);
      heightLeft -= usableH;
    }

    const totalPages = pdf.getNumberOfPages();
    const { dateText } = formatEngineeringHeaderMeta(
      version,
      options?.updatedAt
    );
    for (let p = 1; p <= totalPages; p++) {
      pdf.setPage(p);
      pdf.setFontSize(8);
      pdf.setTextColor(148, 163, 184);
      pdf.text(
        `${dateText}   |   Page ${p} / ${totalPages}`,
        pageW - margin,
        pageH - 3.2,
        { align: "right" }
      );
    }

    const { defaultBaseName } = buildSafeExportFileName(
      projectName,
      version,
      options?.updatedAt
    );
    const baseName = options?.customFileName
      ? sanitizeFileBaseName(options.customFileName, defaultBaseName)
      : defaultBaseName;
    const finalFileName = `${baseName}.pdf`;
    pdf.save(finalFileName);
    return finalFileName;
  } finally {
    host.remove();
  }
}
