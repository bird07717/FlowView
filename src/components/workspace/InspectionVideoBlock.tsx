"use client";

import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Video,
  Waves,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { InspectionRow } from "@/types/flowview";

interface InspectionVideoBlockProps {
  rows: InspectionRow[];
  readOnly?: boolean;
  onChangeRows?: (rows: InspectionRow[]) => void;
}

const DEFECT_COLORS: Record<
  InspectionRow["defectTag"],
  { stroke: string; badgeBg: string; badgeText: string; label: string }
> = {
  冲刷: {
    stroke: "#EF4444",
    badgeBg: "bg-[#FEF2F2]",
    badgeText: "text-[#DC2626]",
    label: "冲刷掏空",
  },
  微裂缝: {
    stroke: "#EF4444",
    badgeBg: "bg-[#FEF2F2]",
    badgeText: "text-[#DC2626]",
    label: "微裂缝",
  },
  剥落: {
    stroke: "#F59E0B",
    badgeBg: "bg-[#FFFBEB]",
    badgeText: "text-[#B45309]",
    label: "表层剥落",
  },
  正常: {
    stroke: "#10B981",
    badgeBg: "bg-[#ECFDF5]",
    badgeText: "text-[#059669]",
    label: "结构正常",
  },
};

const TOTAL_VIDEO_SECONDS = 780; // 13:00

function formatSec(sec: number): string {
  const safe = Math.max(0, Math.min(TOTAL_VIDEO_SECONDS, Math.floor(sec)));
  const hh = String(Math.floor(safe / 3600)).padStart(2, "0");
  const mm = String(Math.floor((safe % 3600) / 60)).padStart(2, "0");
  const ss = String(safe % 60).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

export function InspectionVideoBlock({
  rows,
  readOnly = false,
  onChangeRows,
}: InspectionVideoBlockProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSeconds, setCurrentSeconds] = useState(
    rows[0]?.videoSeconds ?? 258
  );

  const safeIndex = Math.min(activeIndex, Math.max(0, rows.length - 1));
  const activeRow = rows[safeIndex];

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setCurrentSeconds((prev) =>
        prev >= TOTAL_VIDEO_SECONDS ? 0 : prev + 1
      );
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const jumpToRow = (index: number) => {
    const row = rows[index];
    if (!row) return;
    setActiveIndex(index);
    setCurrentSeconds(row.videoSeconds);
  };

  const updateCell = (
    rowId: string,
    field: keyof InspectionRow,
    value: string
  ) => {
    if (!onChangeRows) return;
    onChangeRows(
      rows.map((r) => (r.id === rowId ? { ...r, [field]: value } : r))
    );
  };

  if (!activeRow) return null;
  const defectMeta = DEFECT_COLORS[activeRow.defectTag] ?? DEFECT_COLORS["正常"];
  const progressPct = (currentSeconds / TOTAL_VIDEO_SECONDS) * 100;

  return (
    <div className="space-y-4">
      {/* 7-column Inspection Index Table (matches Xu's Excel structure) */}
      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
        <table className="w-full min-w-[780px] border-collapse text-left text-[12px]">
          <thead className="bg-[#F8FAFC] text-[#475569]">
            <tr className="border-b border-[#E2E8F0]">
              <th className="w-[70px] px-2.5 py-2.5 font-semibold whitespace-nowrap">
                桥名
              </th>
              <th className="w-[72px] px-2.5 py-2.5 font-semibold whitespace-nowrap">
                桥墩编号
              </th>
              <th className="w-[88px] px-2.5 py-2.5 font-semibold whitespace-nowrap">
                朝向
              </th>
              <th className="w-[128px] px-2.5 py-2.5 font-semibold whitespace-nowrap">
                拍摄时间
              </th>
              <th className="w-[122px] px-2.5 py-2.5 font-semibold whitespace-nowrap">
                原始文件名
              </th>
              <th className="w-[86px] px-2.5 py-2.5 font-semibold whitespace-nowrap">
                视频时间
              </th>
              <th className="min-w-[180px] px-2.5 py-2.5 font-semibold whitespace-nowrap">
                异常摘要（第 7 列）
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {rows.map((row, idx) => {
              const isSelected = idx === safeIndex;
              const tagStyle = DEFECT_COLORS[row.defectTag] ?? DEFECT_COLORS["正常"];
              return (
                <tr
                  key={row.id}
                  onClick={() => jumpToRow(idx)}
                  className={cn(
                    "cursor-pointer transition-colors",
                    isSelected ? "bg-[#EFF6FF]/80" : "bg-white hover:bg-[#F8FAFC]"
                  )}
                >
                  <td className="px-2.5 py-2">
                    {readOnly ? (
                      <span className="font-medium text-[#0F172A]">
                        {row.bridgeName}
                      </span>
                    ) : (
                      <input
                        value={row.bridgeName}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) =>
                          updateCell(row.id, "bridgeName", e.target.value)
                        }
                        className="w-full bg-transparent text-[12px] font-medium text-[#0F172A] outline-none focus:rounded focus:bg-white focus:ring-1 focus:ring-[#2563EB]/40"
                      />
                    )}
                  </td>
                  <td className="px-2.5 py-2">
                    <span
                      className={cn(
                        "font-mono-tabular inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-bold",
                        row.pierCode === "P07"
                          ? "bg-[#E0F2FE] text-[#0369A1]"
                          : "bg-[#ECFDF5] text-[#047857]"
                      )}
                    >
                      {row.pierCode}
                    </span>
                  </td>
                  <td className="px-2.5 py-2">
                    {readOnly ? (
                      <span className="text-[#334155]">{row.orientation}</span>
                    ) : (
                      <input
                        value={row.orientation}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) =>
                          updateCell(row.id, "orientation", e.target.value)
                        }
                        className="w-full bg-transparent text-[12px] text-[#334155] outline-none focus:rounded focus:bg-white focus:ring-1 focus:ring-[#2563EB]/40"
                      />
                    )}
                  </td>
                  <td className="font-mono-tabular px-2.5 py-2 text-[11px] whitespace-nowrap text-[#64748B]">
                    {row.capturedAt}
                  </td>
                  <td className="font-mono-tabular px-2.5 py-2 text-[11px] text-[#475569]">
                    {row.rawFileName}
                  </td>
                  <td className="px-2.5 py-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        jumpToRow(idx);
                        setIsPlaying(true);
                      }}
                      className={cn(
                        "font-mono-tabular inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors",
                        isSelected
                          ? "bg-[#2563EB] text-white"
                          : "bg-[#E0F2FE] text-[#0284C7] hover:bg-[#BAE6FD]"
                      )}
                    >
                      <Play className="h-2.5 w-2.5 fill-current" />
                      {row.videoTimecode.slice(3)}
                    </button>
                  </td>
                  <td className="px-2.5 py-2">
                    <div className="flex items-start gap-1.5">
                      <span
                        className={cn(
                          "mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold",
                          tagStyle.badgeBg,
                          tagStyle.badgeText
                        )}
                      >
                        {row.defectTag}
                      </span>
                      {readOnly ? (
                        <span className="leading-snug text-[#334155]">
                          {row.summary}
                        </span>
                      ) : (
                        <input
                          value={row.summary}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) =>
                            updateCell(row.id, "summary", e.target.value)
                          }
                          className="min-w-[120px] flex-1 bg-transparent text-[12px] text-[#334155] outline-none focus:rounded focus:bg-white focus:ring-1 focus:ring-[#2563EB]/40"
                        />
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Underwater Anchor Video Player */}
      <div className="overflow-hidden rounded-xl border border-[#CBD5E1] bg-[#0F172A] shadow-sm">
        {/* Player Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0B1222] px-4 py-2 text-[11px] text-slate-200">
          <div className="flex items-center gap-2">
            <Video className="h-3.5 w-3.5 text-sky-400" />
            <span className="font-semibold text-white">
              水下影像锚点预览 · {activeRow.bridgeName} {activeRow.pierCode}{" "}
              {activeRow.orientation}
            </span>
            <span className="font-mono-tabular rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] text-sky-300">
              {formatSec(currentSeconds)}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-200">
            <Waves className="h-3 w-3" />
            演示仿真帧 · 接入原片后自动跳秒
          </span>
        </div>

        {/* High-Fidelity Simulated Underwater Inspection SVG Viewport */}
        <div className="relative aspect-[16/7] w-full overflow-hidden bg-gradient-to-b from-[#0C4A6E] via-[#082F49] to-[#020617]">
          <svg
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

            {/* Subtle light rays from surface */}
            <polygon points="120,0 260,0 180,350 40,350" fill="#7DD3FC" opacity="0.05" />
            <polygon points="480,0 640,0 720,350 520,350" fill="#7DD3FC" opacity="0.04" />

            {/* Riverbed */}
            <path
              d="M0,295 Q160,275 320,292 T640,285 T800,296 L800,350 L0,350 Z"
              fill="#0F172A"
              opacity="0.85"
            />

            {/* Pier structure */}
            <rect x="260" y="25" width="280" height="270" rx="6" fill="url(#pierConcrete)" />
            <rect x="235" y="210" width="330" height="86" rx="4" fill="#1E293B" stroke="#334155" strokeWidth="1.5" />

            {/* Underwater moss / texture bars */}
            <rect x="260" y="25" width="280" height="16" fill="#0F766E" opacity="0.35" />
            <line x1="260" y1="120" x2="540" y2="120" stroke="#64748B" strokeOpacity="0.3" strokeWidth="1" />
            <line x1="260" y1="210" x2="540" y2="210" stroke="#94A3B8" strokeOpacity="0.35" strokeWidth="1.5" />

            {/* Scenario-specific defect graphics */}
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

            {/* Optical center crosshair */}
            <circle cx="400" cy="175" r="18" fill="none" stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="1" />
            <line x1="376" y1="175" x2="390" y2="175" stroke="#38BDF8" strokeOpacity="0.55" />
            <line x1="410" y1="175" x2="424" y2="175" stroke="#38BDF8" strokeOpacity="0.55" />
            <line x1="400" y1="151" x2="400" y2="165" stroke="#38BDF8" strokeOpacity="0.55" />
            <line x1="400" y1="185" x2="400" y2="199" stroke="#38BDF8" strokeOpacity="0.55" />

            {/* Top-left coordinate HUD */}
            <g fontFamily="ui-monospace, monospace" fontSize="11" fill="#BAE6FD">
              <text x="20" y="28">CAM: OPTICAL_RAW | {activeRow.rawFileName}</text>
              <text x="20" y="46">DEPTH: {activeRow.waterDepth} | HEADING: {activeRow.orientation}</text>
            </g>

            {/* Top-right watermark distinguishing P07 vs P08 */}
            <rect x="612" y="16" width="168" height="32" rx="6" fill="#0F172A" fillOpacity="0.72" stroke="#38BDF8" strokeOpacity="0.4" />
            <text x="696" y="36" fill="#F8FAFC" fontSize="12" fontWeight="bold" textAnchor="middle">
              {activeRow.bridgeName} · {activeRow.pierCode}
            </text>

            {/* Bottom caption */}
            <rect x="16" y="308" width="768" height="28" rx="4" fill="#020617" fillOpacity="0.72" />
            <text x="28" y="326" fill="#E2E8F0" fontSize="12">
              [{activeRow.videoTimecode}] {activeRow.summary}
            </text>
            <text x="772" y="326" fill="#94A3B8" fontSize="10" textAnchor="end">
              SIMULATED FRAME · 仿真演示
            </text>
          </svg>
        </div>

        {/* Timeline Controls */}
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
                setCurrentSeconds(Math.round(ratio * TOTAL_VIDEO_SECONDS));
              }}
            >
              <div
                className="h-full rounded-full bg-sky-400 transition-all duration-150"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {/* Anchor dots */}
            {rows.map((row, idx) => {
              const leftPct = (row.videoSeconds / TOTAL_VIDEO_SECONDS) * 100;
              const active = idx === safeIndex;
              return (
                <button
                  key={row.id}
                  type="button"
                  title={`跳至 ${row.pierCode} ${row.orientation} (${row.videoTimecode})`}
                  onClick={() => jumpToRow(idx)}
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
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex h-7 items-center gap-1 rounded-md bg-sky-500 px-2.5 font-medium text-white transition-colors hover:bg-sky-400"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3 w-3" /> 暂停
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3 fill-current" /> 模拟播放
                  </>
                )}
              </button>
              <span className="font-mono-tabular text-slate-400">
                {formatSec(currentSeconds)} / {formatSec(TOTAL_VIDEO_SECONDS)}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safeIndex <= 0}
                onClick={() => jumpToRow(safeIndex - 1)}
                className="inline-flex h-7 items-center gap-0.5 rounded-md border border-white/15 px-2 text-slate-300 hover:bg-white/10 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> 上一点位
              </button>
              <button
                type="button"
                disabled={safeIndex >= rows.length - 1}
                onClick={() => jumpToRow(safeIndex + 1)}
                className="inline-flex h-7 items-center gap-0.5 rounded-md border border-white/15 px-2 text-slate-300 hover:bg-white/10 disabled:opacity-40"
              >
                下一点位 <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
