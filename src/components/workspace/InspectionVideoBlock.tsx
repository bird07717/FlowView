"use client";

import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  FileType2,
  Film,
  Images,
  Loader2,
  MapPin,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  Video,
  Waves,
} from "lucide-react";
import { toast } from "sonner";
import { AutoResizeTextarea } from "@/components/workspace/AutoResizeTextarea";
import {
  downloadSingleAppendixFrame,
  exportVideoAppendixToDocx,
  exportVideoAppendixToPdf,
} from "@/lib/export/export-video-appendix";
import {
  DEFAULT_VIDEO_INDEX_COLUMNS,
  formatSecondsToTimecode,
  parseTimecodeToSeconds,
  type VideoIndexColumns,
} from "@/lib/domain/video-index-defaults";
import { cn } from "@/lib/utils";
import type {
  InspectionRow,
  ProjectVersion,
  VideoAppendixFrame,
} from "@/types/flowview";

export interface SharedLocalVideo {
  url: string;
  name: string;
}

interface InspectionVideoBlockProps {
  rows: InspectionRow[];
  columns?: VideoIndexColumns;
  mode?: "compact" | "full";
  enableUnderwaterSim?: boolean;
  readOnly?: boolean;
  projectName?: string;
  version?: ProjectVersion;
  updatedAt?: string;
  localVideo?: SharedLocalVideo | null;
  onMountLocalVideo?: (file: File) => void;
  onClearLocalVideo?: () => void;
  appendixFrames?: VideoAppendixFrame[];
  onChangeAppendixFrames?: (frames: VideoAppendixFrame[]) => void;
  onChangeRows?: (rows: InspectionRow[]) => void;
  onChangeColumns?: (columns: VideoIndexColumns) => void;
}

const DEFECT_COLORS: Record<
  InspectionRow["defectTag"],
  { stroke: string; badgeBg: string; badgeText: string; label: string }
> = {
  冲刷: {
    stroke: "#EF4444",
    badgeBg: "bg-[#FEF2F2]",
    badgeText: "text-[#DC2626]",
    label: "高优/异常",
  },
  微裂缝: {
    stroke: "#EF4444",
    badgeBg: "bg-[#FEF2F2]",
    badgeText: "text-[#DC2626]",
    label: "重点核查",
  },
  剥落: {
    stroke: "#F59E0B",
    badgeBg: "bg-[#FFFBEB]",
    badgeText: "text-[#B45309]",
    label: "待跟进",
  },
  正常: {
    stroke: "#10B981",
    badgeBg: "bg-[#ECFDF5]",
    badgeText: "text-[#059669]",
    label: "正常",
  },
};

const SIM_TOTAL_VIDEO_SECONDS = 780; // 13:00 fallback timeline
const EMPTY_APPENDIX_FRAMES: VideoAppendixFrame[] = [];

function formatCaptureClock(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes()
  ).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`;
}

function waitAnimationFrames(count = 2): Promise<void> {
  return new Promise((resolve) => {
    let remaining = count;
    const step = () => {
      remaining -= 1;
      if (remaining <= 0) {
        resolve();
      } else {
        window.requestAnimationFrame(step);
      }
    };
    window.requestAnimationFrame(step);
  });
}

async function captureRealVideoFrameAt(
  videoEl: HTMLVideoElement,
  targetSec: number
): Promise<string> {
  if (!videoEl.paused) {
    videoEl.pause();
  }
  if (videoEl.readyState < 2) {
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => {
        reject(new Error("视频画面尚未就绪，请稍候播放一帧后再截帧"));
      }, 2500);
      const onReady = () => {
        window.clearTimeout(timer);
        resolve();
      };
      videoEl.addEventListener("loadeddata", onReady, { once: true });
    });
  }

  const maxDur =
    Number.isFinite(videoEl.duration) && videoEl.duration > 0
      ? Math.max(0, videoEl.duration - 0.05)
      : targetSec;
  const clampedSec = Math.max(0, Math.min(targetSec, maxDur));

  if (Math.abs(videoEl.currentTime - clampedSec) > 0.08) {
    await new Promise<void>((resolve) => {
      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        window.clearTimeout(timer);
        resolve();
      };
      const timer = window.setTimeout(done, 2500);
      videoEl.addEventListener("seeked", done, { once: true });
      videoEl.currentTime = clampedSec;
    });
  }

  await waitAnimationFrames(2);

  const srcW = videoEl.videoWidth || 720;
  const srcH = videoEl.videoHeight || 405;
  const maxW = 720;
  const outW = srcW > maxW ? maxW : srcW;
  const outH = Math.max(1, Math.round((srcH * outW) / srcW));

  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("无法初始化画布上下文");
  }
  ctx.drawImage(videoEl, 0, 0, outW, outH);
  return canvas.toDataURL("image/jpeg", 0.84);
}

function drawFallbackFrameCanvas(
  row: InspectionRow,
  effectiveSec: number
): string {
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 405;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return "";
  }

  const grad = ctx.createLinearGradient(0, 0, 0, 405);
  grad.addColorStop(0, "#1E293B");
  grad.addColorStop(1, "#0F172A");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 720, 405);

  ctx.strokeStyle = "rgba(56, 189, 248, 0.12)";
  ctx.lineWidth = 1;
  for (let x = 0; x < 720; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 405);
    ctx.stroke();
  }
  for (let y = 0; y < 405; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(720, y);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(14, 165, 233, 0.2)";
  ctx.fillRect(36, 36, 180, 32);
  ctx.strokeStyle = "#38BDF8";
  ctx.strokeRect(36, 36, 180, 32);
  ctx.fillStyle = "#BAE6FD";
  ctx.font = "bold 14px ui-monospace, monospace";
  ctx.fillText(
    `${row.pierCode}  ·  ${formatSecondsToTimecode(effectiveSec)}`,
    50,
    57
  );

  ctx.fillStyle = "#F8FAFC";
  ctx.font = "bold 24px 'Microsoft YaHei', 'PingFang SC', sans-serif";
  ctx.fillText(
    [row.bridgeName, row.orientation].filter(Boolean).join(" · ") || "打点画面记录",
    36,
    120
  );

  ctx.fillStyle = "#CBD5E1";
  ctx.font = "16px 'Microsoft YaHei', 'PingFang SC', sans-serif";
  const text = row.summary || "该时间点关键画面说明";
  let line = "";
  let y = 168;
  for (const ch of text) {
    const test = line + ch;
    if (ctx.measureText(test).width > 648) {
      ctx.fillText(line, 36, y);
      line = ch;
      y += 28;
      if (y > 315) break;
    } else {
      line = test;
    }
  }
  if (line && y <= 315) ctx.fillText(line, 36, y);

  ctx.fillStyle = "rgba(2, 6, 23, 0.65)";
  ctx.fillRect(0, 355, 720, 50);
  ctx.fillStyle = "#94A3B8";
  ctx.font = "12px ui-monospace, monospace";
  ctx.fillText(
    `SOURCE: ${row.rawFileName || "video_clip.mp4"}   |   CAPTURED: ${formatCaptureClock()}`,
    36,
    385
  );
  ctx.fillStyle = "#38BDF8";
  ctx.textAlign = "right";
  ctx.fillText("TIMECODE SNAPSHOT", 684, 385);

  return canvas.toDataURL("image/jpeg", 0.85);
}

async function captureSvgElementToJpeg(svgEl: SVGSVGElement): Promise<string> {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", "800");
  clone.setAttribute("height", "350");
  const serialized = new XMLSerializer().serializeToString(clone);
  const blob = new Blob([serialized], {
    type: "image/svg+xml;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("SVG 渲染失败"));
    });
    const canvas = document.createElement("canvas");
    canvas.width = 800;
    canvas.height = 350;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("画布上下文不可用");
    ctx.fillStyle = "#082F49";
    ctx.fillRect(0, 0, 800, 350);
    ctx.drawImage(img, 0, 0, 800, 350);
    return canvas.toDataURL("image/jpeg", 0.86);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function InspectionVideoBlock({
  rows,
  columns = DEFAULT_VIDEO_INDEX_COLUMNS,
  mode = "full",
  enableUnderwaterSim = false,
  readOnly = false,
  projectName = "FlowView项目",
  version,
  updatedAt,
  localVideo: externalLocalVideo,
  onMountLocalVideo,
  onClearLocalVideo,
  appendixFrames: externalAppendixFrames,
  onChangeAppendixFrames,
  onChangeRows,
  onChangeColumns,
}: InspectionVideoBlockProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const ownObjectUrlRef = useRef<string | null>(null);

  const isControlledVideo = typeof onMountLocalVideo === "function" || externalLocalVideo !== undefined;
  const [internalVideoUrl, setInternalVideoUrl] = useState<string | null>(null);
  const [internalVideoName, setInternalVideoName] = useState<string | null>(null);
  const [realDuration, setRealDuration] = useState<number>(0);

  const isControlledAppendix =
    typeof onChangeAppendixFrames === "function" ||
    externalAppendixFrames !== undefined;
  const [internalAppendixFrames, setInternalAppendixFrames] = useState<
    VideoAppendixFrame[]
  >([]);
  const appendixFrames = isControlledAppendix
    ? (externalAppendixFrames ?? EMPTY_APPENDIX_FRAMES)
    : internalAppendixFrames;
  const appendixFramesRef = useRef<VideoAppendixFrame[]>(appendixFrames);
  useEffect(() => {
    appendixFramesRef.current = appendixFrames;
  }, [appendixFrames]);

  const commitAppendixFrames = (next: VideoAppendixFrame[]) => {
    appendixFramesRef.current = next;
    if (onChangeAppendixFrames) {
      onChangeAppendixFrames(next);
    } else {
      setInternalAppendixFrames(next);
    }
  };

  const [capturingRowId, setCapturingRowId] = useState<string | null>(null);
  const [isBatchCapturing, setIsBatchCapturing] = useState(false);
  const [exportingAppendix, setExportingAppendix] = useState<
    "pdf" | "docx" | null
  >(null);

  const localVideoUrl = isControlledVideo
    ? (externalLocalVideo?.url ?? null)
    : internalVideoUrl;
  const localVideoName = isControlledVideo
    ? (externalLocalVideo?.name ?? null)
    : internalVideoName;

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showOsdOverlay, setShowOsdOverlay] = useState(true);
  const [isDraggingVideo, setIsDraggingVideo] = useState(false);
  const [currentSeconds, setCurrentSeconds] = useState(
    rows[0]?.videoSeconds ?? 0
  );

  // Only revoke object URLs created internally by this component; never revoke parent-owned URLs
  useEffect(() => {
    return () => {
      if (ownObjectUrlRef.current) {
        URL.revokeObjectURL(ownObjectUrlRef.current);
        ownObjectUrlRef.current = null;
      }
    };
  }, []);

  // Reset player metadata when mounted video URL changes
  useEffect(() => {
    setRealDuration(0);
    setIsPlaying(false);
    if (!localVideoUrl) {
      setCurrentSeconds(rows[0]?.videoSeconds ?? 0);
    } else {
      setCurrentSeconds(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localVideoUrl]);

  const safeIndex = Math.min(activeIndex, Math.max(0, rows.length - 1));
  const activeRow = rows[safeIndex];
  const hasRealVideo = Boolean(localVideoUrl);
  const maxAnchorSeconds = Math.max(0, ...rows.map((r) => r.videoSeconds));
  const hasOutOfRangeAnchors =
    hasRealVideo && realDuration > 0 && maxAnchorSeconds > realDuration;

  const totalTimelineSeconds =
    hasRealVideo && realDuration > 0
      ? realDuration
      : Math.max(SIM_TOTAL_VIDEO_SECONDS, maxAnchorSeconds + 30);

  // Simulation playback timer (only when no real .mp4 is loaded)
  useEffect(() => {
    if (hasRealVideo || !isPlaying) return;
    const timer = window.setInterval(() => {
      setCurrentSeconds((prev) =>
        prev >= totalTimelineSeconds ? 0 : prev + 1
      );
    }, 1000);
    return () => window.clearInterval(timer);
  }, [hasRealVideo, isPlaying, totalTimelineSeconds]);

  const handleSelectVideoFile = (file: File | null) => {
    if (!file) return;
    if (onMountLocalVideo) {
      onMountLocalVideo(file);
      toast.success(`已载入本地视频「${file.name}」（画布与预览分享页已同步共享）`);
      return;
    }
    if (ownObjectUrlRef.current) {
      URL.revokeObjectURL(ownObjectUrlRef.current);
    }
    const nextUrl = URL.createObjectURL(file);
    ownObjectUrlRef.current = nextUrl;
    setInternalVideoUrl(nextUrl);
    setInternalVideoName(file.name);
    setRealDuration(0);
    setIsPlaying(false);
    setCurrentSeconds(0);
    toast.success(`已载入本地视频「${file.name}」（仅在当前浏览器内存播放）`);
  };

  const handleClearLocalVideo = () => {
    if (onClearLocalVideo) {
      onClearLocalVideo();
      return;
    }
    if (ownObjectUrlRef.current) {
      URL.revokeObjectURL(ownObjectUrlRef.current);
      ownObjectUrlRef.current = null;
    }
    setInternalVideoUrl(null);
    setInternalVideoName(null);
    setRealDuration(0);
    setIsPlaying(false);
    setCurrentSeconds(activeRow?.videoSeconds ?? 0);
  };

  const getEffectiveRowSeconds = (index: number): number => {
    const row = rows[index];
    if (!row) return 0;
    if (hasRealVideo && realDuration > 0 && row.videoSeconds > realDuration) {
      return Math.max(
        0,
        Math.min(
          realDuration - 0.5,
          ((index + 0.5) / Math.max(1, rows.length)) * realDuration
        )
      );
    }
    return Math.max(0, row.videoSeconds);
  };

  const jumpToRow = (index: number, autoPlay = false) => {
    const row = rows[index];
    if (!row) return;
    setActiveIndex(index);

    if (hasRealVideo && videoRef.current) {
      const targetSec = getEffectiveRowSeconds(index);
      videoRef.current.currentTime = targetSec;
      setCurrentSeconds(targetSec);
      if (autoPlay) {
        void videoRef.current.play().catch(() => {});
      }
      return;
    }

    setCurrentSeconds(row.videoSeconds);
    if (autoPlay) setIsPlaying(true);
  };

  const handleRedistributeTimecodes = () => {
    if (!onChangeRows || !hasRealVideo || realDuration <= 0 || rows.length === 0)
      return;
    const updated = rows.map((row, idx) => {
      const ratio = (idx + 0.2) / (rows.length + 0.1);
      const nextSec = Math.max(0, Math.floor(realDuration * Math.min(0.95, ratio)));
      return {
        ...row,
        videoSeconds: nextSec,
        videoTimecode: formatSecondsToTimecode(nextSec),
        rawFileName: localVideoName || row.rawFileName,
      };
    });
    onChangeRows(updated);
    toast.success("已按当前视频实际时长重排全部时间码锚点");
  };

  const updateCell = (
    rowId: string,
    field: keyof InspectionRow,
    value: string
  ) => {
    if (!onChangeRows) return;
    onChangeRows(
      rows.map((r) => {
        if (r.id !== rowId) return r;
        if (field === "videoTimecode") {
          return {
            ...r,
            videoTimecode: value,
            videoSeconds: parseTimecodeToSeconds(value),
          };
        }
        return { ...r, [field]: value };
      })
    );
  };

  const handleAddRow = () => {
    if (!onChangeRows) return;
    const capturedSec =
      hasRealVideo && videoRef.current
        ? Math.floor(videoRef.current.currentTime)
        : Math.min(Math.floor(currentSeconds), Math.floor(totalTimelineSeconds));
    const tc = formatSecondsToTimecode(capturedSec);
    const d = new Date();
    const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

    const nextRow: InspectionRow = {
      id: `vid-row-${Date.now().toString(36)}`,
      bridgeName: mode === "compact" ? "关键画面" : (activeRow?.bridgeName || "新增对象"),
      pierCode: `${mode === "compact" ? "M" : "P"}${String(rows.length + 1).padStart(2, "0")}`,
      orientation: hasRealVideo ? "画面抓点" : `片段 ${rows.length + 1}`,
      capturedAt: stamp,
      rawFileName: localVideoName || activeRow?.rawFileName || "video_clip.mp4",
      videoTimecode: tc,
      videoSeconds: capturedSec,
      summary: hasRealVideo
        ? `捕获自本地视频 ${tc} 处的画面记录`
        : "在此补充该时间点的关键说明",
      defectTag: "正常",
      waterDepth: "-",
    };
    const nextRows = [...rows, nextRow];
    onChangeRows(nextRows);
    setActiveIndex(nextRows.length - 1);
    toast.success(
      hasRealVideo ? `已捕获当前画面时间码 ${tc}` : `已新增时间码锚点行 ${tc}`
    );
  };

  const handleRemoveRow = (rowId: string) => {
    if (!onChangeRows || rows.length <= 1) {
      toast.info("如需移除整个视频模块，请点击右上角「移除模块」");
      return;
    }
    const nextRows = rows.filter((r) => r.id !== rowId);
    onChangeRows(nextRows);
    setActiveIndex((prev) => Math.min(prev, nextRows.length - 1));
  };

  const handleHeaderChange = (colIndex: number, nextLabel: string) => {
    if (!onChangeColumns) return;
    const nextCols = [...columns] as VideoIndexColumns;
    nextCols[colIndex] = nextLabel;
    onChangeColumns(nextCols);
  };

  const appendixByRowId = new Map(appendixFrames.map((f) => [f.rowId, f]));

  const captureRowToAppendix = async (
    idx: number,
    silent = false
  ): Promise<boolean> => {
    const row = rows[idx];
    if (!row) return false;
    const effSec = getEffectiveRowSeconds(idx);
    const tcDisplay = formatSecondsToTimecode(effSec);

    setActiveIndex(idx);
    setCurrentSeconds(effSec);
    setCapturingRowId(row.id);

    try {
      let imageDataUrl = "";
      let sourceType: VideoAppendixFrame["sourceType"] = "simulated_frame";

      if (hasRealVideo && videoRef.current) {
        imageDataUrl = await captureRealVideoFrameAt(videoRef.current, effSec);
        sourceType = "video_frame";
      } else {
        await waitAnimationFrames(2);
        if (enableUnderwaterSim && svgRef.current) {
          try {
            imageDataUrl = await captureSvgElementToJpeg(svgRef.current);
          } catch {
            imageDataUrl = drawFallbackFrameCanvas(row, effSec);
          }
        } else {
          imageDataUrl = drawFallbackFrameCanvas(row, effSec);
        }
      }

      if (!imageDataUrl) {
        throw new Error("未能生成关键帧图片");
      }

      const prevFrames = appendixFramesRef.current;
      const existing = prevFrames.find((f) => f.rowId === row.id);
      const nextFrame: VideoAppendixFrame = {
        id: existing?.id ?? `frame-${row.id}-${Date.now().toString(36)}`,
        rowId: row.id,
        pierCode: row.pierCode,
        bridgeName: row.bridgeName,
        orientation: row.orientation,
        timecode: tcDisplay,
        seconds: effSec,
        caption: existing?.caption ?? row.summary,
        imageDataUrl,
        sourceType,
        capturedAt: formatCaptureClock(),
      };

      const nextList = [
        ...prevFrames.filter((f) => f.rowId !== row.id),
        nextFrame,
      ].sort((a, b) => a.seconds - b.seconds);
      commitAppendixFrames(nextList);

      if (!silent) {
        toast.success(
          existing
            ? `已更新「${row.pierCode}」(${tcDisplay}) 附录截图`
            : `已将「${row.pierCode}」(${tcDisplay}) 截取至影像附录`
        );
      }
      return true;
    } catch (err) {
      if (!silent) {
        toast.error(
          err instanceof Error ? err.message : "截帧失败，请稍后重试"
        );
      }
      return false;
    } finally {
      setCapturingRowId(null);
    }
  };

  const handleCaptureAllRows = async () => {
    if (rows.length === 0 || isBatchCapturing) return;
    setIsBatchCapturing(true);
    let okCount = 0;
    try {
      for (let i = 0; i < rows.length; i++) {
        const ok = await captureRowToAppendix(i, true);
        if (ok) okCount += 1;
      }
      if (okCount > 0) {
        toast.success(
          `已完成批量截帧：共收录 ${okCount} 张关键画面至影像附录`
        );
      } else {
        toast.error("未能截取到任何有效画面，请先确认视频已加载就绪");
      }
    } finally {
      setIsBatchCapturing(false);
    }
  };

  const handleUpdateAppendixCaption = (frameId: string, caption: string) => {
    commitAppendixFrames(
      appendixFramesRef.current.map((f) =>
        f.id === frameId ? { ...f, caption } : f
      )
    );
  };

  const handleRemoveAppendixFrame = (frameId: string) => {
    commitAppendixFrames(
      appendixFramesRef.current.filter((f) => f.id !== frameId)
    );
  };

  const handleDownloadAppendix = async (format: "pdf" | "docx") => {
    if (appendixFrames.length === 0 || exportingAppendix) return;
    const safeVersion: ProjectVersion = version ?? {
      id: "default",
      name: "默认版本",
      role: "client",
      tags: [],
      notes: "",
      rules: [],
      issues: [],
      docHeaderBrand: projectName,
      docTitle: projectName,
      docSubtitle: "",
      introText: "",
      sections: [],
      footerNote: "",
      printOrientation: "portrait",
    };

    setExportingAppendix(format);
    const toastId = `appendix-export-${format}`;
    toast.loading(
      format === "pdf"
        ? "正在生成高清影像关键帧附录 PDF..."
        : "正在生成内嵌图片的影像附录 Word...",
      { id: toastId }
    );
    try {
      const savedName =
        format === "pdf"
          ? await exportVideoAppendixToPdf(
              projectName,
              safeVersion,
              appendixFrames,
              updatedAt
            )
          : await exportVideoAppendixToDocx(
              projectName,
              safeVersion,
              appendixFrames,
              updatedAt
            );
      toast.success(`附录已下载：${savedName}`, { id: toastId });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "附录导出失败，请重试",
        { id: toastId }
      );
    } finally {
      setExportingAppendix(null);
    }
  };

  if (!activeRow) return null;
  const defectMeta = DEFECT_COLORS[activeRow.defectTag] ?? DEFECT_COLORS["正常"];
  const progressPct = Math.min(
    100,
    (currentSeconds / Math.max(1, totalTimelineSeconds)) * 100
  );

  const isCompact = mode === "compact";

  const tableElement = isCompact ? (
    <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
      <table className="w-full border-collapse text-left text-[12px]">
        <thead className="bg-[#F8FAFC] text-[#475569]">
          <tr className="border-b border-[#E2E8F0]">
            <th className="w-[126px] px-3 py-2 font-semibold whitespace-nowrap">
              时间码
            </th>
            <th className="px-3 py-2 font-semibold">关键画面说明</th>
            {!readOnly ? (
              <th className="w-[96px] px-2 py-2 text-right font-semibold whitespace-nowrap">
                附录截帧
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F1F5F9]">
          {rows.map((row, idx) => {
            const isSelected = idx === safeIndex;
            const displayTc =
              row.videoTimecode.length >= 8 && row.videoTimecode.startsWith("00:")
                ? row.videoTimecode.slice(3)
                : row.videoTimecode;
            return (
              <tr
                key={row.id}
                onClick={() => jumpToRow(idx, false)}
                className={cn(
                  "group cursor-pointer transition-colors",
                  isSelected ? "bg-[#EFF6FF]/80" : "bg-white hover:bg-[#F8FAFC]"
                )}
              >
                <td className="px-3 py-2 align-middle">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      title="点击跳转视频至该时间点播放"
                      onClick={(e) => {
                        e.stopPropagation();
                        jumpToRow(idx, true);
                      }}
                      className={cn(
                        "font-mono-tabular inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors",
                        isSelected
                          ? "bg-[#2563EB] text-white"
                          : "bg-[#E0F2FE] text-[#0284C7] hover:bg-[#BAE6FD]"
                      )}
                    >
                      <Play className="h-2.5 w-2.5 fill-current" />
                      {displayTc}
                    </button>
                    {!readOnly && onChangeRows ? (
                      <input
                        value={row.videoTimecode}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) =>
                          updateCell(row.id, "videoTimecode", e.target.value)
                        }
                        title="直接编辑时间码（如 00:15 或 00:01:20）"
                        className="font-mono-tabular hidden w-[58px] shrink-0 rounded border border-[#CBD5E1] bg-white px-1 py-0.5 text-[10px] text-[#334155] outline-none group-hover:block focus:block focus:border-[#2563EB]"
                      />
                    ) : null}
                  </div>
                </td>
                <td className="px-3 py-2 align-top">
                  {readOnly || !onChangeRows ? (
                    <span className="block leading-snug whitespace-pre-wrap text-[#334155]">
                      {row.summary}
                    </span>
                  ) : (
                    <div onClick={(e) => e.stopPropagation()}>
                      <AutoResizeTextarea
                        value={row.summary}
                        onChange={(val) => updateCell(row.id, "summary", val)}
                        minRows={1}
                        placeholder="一句话记下该时间点的关键画面或结论"
                        className="text-[12px] leading-snug text-[#334155] focus:rounded focus:bg-white focus:px-1 focus:ring-1 focus:ring-[#2563EB]/40"
                      />
                    </div>
                  )}
                </td>
                {!readOnly ? (
                  <td className="px-2 py-2 text-right align-middle whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        disabled={isBatchCapturing || capturingRowId !== null}
                        onClick={(e) => {
                          e.stopPropagation();
                          void captureRowToAppendix(idx);
                        }}
                        title={
                          appendixByRowId.has(row.id)
                            ? "重新截取此时间点画面更新附录"
                            : "截取此时间点画面收入影像附录"
                        }
                        className={cn(
                          "inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[10.5px] font-medium transition-colors disabled:opacity-50",
                          appendixByRowId.has(row.id)
                            ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857] hover:bg-[#D1FAE5]"
                            : "border-[#CBD5E1] bg-white text-[#334155] hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                        )}
                      >
                        {capturingRowId === row.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : appendixByRowId.has(row.id) ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <Camera className="h-3 w-3" />
                        )}
                        {appendixByRowId.has(row.id) ? "重截" : "截帧"}
                      </button>
                      {onChangeRows ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveRow(row.id);
                          }}
                          aria-label="删除打点"
                          className="rounded p-1 text-[#94A3B8] opacity-0 transition-opacity group-hover:opacity-100 hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>
                  </td>
                ) : null}
              </tr>
            );
          })}
        </tbody>
      </table>

      {!readOnly ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5">
            {onChangeRows ? (
              <button
                type="button"
                onClick={handleAddRow}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition-colors",
                  hasRealVideo
                    ? "bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
                    : "border border-[#CBD5E1] bg-white text-[#334155] hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                )}
              >
                {hasRealVideo ? (
                  <>
                    <Clock className="h-3 w-3" />
                    捕获当前画面 ({formatSecondsToTimecode(currentSeconds)})
                  </>
                ) : (
                  <>
                    <Plus className="h-3 w-3" />
                    新增时间点笔记
                  </>
                )}
              </button>
            ) : null}
            <button
              type="button"
              disabled={isBatchCapturing || capturingRowId !== null}
              onClick={() => void handleCaptureAllRows()}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#93C5FD] bg-white px-2.5 py-1 font-medium text-[#1D4ED8] transition-colors hover:bg-[#EFF6FF] disabled:opacity-50"
            >
              {isBatchCapturing ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Camera className="h-3 w-3" />
              )}
              一键截取全部打点 ({rows.length})
            </button>
          </div>
          <span className="text-[#64748B]">
            点击时间码跳转；点「截帧」生成可下载影像附录
          </span>
        </div>
      ) : null}
    </div>
  ) : (
    /* Editable 7-column Generic Video Timecode Index Table */
    <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
      {enableUnderwaterSim && !hasRealVideo ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-[11px] text-[#475569]">
          <span className="inline-flex items-center gap-1.5">
            <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-[#0284C7]" />
            <span>
              <strong>原表补全溯源</strong>：基于《望桐桥巡查影像索引.xlsx》（原表仅填{" "}
              <code className="rounded bg-[#E0F2FE] px-1 py-0.2 text-[10.5px] font-semibold text-[#0369A1]">
                望桐桥 | P07
              </code>
              ，空缺朝向、文件名与时间码已按现场记录补齐，并增补{" "}
              <code className="rounded bg-[#ECFDF5] px-1 py-0.2 text-[10.5px] font-semibold text-[#047857]">
                P08
              </code>{" "}
              邻墩对照行）
            </span>
          </span>
        </div>
      ) : null}
        <table className="w-full min-w-[580px] table-fixed border-collapse text-left text-[11.5px]">
          <thead className="bg-[#F8FAFC] text-[#475569]">
            <tr className="border-b border-[#E2E8F0]">
              {columns.map((colLabel, colIdx) => (
                <th
                  key={colIdx}
                  className={cn(
                    "px-1.5 py-2 font-semibold whitespace-nowrap",
                    colIdx === 0 && "w-[64px]",
                    colIdx === 1 && "w-[54px]",
                    colIdx === 2 && "w-[68px]",
                    colIdx === 3 && "w-[86px]",
                    colIdx === 4 && "w-[90px]",
                    colIdx === 5 && "w-[68px]",
                    colIdx === 6 && "w-auto"
                  )}
                >
                  {readOnly || !onChangeColumns ? (
                    <span className="block truncate">{colLabel}</span>
                  ) : (
                    <input
                      size={1}
                      value={colLabel}
                      onChange={(e) => handleHeaderChange(colIdx, e.target.value)}
                      title={`${colLabel}（点击自定义列头名称，导出同步生效）`}
                      className="w-full min-w-0 bg-transparent text-[11px] font-semibold text-[#475569] outline-none focus:rounded focus:bg-white focus:px-1 focus:ring-1 focus:ring-[#2563EB]/40"
                    />
                  )}
                </th>
              ))}
              {!readOnly ? (
                <th className="w-[74px] px-1 py-2 text-right text-[11px] font-semibold whitespace-nowrap">
                  附录截帧
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {rows.map((row, idx) => {
              const isSelected = idx === safeIndex;
              const tagStyle =
                DEFECT_COLORS[row.defectTag] ?? DEFECT_COLORS["正常"];
              const displayTc =
                row.videoTimecode.length >= 8 && row.videoTimecode.startsWith("00:")
                  ? row.videoTimecode.slice(3)
                  : row.videoTimecode;

              return (
                <tr
                  key={row.id}
                  onClick={() => jumpToRow(idx, false)}
                  className={cn(
                    "group cursor-pointer transition-colors",
                    isSelected ? "bg-[#EFF6FF]/80" : "bg-white hover:bg-[#F8FAFC]"
                  )}
                >
                  <td className="px-1.5 py-1.5 align-top">
                    {readOnly ? (
                      <span className="block break-words font-medium text-[#0F172A]">
                        {row.bridgeName}
                      </span>
                    ) : (
                      <input
                        size={1}
                        value={row.bridgeName}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) =>
                          updateCell(row.id, "bridgeName", e.target.value)
                        }
                        className="w-full min-w-0 bg-transparent text-[11.5px] font-medium text-[#0F172A] outline-none focus:rounded focus:bg-white focus:ring-1 focus:ring-[#2563EB]/40"
                      />
                    )}
                  </td>
                  <td className="px-1.5 py-1.5 align-top">
                    {readOnly ? (
                      <span
                        className={cn(
                          "font-mono-tabular inline-flex items-center rounded px-1.5 py-0.5 text-[10.5px] font-bold",
                          idx % 2 === 0
                            ? "bg-[#E0F2FE] text-[#0369A1]"
                            : "bg-[#ECFDF5] text-[#047857]"
                        )}
                      >
                        {row.pierCode}
                      </span>
                    ) : (
                      <input
                        size={1}
                        value={row.pierCode}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) =>
                          updateCell(row.id, "pierCode", e.target.value)
                        }
                        className="font-mono-tabular w-full min-w-0 rounded bg-[#E0F2FE]/60 px-1 py-0.5 text-[10.5px] font-bold text-[#0369A1] outline-none focus:bg-white focus:ring-1 focus:ring-[#2563EB]/40"
                      />
                    )}
                  </td>
                  <td className="px-1.5 py-1.5 align-top">
                    {readOnly ? (
                      <span className="block break-words text-[#334155]">{row.orientation}</span>
                    ) : (
                      <input
                        size={1}
                        value={row.orientation}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) =>
                          updateCell(row.id, "orientation", e.target.value)
                        }
                        className="w-full min-w-0 bg-transparent text-[11.5px] text-[#334155] outline-none focus:rounded focus:bg-white focus:ring-1 focus:ring-[#2563EB]/40"
                      />
                    )}
                  </td>
                  <td className="font-mono-tabular px-1.5 py-1.5 align-top text-[10.5px] leading-tight text-[#64748B]">
                    {row.capturedAt}
                  </td>
                  <td className="font-mono-tabular px-1.5 py-1.5 align-top text-[10.5px] text-[#475569]">
                    {readOnly ? (
                      <span className="block truncate" title={row.rawFileName}>
                        {row.rawFileName}
                      </span>
                    ) : (
                      <input
                        size={1}
                        value={row.rawFileName}
                        title={row.rawFileName}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) =>
                          updateCell(row.id, "rawFileName", e.target.value)
                        }
                        className="w-full min-w-0 truncate bg-transparent text-[10.5px] text-[#475569] outline-none focus:rounded focus:bg-white focus:ring-1 focus:ring-[#2563EB]/40"
                      />
                    )}
                  </td>
                  <td className="px-1.5 py-1.5 align-top">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        title="点击跳转视频至该时间点播放"
                        onClick={(e) => {
                          e.stopPropagation();
                          jumpToRow(idx, true);
                        }}
                        className={cn(
                          "font-mono-tabular inline-flex shrink-0 items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold transition-colors",
                          isSelected
                            ? "bg-[#2563EB] text-white"
                            : "bg-[#E0F2FE] text-[#0284C7] hover:bg-[#BAE6FD]"
                        )}
                      >
                        <Play className="h-2.5 w-2.5 fill-current" />
                        {displayTc}
                      </button>
                    </div>
                  </td>
                  <td className="px-1.5 py-1.5 align-top">
                    <div className="flex min-w-0 items-start gap-1">
                      {enableUnderwaterSim ? (
                        <span
                          className={cn(
                            "mt-0.5 shrink-0 rounded px-1 py-0.5 text-[9.5px] font-semibold",
                            tagStyle.badgeBg,
                            tagStyle.badgeText
                          )}
                        >
                          {row.defectTag}
                        </span>
                      ) : null}
                      {readOnly ? (
                        <span className="block min-w-0 leading-snug whitespace-pre-wrap text-[#334155]">
                          {row.summary}
                        </span>
                      ) : (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="flex min-w-0 flex-1 flex-col gap-1"
                        >
                          <AutoResizeTextarea
                            value={row.summary}
                            onChange={(val) =>
                              updateCell(row.id, "summary", val)
                            }
                            minRows={1}
                            className="text-[11.5px] leading-snug text-[#334155] focus:rounded focus:bg-white focus:px-1 focus:ring-1 focus:ring-[#2563EB]/40"
                          />
                          <input
                            size={1}
                            value={row.videoTimecode}
                            onChange={(e) =>
                              updateCell(row.id, "videoTimecode", e.target.value)
                            }
                            title="直接编辑时间码（如 00:01:20 或 00:15）"
                            className="font-mono-tabular hidden w-[64px] shrink-0 rounded border border-transparent bg-transparent px-1 text-[10px] text-[#94A3B8] outline-none group-hover:block focus:block focus:border-[#93C5FD] focus:bg-white focus:text-[#0F172A]"
                          />
                        </div>
                      )}
                    </div>
                  </td>
                  {!readOnly ? (
                    <td className="px-1 py-1.5 text-right align-top whitespace-nowrap">
                      <div className="inline-flex items-center gap-0.5">
                        <button
                          type="button"
                          disabled={isBatchCapturing || capturingRowId !== null}
                          onClick={(e) => {
                            e.stopPropagation();
                            void captureRowToAppendix(idx);
                          }}
                          title={
                            appendixByRowId.has(row.id)
                              ? "重新截取此时间点画面更新附录"
                              : "截取此时间点画面收入影像附录"
                          }
                          className={cn(
                            "inline-flex cursor-pointer items-center gap-0.5 rounded-md border px-1.5 py-0.5 text-[10px] font-medium transition-colors disabled:opacity-50",
                            appendixByRowId.has(row.id)
                              ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857] hover:bg-[#D1FAE5]"
                              : "border-[#CBD5E1] bg-white text-[#334155] hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                          )}
                        >
                          {capturingRowId === row.id ? (
                            <Loader2 className="h-2.5 w-2.5 animate-spin" />
                          ) : appendixByRowId.has(row.id) ? (
                            <Check className="h-2.5 w-2.5" />
                          ) : (
                            <Camera className="h-2.5 w-2.5" />
                          )}
                          {appendixByRowId.has(row.id) ? "重截" : "截帧"}
                        </button>
                        {onChangeRows ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveRow(row.id);
                            }}
                            aria-label="删除时间码行"
                            className="rounded p-0.5 text-[#94A3B8] opacity-0 transition-opacity group-hover:opacity-100 hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>

        {!readOnly ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5">
              {onChangeRows ? (
                <button
                  type="button"
                  onClick={handleAddRow}
                  className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 font-medium text-[#334155] transition-colors hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                >
                  {hasRealVideo ? (
                    <>
                      <Clock className="h-3 w-3 text-[#2563EB]" />+ 捕获当前画面时间码 (
                      {formatSecondsToTimecode(currentSeconds)})
                    </>
                  ) : (
                    <>
                      <Plus className="h-3 w-3" />
                      新增时间码锚点行
                    </>
                  )}
                </button>
              ) : null}
              <button
                type="button"
                disabled={isBatchCapturing || capturingRowId !== null}
                onClick={() => void handleCaptureAllRows()}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#93C5FD] bg-white px-2.5 py-1 font-medium text-[#1D4ED8] transition-colors hover:bg-[#EFF6FF] disabled:opacity-50"
              >
                {isBatchCapturing ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Camera className="h-3 w-3" />
                )}
                一键截取全部打点 ({rows.length})
              </button>
            </div>

            <span className="text-[#64748B]">
              表头名称可直接点击修改；点行尾「截帧」生成影像附录
            </span>
          </div>
        ) : null}
      </div>
  );

  const playerElement = (
      <div className="overflow-hidden rounded-xl border border-[#CBD5E1] bg-[#0F172A] shadow-sm">
        {/* Player Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0B1222] px-4 py-2 text-[11px] text-slate-200">
          <div className="flex min-w-0 items-center gap-2">
            {hasRealVideo ? (
              <Film className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            ) : (
              <Video className="h-3.5 w-3.5 shrink-0 text-sky-400" />
            )}
            <span className="truncate font-semibold text-white">
              {hasRealVideo
                ? `本地原片播放 · ${localVideoName}`
                : `时间码锚点预览 · ${activeRow.bridgeName} ${activeRow.pierCode}`}
            </span>
            <span className="font-mono-tabular shrink-0 rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] text-sky-300">
              {formatSecondsToTimecode(currentSeconds)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="video/mp4,video/webm,video/quicktime"
              className="hidden"
              onChange={(e) => {
                handleSelectVideoFile(e.target.files?.[0] ?? null);
                e.target.value = "";
              }}
            />

            {hasRealVideo ? (
              <>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-200">
                  本地视频已就绪
                </span>
                <button
                  type="button"
                  onClick={() => setShowOsdOverlay((prev) => !prev)}
                  title="开启或隐藏画面左上角点位信息角标（不影响原片播控）"
                  className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-[10.5px] text-slate-200 hover:bg-white/15"
                >
                  {showOsdOverlay ? (
                    <>
                      <Eye className="h-3 w-3 text-sky-300" />
                      点位角标
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3 w-3 text-slate-400" />
                      角标已藏
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-md border border-white/20 bg-white/10 px-2 py-0.5 text-[10.5px] font-medium text-white hover:bg-white/20"
                >
                  <Upload className="h-3 w-3" />
                  换片
                </button>
                <button
                  type="button"
                  onClick={handleClearLocalVideo}
                  className="inline-flex items-center gap-1 rounded-md border border-white/15 px-2 py-0.5 text-[10.5px] text-slate-300 hover:bg-white/10"
                >
                  切回演示帧
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-md bg-sky-500 px-2.5 py-0.5 text-[10.5px] font-semibold text-white transition-colors hover:bg-sky-400"
                >
                  <Upload className="h-3 w-3" />
                  导入本地 .mp4 原片
                </button>
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-200">
                  <Waves className="h-3 w-3" />
                  {enableUnderwaterSim
                    ? "演示仿真帧 · 支持导入原片"
                    : "未挂载原片 · 仅时间码预览"}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Helpful notice when real test video is shorter than preset row timestamps */}
        {hasOutOfRangeAnchors && !readOnly && onChangeRows ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/30 bg-amber-500/15 px-4 py-1.5 text-[11px] text-amber-100">
            <span>
              检测到部分表格时间码超出当前视频时长（
              {formatSecondsToTimecode(realDuration)}），点击跳转已自动安全映射。
            </span>
            <button
              type="button"
              onClick={handleRedistributeTimecodes}
              className="inline-flex items-center gap-1 rounded-md bg-amber-400 px-2 py-0.5 text-[10.5px] font-semibold text-[#0F172A] hover:bg-amber-300"
            >
              <RefreshCw className="h-3 w-3" />
              按当前视频时长均匀重排时间码
            </button>
          </div>
        ) : null}

        {/* Viewport: REAL <video> when uploaded (supports drag & drop + non-blocking OSD), else Underwater Sim or Generic Anchor Card */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingVideo(true);
          }}
          onDragLeave={() => setIsDraggingVideo(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDraggingVideo(false);
            const dropped = e.dataTransfer.files?.[0];
            if (dropped && dropped.type.startsWith("video/")) {
              handleSelectVideoFile(dropped);
            } else if (dropped) {
              toast.error("请拖入 .mp4 / .webm / .mov 格式的视频文件");
            }
          }}
          className={cn(
            "relative",
            isDraggingVideo && "ring-2 ring-sky-400 ring-inset"
          )}
        >
        {isDraggingVideo ? (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-[#0F172A]/80 text-[13px] font-semibold text-sky-200 backdrop-blur-xs">
            松开鼠标即可挂载该本地视频进行点位跳秒
          </div>
        ) : null}
        {hasRealVideo && localVideoUrl ? (
          <div className="relative bg-black">
            {showOsdOverlay ? (
              <div className="pointer-events-none absolute top-3 left-3 z-10 flex max-w-[85%] flex-wrap items-center gap-1.5 rounded-lg border border-white/15 bg-[#0F172A]/75 px-2.5 py-1 text-[11px] text-slate-100 shadow-md backdrop-blur-xs">
                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span className="font-semibold text-white">
                  {activeRow.bridgeName} · {activeRow.pierCode}
                </span>
                {activeRow.orientation ? (
                  <span className="text-sky-200">
                    ({activeRow.orientation})
                  </span>
                ) : null}
                <span className="font-mono-tabular rounded bg-white/10 px-1.5 py-0.2 text-[10px] text-sky-300">
                  {formatSecondsToTimecode(currentSeconds)}
                </span>
              </div>
            ) : null}
            <video
              ref={videoRef}
              src={localVideoUrl}
              controls
              playsInline
              className="max-h-[420px] w-full bg-black object-contain"
              onLoadedMetadata={(e) => {
                const dur = e.currentTarget.duration;
                if (Number.isFinite(dur) && dur > 0) {
                  setRealDuration(dur);
                }
              }}
              onTimeUpdate={(e) => {
                const nowSec = e.currentTarget.currentTime;
                setCurrentSeconds(nowSec);
                if (!e.currentTarget.paused && rows.length > 1) {
                  let matchedIdx = -1;
                  let bestSec = -1;
                  for (let i = 0; i < rows.length; i++) {
                    const effSec = getEffectiveRowSeconds(i);
                    if (effSec <= nowSec + 0.35 && effSec >= bestSec) {
                      bestSec = effSec;
                      matchedIdx = i;
                    }
                  }
                  if (matchedIdx >= 0 && matchedIdx !== safeIndex) {
                    setActiveIndex(matchedIdx);
                  }
                }
              }}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
            />
          </div>
        ) : enableUnderwaterSim ? (
          <div className="relative aspect-[16/7] w-full overflow-hidden bg-gradient-to-b from-[#0C4A6E] via-[#082F49] to-[#020617]">
            <svg
              ref={svgRef}
              viewBox="0 0 800 350"
              className="h-full w-full"
              preserveAspectRatio="xMidYMid slice"
            >
              <defs>
                <linearGradient id="waterBg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0E7490" stopOpacity="0.65" />
                  <stop offset="55%" stopColor="#0C4A6E" stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#020617" stopOpacity="0.98" />
                </linearGradient>
                <linearGradient id="pierConcrete" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#334155" />
                  <stop offset="45%" stopColor="#475569" />
                  <stop offset="100%" stopColor="#1E293B" />
                </linearGradient>
                <pattern
                  id="sonarGrid"
                  width="40"
                  height="40"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 40 0 L 0 0 0 40"
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="0.5"
                    strokeOpacity="0.14"
                  />
                </pattern>
              </defs>

              <rect width="800" height="350" fill="url(#waterBg)" />
              <rect width="800" height="350" fill="url(#sonarGrid)" />

              <polygon points="120,0 260,0 180,350 40,350" fill="#7DD3FC" opacity="0.05" />
              <polygon points="480,0 640,0 720,350 520,350" fill="#7DD3FC" opacity="0.04" />

              <path
                d="M0,295 Q160,275 320,292 T640,285 T800,296 L800,350 L0,350 Z"
                fill="#0F172A"
                opacity="0.85"
              />

              <rect x="260" y="25" width="280" height="270" rx="6" fill="url(#pierConcrete)" />
              <rect x="235" y="210" width="330" height="86" rx="4" fill="#1E293B" stroke="#334155" strokeWidth="1.5" />
              <rect x="260" y="25" width="280" height="16" fill="#0F766E" opacity="0.35" />
              <line x1="260" y1="120" x2="540" y2="120" stroke="#64748B" strokeOpacity="0.3" strokeWidth="1" />
              <line x1="260" y1="210" x2="540" y2="210" stroke="#94A3B8" strokeOpacity="0.35" strokeWidth="1.5" />

              {activeRow.defectTag === "冲刷" ? (
                <g>
                  <path
                    d="M275,248 Q335,228 385,252 Q420,276 340,288 Q270,284 275,248 Z"
                    fill="#090D16"
                    opacity="0.92"
                  />
                  <rect
                    x="266"
                    y="224"
                    width="154"
                    height="70"
                    rx="4"
                    fill="none"
                    stroke={defectMeta.stroke}
                    strokeWidth="2.5"
                    strokeDasharray="6 4"
                  />
                  <rect x="266" y="198" width="154" height="22" rx="3" fill="#DC2626" />
                  <text x="343" y="213" fill="#FFFFFF" fontSize="11" fontWeight="bold" textAnchor="middle">
                    冲刷掏空区 · 深度 {activeRow.waterDepth}
                  </text>
                </g>
              ) : activeRow.defectTag === "微裂缝" ? (
                <g>
                  <path
                    d="M412,68 L406,104 L416,138 L409,174 L414,202"
                    fill="none"
                    stroke="#020617"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  <rect
                    x="384"
                    y="56"
                    width="56"
                    height="156"
                    rx="4"
                    fill="none"
                    stroke={defectMeta.stroke}
                    strokeWidth="2.5"
                    strokeDasharray="6 4"
                  />
                  <rect x="448" y="96" width="142" height="24" rx="3" fill="#DC2626" />
                  <text x="519" y="112" fill="#FFFFFF" fontSize="11" fontWeight="bold" textAnchor="middle">
                    竖向微裂缝 ≈18cm
                  </text>
                </g>
              ) : activeRow.defectTag === "剥落" ? (
                <g>
                  <path
                    d="M428,175 Q485,165 512,202 Q495,244 438,236 Q412,212 428,175 Z"
                    fill="#0F172A"
                    opacity="0.72"
                    stroke="#CBD5E1"
                    strokeWidth="1"
                    strokeOpacity="0.4"
                  />
                  <rect
                    x="408"
                    y="158"
                    width="116"
                    height="90"
                    rx="4"
                    fill="none"
                    stroke={defectMeta.stroke}
                    strokeWidth="2.5"
                    strokeDasharray="6 4"
                  />
                  <rect x="396" y="132" width="140" height="22" rx="3" fill="#D97706" />
                  <text x="466" y="147" fill="#FFFFFF" fontSize="11" fontWeight="bold" textAnchor="middle">
                    表层轻微剥落 · {activeRow.waterDepth}
                  </text>
                </g>
              ) : (
                <g>
                  <rect
                    x="295"
                    y="82"
                    width="210"
                    height="118"
                    rx="6"
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="2.5"
                    strokeDasharray="6 4"
                  />
                  <rect x="295" y="54" width="210" height="22" rx="3" fill="#059669" />
                  <text x="400" y="69" fill="#FFFFFF" fontSize="11" fontWeight="bold" textAnchor="middle">
                    结构完整 · P08 对照水印核验
                  </text>
                  <text x="400" y="148" fill="#A7F3D0" fontSize="28" fontWeight="bold" textAnchor="middle" opacity="0.55">
                    P08 · N
                  </text>
                </g>
              )}

              <circle cx="400" cy="175" r="18" fill="none" stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="1" />
              <line x1="376" y1="175" x2="390" y2="175" stroke="#38BDF8" strokeOpacity="0.55" />
              <line x1="410" y1="175" x2="424" y2="175" stroke="#38BDF8" strokeOpacity="0.55" />
              <line x1="400" y1="151" x2="400" y2="165" stroke="#38BDF8" strokeOpacity="0.55" />
              <line x1="400" y1="185" x2="400" y2="199" stroke="#38BDF8" strokeOpacity="0.55" />

              <g fontFamily="ui-monospace, monospace" fontSize="11" fill="#BAE6FD">
                <text x="20" y="28">CAM: OPTICAL_RAW | {activeRow.rawFileName}</text>
                <text x="20" y="46">DEPTH: {activeRow.waterDepth} | HEADING: {activeRow.orientation}</text>
              </g>

              <rect x="612" y="16" width="168" height="32" rx="6" fill="#0F172A" fillOpacity="0.72" stroke="#38BDF8" strokeOpacity="0.4" />
              <text x="696" y="36" fill="#F8FAFC" fontSize="12" fontWeight="bold" textAnchor="middle">
                {activeRow.bridgeName} · {activeRow.pierCode}
              </text>

              <rect x="16" y="308" width="768" height="28" rx="4" fill="#020617" fillOpacity="0.72" />
              <text x="28" y="326" fill="#E2E8F0" fontSize="12">
                [{activeRow.videoTimecode}] {activeRow.summary}
              </text>
              <text x="772" y="326" fill="#94A3B8" fontSize="10" textAnchor="end">
                SIMULATED FRAME · 仿真演示
              </text>
            </svg>
          </div>
        ) : (
          /* Clean Generic Video Anchor Viewport for ANY Industry */
          <div className="flex min-h-[200px] flex-col items-center justify-center bg-gradient-to-b from-[#1E293B] to-[#0F172A] px-6 py-8 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-400/30">
              <Film className="h-6 w-6" />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-[13px] font-semibold text-white">
              <span>{activeRow.bridgeName}</span>
              <span className="font-mono-tabular rounded bg-sky-500/20 px-2 py-0.5 text-[11px] text-sky-300">
                {activeRow.pierCode} · {activeRow.videoTimecode}
              </span>
            </div>
            <p className="mt-1.5 max-w-md text-[12px] leading-relaxed text-slate-300">
              {activeRow.summary}
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-1.5 text-[12px] font-semibold text-white shadow-sm transition-colors hover:bg-sky-400"
            >
              <Upload className="h-3.5 w-3.5" />
              上传本地 .mp4 / .webm 原片，点击表格即可精准跳秒
            </button>
            <p className="mt-2 text-[10.5px] text-slate-400">
              支持点击上传或直接将视频文件拖入此处（仅在浏览器本地内存播放，不上传服务器）
            </p>
          </div>
        )}
        </div>

        {/* Anchor Timeline Controls */}
        <div className="space-y-2.5 bg-[#0B1222] px-4 py-3 text-slate-200">
          <div className="relative flex h-5 items-center">
            <div
              className="h-1.5 w-full cursor-pointer rounded-full bg-slate-700"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.max(
                  0,
                  Math.min(1, (e.clientX - rect.left) / rect.width)
                );
                const nextSec = ratio * totalTimelineSeconds;
                setCurrentSeconds(nextSec);
                if (hasRealVideo && videoRef.current) {
                  videoRef.current.currentTime = nextSec;
                }
              }}
            >
              <div
                className="h-full rounded-full bg-sky-400 transition-all duration-150"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {rows.map((row, idx) => {
              const effSec = getEffectiveRowSeconds(idx);
              const leftPct = Math.min(
                98,
                Math.max(
                  2,
                  (effSec / Math.max(1, totalTimelineSeconds)) * 100
                )
              );
              const active = idx === safeIndex;
              return (
                <button
                  key={row.id}
                  type="button"
                  title={`跳至 ${row.pierCode} ${row.orientation} (${formatSecondsToTimecode(effSec)})`}
                  onClick={() => jumpToRow(idx, true)}
                  style={{ left: `${leftPct}%` }}
                  className={cn(
                    "absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#0B1222] transition-transform hover:scale-125",
                    active
                      ? "bg-white ring-2 ring-sky-400"
                      : row.defectTag === "正常"
                        ? "bg-emerald-400"
                        : row.defectTag === "剥落"
                          ? "bg-amber-400"
                          : "bg-red-400"
                  )}
                />
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (hasRealVideo && videoRef.current) {
                    if (videoRef.current.paused) {
                      void videoRef.current.play().catch(() => {});
                    } else {
                      videoRef.current.pause();
                    }
                    return;
                  }
                  setIsPlaying((p) => !p);
                }}
                className="inline-flex h-7 items-center gap-1 rounded-md bg-sky-500 px-2.5 font-medium text-white transition-colors hover:bg-sky-400"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3 w-3" /> 暂停
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3 fill-current" />{" "}
                    {hasRealVideo ? "播放原片" : "模拟播放"}
                  </>
                )}
              </button>
              <span className="font-mono-tabular text-slate-400">
                {formatSecondsToTimecode(currentSeconds)} /{" "}
                {formatSecondsToTimecode(totalTimelineSeconds)}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safeIndex <= 0}
                onClick={() => jumpToRow(safeIndex - 1, hasRealVideo)}
                className="inline-flex h-7 items-center gap-0.5 rounded-md border border-white/15 px-2 text-slate-300 hover:bg-white/10 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> 上一点位
              </button>
              <button
                type="button"
                disabled={safeIndex >= rows.length - 1}
                onClick={() => jumpToRow(safeIndex + 1, hasRealVideo)}
                className="inline-flex h-7 items-center gap-0.5 rounded-md border border-white/15 px-2 text-slate-300 hover:bg-white/10 disabled:opacity-40"
              >
                下一点位 <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
  );

  const spatialAxisElement = (
    <div className="rounded-xl border border-[#DBEAFE] bg-gradient-to-r from-[#F8FAFC] via-white to-[#EFF6FF]/60 px-3.5 py-2.5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#1E3A8A]">
          <MapPin className="h-3.5 w-3.5 text-[#2563EB]" />
          {hasRealVideo
            ? `点位空间与时间轴导航（已关联本地视频 · 点击任一节点精准跳秒）`
            : enableUnderwaterSim
              ? "桥墩空间点位对照轴（点位一对一绑定视频秒数，清晰区分 P07 / P08 邻墩）"
              : "视频关键点位导航轴（点击节点同步跳转画面）"}
        </span>
        <span className="tabular-nums-sans text-[10.5px] text-[#64748B]">
          当前选中：{activeRow.pierCode}{" "}
          {activeRow.orientation ? `· ${activeRow.orientation}` : ""} (
          {formatSecondsToTimecode(getEffectiveRowSeconds(safeIndex))})
        </span>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <span className="shrink-0 rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-medium text-[#64748B]">
          {enableUnderwaterSim && !hasRealVideo ? "北岸起点" : "起点"}
        </span>

        {rows.map((row, idx) => {
          const isSelected = idx === safeIndex;
          const effSec = getEffectiveRowSeconds(idx);
          const rawTc = formatSecondsToTimecode(effSec);
          const shortTc =
            rawTc.length >= 8 && rawTc.startsWith("00:")
              ? rawTc.slice(3)
              : rawTc;
          const isP08 = row.pierCode.toUpperCase().includes("P08");

          return (
            <div key={row.id} className="flex shrink-0 items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-[2px] w-3 bg-[#CBD5E1] sm:w-5"
              />
              <button
                type="button"
                onClick={() => jumpToRow(idx, true)}
                className={cn(
                  "group inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-left transition-all",
                  isSelected
                    ? "border-[#2563EB] bg-[#2563EB] text-white shadow-[0_2px_10px_-3px_rgba(37,99,235,0.45)]"
                    : isP08
                      ? "border-[#A7F3D0] bg-[#ECFDF5]/70 text-[#065F46] hover:border-[#10B981] hover:bg-[#ECFDF5]"
                      : "border-[#CBD5E1] bg-white text-[#0F172A] hover:border-[#93C5FD] hover:bg-[#EFF6FF]/60"
                )}
              >
                <span
                  className={cn(
                    "h-2 w-2 shrink-0 rounded-full",
                    isSelected
                      ? "bg-white"
                      : row.defectTag === "正常"
                        ? "bg-[#10B981]"
                        : row.defectTag === "剥落"
                          ? "bg-[#F59E0B]"
                          : "bg-[#EF4444]"
                  )}
                />
                <div className="leading-tight">
                  <div className="flex items-center gap-1 text-[11.5px] font-bold">
                    <span className="font-mono-tabular">{row.pierCode}</span>
                    {!isCompact && row.orientation ? (
                      <span
                        className={cn(
                          "max-w-[84px] truncate text-[10.5px] font-medium",
                          isSelected ? "text-blue-100" : "text-[#475569]"
                        )}
                      >
                        {row.orientation}
                      </span>
                    ) : isCompact ? (
                      <span
                        className={cn(
                          "max-w-[100px] truncate text-[10.5px] font-medium",
                          isSelected ? "text-blue-100" : "text-[#475569]"
                        )}
                      >
                        {row.summary}
                      </span>
                    ) : null}
                  </div>
                  <div
                    className={cn(
                      "font-mono-tabular text-[10px]",
                      isSelected ? "text-sky-200" : "text-[#0284C7]"
                    )}
                  >
                    {shortTc}
                  </div>
                </div>
              </button>
            </div>
          );
        })}

        <span
          aria-hidden="true"
          className="h-[2px] w-3 shrink-0 bg-[#CBD5E1] sm:w-5"
        />
        <span className="shrink-0 rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-medium text-[#64748B]">
          {enableUnderwaterSim && !hasRealVideo ? "南岸方向" : "终点"}
        </span>
      </div>
    </div>
  );

  const appendixElement =
    appendixFrames.length > 0 ? (
      <div className="overflow-hidden rounded-xl border border-[#CBD5E1] bg-white shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
              <Images className="h-3.5 w-3.5" />
            </span>
            <span className="text-[12.5px] font-semibold text-[#0F172A]">
              影像关键帧附录
            </span>
            <span className="font-mono-tabular rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2 py-0.5 text-[10.5px] font-semibold text-[#1D4ED8]">
              已截取 {appendixFrames.length} 张
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={exportingAppendix !== null}
              onClick={() => void handleDownloadAppendix("pdf")}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#2563EB] px-2.5 py-1 text-[11px] font-semibold text-white shadow-2xs transition-colors hover:bg-[#1D4ED8] disabled:opacity-60"
            >
              {exportingAppendix === "pdf" ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <FileText className="h-3 w-3" />
              )}
              下载附录 PDF
            </button>
            <button
              type="button"
              disabled={exportingAppendix !== null}
              onClick={() => void handleDownloadAppendix("docx")}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11px] font-medium text-[#334155] transition-colors hover:border-[#93C5FD] hover:bg-[#EFF6FF] hover:text-[#1D4ED8] disabled:opacity-60"
            >
              {exportingAppendix === "docx" ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <FileType2 className="h-3 w-3" />
              )}
              下载附录 Word
            </button>
            {!readOnly ? (
              <button
                type="button"
                onClick={() => {
                  commitAppendixFrames([]);
                  toast.info("已清空影像关键帧附录");
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-transparent px-2 py-1 text-[11px] font-medium text-[#64748B] transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
              >
                <Trash2 className="h-3 w-3" />
                清空
              </button>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 p-3.5 sm:grid-cols-2">
          {appendixFrames.map((frame, idx) => {
            const seq = String(idx + 1).padStart(2, "0");
            const matchedRowIdx = rows.findIndex((r) => r.id === frame.rowId);
            const metaText = [frame.bridgeName, frame.pierCode, frame.orientation]
              .filter((s) => Boolean(s && s.trim()))
              .join(" · ");
            return (
              <div
                key={frame.id}
                className="flex flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#FFFFFF]"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0F172A]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={frame.imageDataUrl}
                    alt={`附图 ${seq} ${frame.pierCode}`}
                    className="h-full w-full object-contain"
                  />
                  <button
                    type="button"
                    disabled={matchedRowIdx < 0}
                    onClick={() => {
                      if (matchedRowIdx >= 0) jumpToRow(matchedRowIdx, false);
                    }}
                    title={
                      matchedRowIdx >= 0
                        ? "点击跳回视频对应时间点"
                        : "对应打点行已删除"
                    }
                    className="font-mono-tabular absolute top-2 left-2 inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/20 bg-[#0F172A]/80 px-2 py-0.5 text-[10.5px] font-semibold text-white backdrop-blur-xs hover:bg-[#2563EB] disabled:cursor-default"
                  >
                    #{seq} · {frame.pierCode} · {frame.timecode}
                  </button>

                  <div className="absolute top-2 right-2 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        const file = downloadSingleAppendixFrame(frame, idx);
                        toast.success(`已下载单图：${file}`);
                      }}
                      title="下载单张原图 (.jpg)"
                      aria-label={`下载附图 ${seq}`}
                      className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-white/20 bg-[#0F172A]/80 text-white hover:bg-[#2563EB]"
                    >
                      <Download className="h-3 w-3" />
                    </button>
                    {!readOnly && matchedRowIdx >= 0 ? (
                      <button
                        type="button"
                        disabled={isBatchCapturing || capturingRowId !== null}
                        onClick={() => void captureRowToAppendix(matchedRowIdx)}
                        title="重新截取当前打点帧"
                        aria-label={`重截附图 ${seq}`}
                        className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-white/20 bg-[#0F172A]/80 text-white hover:bg-[#059669] disabled:opacity-50"
                      >
                        <Camera className="h-3 w-3" />
                      </button>
                    ) : null}
                    {!readOnly ? (
                      <button
                        type="button"
                        onClick={() => handleRemoveAppendixFrame(frame.id)}
                        title="从附录移除"
                        aria-label={`移除附图 ${seq}`}
                        className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-white/20 bg-[#0F172A]/80 text-white hover:bg-[#DC2626]"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-1 p-2.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="truncate font-semibold text-[#0F172A]">
                      {metaText || frame.pierCode}
                    </span>
                    <span className="shrink-0 text-[10px] text-[#94A3B8]">
                      {frame.sourceType === "video_frame" ? "原片帧" : "仿真帧"} · {frame.capturedAt}
                    </span>
                  </div>
                  {readOnly ? (
                    <p className="text-[11.5px] leading-snug whitespace-pre-wrap text-[#475569]">
                      {frame.caption || "（无图注说明）"}
                    </p>
                  ) : (
                    <AutoResizeTextarea
                      value={frame.caption}
                      onChange={(val) =>
                        handleUpdateAppendixCaption(frame.id, val)
                      }
                      minRows={1}
                      placeholder="补充该帧图注说明（导出附录 PDF / Word 同步显示）"
                      className="rounded border border-transparent text-[11.5px] leading-snug text-[#475569] focus:border-[#93C5FD] focus:bg-[#F8FAFC] focus:px-1.5"
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    ) : !readOnly ? (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2 text-[11.5px] text-[#64748B]">
        <span className="inline-flex items-center gap-1.5">
          <Images className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
          <span>
            点击上方任意打点行后的 <strong>「截帧」</strong> 或 <strong>「一键截取全部打点」</strong>，即可将对应画面汇入影像附录并直接下载 PDF / Word
          </span>
        </span>
      </div>
    ) : null;

  return (
    <div className="space-y-3">
      {isCompact ? (
        <>
          {playerElement}
          {spatialAxisElement}
          {tableElement}
        </>
      ) : (
        <>
          {tableElement}
          {spatialAxisElement}
          {playerElement}
        </>
      )}
      {appendixElement}
    </div>
  );
}
