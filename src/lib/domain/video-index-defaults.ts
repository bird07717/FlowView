import type { InspectionRow, ProjectVersion } from "@/types/flowview";

export type VideoIndexColumns = [
  string,
  string,
  string,
  string,
  string,
  string,
  string,
];

export const DEFAULT_VIDEO_INDEX_TITLE = "关键画面与视频时间轴联动";

export const DEFAULT_VIDEO_INDEX_COLUMNS: VideoIndexColumns = [
  "模块/对象",
  "点位/编号",
  "场景/阶段",
  "记录时间",
  "媒体文件名",
  "视频时间码",
  "关键记录摘要",
];

/**
 * 仅当挂载了视频索引行且处于完整 7 列模式（非极简 2 列打点）时，才属于 A4 竖版易截断宽表。
 */
export function hasWideVideoIndex(
  version: Pick<ProjectVersion, "inspectionRows" | "videoIndexMode">
): boolean {
  return Boolean(
    version.inspectionRows &&
      version.inspectionRows.length > 0 &&
      version.videoIndexMode !== "compact"
  );
}

/**
 * 将 "HH:MM:SS" / "MM:SS" / "SS" 时间码安全解析为秒数。
 */
export function parseTimecodeToSeconds(tc: string): number {
  const cleaned = tc.trim();
  if (!cleaned) return 0;
  const parts = cleaned
    .split(":")
    .map((p) => Number(p.replace(/[^\d.]/g, "")))
    .filter((n) => Number.isFinite(n));
  if (parts.length === 3) {
    return Math.max(0, Math.floor(parts[0] * 3600 + parts[1] * 60 + parts[2]));
  }
  if (parts.length === 2) {
    return Math.max(0, Math.floor(parts[0] * 60 + parts[1]));
  }
  if (parts.length === 1) {
    return Math.max(0, Math.floor(parts[0]));
  }
  return 0;
}

/**
 * 将秒数格式化为 "HH:MM:SS"。
 */
export function formatSecondsToTimecode(sec: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(sec) ? sec : 0));
  const hh = String(Math.floor(safe / 3600)).padStart(2, "0");
  const mm = String(Math.floor((safe % 3600) / 60)).padStart(2, "0");
  const ss = String(safe % 60).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

export function createCompactVideoStarterRows(): InspectionRow[] {
  const d = new Date();
  const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

  return [
    {
      id: `vid-row-${Date.now().toString(36)}-c1`,
      bridgeName: "关键画面",
      pierCode: "M01",
      orientation: "片段 1",
      capturedAt: stamp,
      rawFileName: "demo_clip.mp4",
      videoTimecode: "00:00:05",
      videoSeconds: 5,
      summary: "上传本地 .mp4 原片后，可边播边点上方「捕获当前画面」一键记笔记",
      defectTag: "正常",
      waterDepth: "-",
    },
  ];
}

export function createStarterVideoIndexRows(): InspectionRow[] {
  const d = new Date();
  const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

  return [
    {
      id: `vid-row-${Date.now().toString(36)}-1`,
      bridgeName: "核心模块",
      pierCode: "A01",
      orientation: "演示片段 1",
      capturedAt: stamp,
      rawFileName: "demo_clip.mp4",
      videoTimecode: "00:00:05",
      videoSeconds: 5,
      summary: "点击本行时间码或导入本地 .mp4 原片后精准跳转至此画面",
      defectTag: "正常",
      waterDepth: "-",
    },
    {
      id: `vid-row-${Date.now().toString(36)}-2`,
      bridgeName: "重点核查",
      pierCode: "A02",
      orientation: "演示片段 2",
      capturedAt: stamp,
      rawFileName: "demo_clip.mp4",
      videoTimecode: "00:00:18",
      videoSeconds: 18,
      summary: "支持行内修改时间码、捕获当前画面打点及自定义列头名称",
      defectTag: "剥落",
      waterDepth: "-",
    },
  ];
}
