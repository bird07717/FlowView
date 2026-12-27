import { DEFAULT_VIDEO_INDEX_TITLE } from "@/lib/domain/video-index-defaults";
import type { ProjectVersion } from "@/types/flowview";

export function buildWechatText(
  projectName: string,
  version: ProjectVersion
): string {
  const lines: string[] = [];
  if (version.docHeaderBrand) {
    lines.push(`【${version.docHeaderBrand}】`);
  }
  lines.push(version.docTitle || projectName);
  if (version.docSubtitle) {
    lines.push(version.docSubtitle);
  }
  lines.push("————————————");
  if (version.introText) {
    lines.push(version.introText.trim());
    lines.push("");
  }

  if (version.quoteHeader) {
    lines.push(`客户抬头：${version.quoteHeader}`);
  }

  if (version.inspectionRows && version.inspectionRows.length > 0) {
    lines.push(`▶ ${version.videoIndexTitle || DEFAULT_VIDEO_INDEX_TITLE}：`);
    if (version.videoIndexMode === "compact") {
      version.inspectionRows.forEach((row, idx) => {
        lines.push(`${idx + 1}. [${row.videoTimecode}] ${row.summary}`);
      });
    } else {
      version.inspectionRows.forEach((row, idx) => {
        const displayTc =
          row.videoTimecode.length >= 8 && row.videoTimecode.startsWith("00:")
            ? row.videoTimecode.slice(3)
            : row.videoTimecode;
        lines.push(
          `${idx + 1}. ${row.bridgeName} ${row.pierCode} ${row.orientation}｜${displayTc}｜${row.summary}`
        );
      });
    }
    lines.push("");
  }

  if (version.genericTable) {
    lines.push(`▶ ${version.genericTable.title}：`);
    version.genericTable.rows.forEach((row, idx) => {
      lines.push(`${idx + 1}. ${row.filter(Boolean).join(" ｜ ")}`);
    });
    lines.push("");
  }

  if (version.quoteItems && version.quoteItems.length > 0) {
    let total = 0;
    lines.push("▶ 分项报价明细（示例参考价）：");
    version.quoteItems.forEach((item, idx) => {
      if (item.unitPrice === null) {
        lines.push(`${idx + 1}. ${item.name}：待确认挂起`);
      } else {
        const sub = item.unitPrice * item.qty;
        total += sub;
        lines.push(
          `${idx + 1}. ${item.name} × ${item.qty}：¥${sub.toLocaleString("zh-CN")}`
        );
      }
    });
    lines.push(`合计（已确认项）：¥${total.toLocaleString("zh-CN")}`);
    lines.push("");
  }

  for (const sec of version.sections) {
    lines.push(`■ ${sec.heading}`);
    lines.push(sec.body.trim());
    lines.push("");
  }

  if (version.footerNote) {
    lines.push("————————————");
    lines.push(version.footerNote.trim());
  }

  return lines.join("\n").trim();
}

export async function copyVersionToWechat(
  projectName: string,
  version: ProjectVersion
): Promise<string> {
  const text = buildWechatText(projectName, version);
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
  }
  return text;
}
