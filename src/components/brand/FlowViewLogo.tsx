import { cn } from "@/lib/utils";

interface FlowViewLogoProps {
  size?: "sm" | "md";
  className?: string;
}

/**
 * FlowView 专属几何品牌标：
 * 三层错落折射的透明视图卡片，寓意「一份物料 → 多视角安全隔离交付」，
 * 替代千篇一律的通用 AI 星星图标。
 */
export function FlowViewLogo({ size = "md", className }: FlowViewLogoProps) {
  const dim = size === "sm" ? "h-6 w-6 rounded-[7px]" : "h-8 w-8 rounded-[10px]";

  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br from-[#2563EB] via-[#4F46E5] to-[#6366F1] shadow-[0_4px_12px_-3px_rgba(79,70,229,0.45)] ring-1 ring-white/25 ring-inset",
        dim,
        className
      )}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 32 32"
        className={size === "sm" ? "h-4 w-4" : "h-[22px] w-[22px]"}
        fill="none"
      >
        {/* Back refracted plane (internal view) */}
        <path
          d="M11 6.5L23.5 9.2C24.4 9.4 25 10.2 25 11.1V20.5"
          stroke="#C7D2FE"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity="0.6"
        />
        {/* Middle refracted plane (partner view) */}
        <rect
          x="8.2"
          y="9.2"
          width="14.2"
          height="13.4"
          rx="2.6"
          fill="#E0E7FF"
          fillOpacity="0.32"
          stroke="#E0E7FF"
          strokeWidth="1.2"
          strokeOpacity="0.7"
        />
        {/* Front crisp plane (client white-label view) */}
        <rect
          x="5.8"
          y="12.2"
          width="14.2"
          height="13.3"
          rx="2.6"
          fill="#FFFFFF"
        />
        {/* Flowing prism line inside front view */}
        <path
          d="M9.2 17H16.6M9.2 20.6H14.1"
          stroke="#4F46E5"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
