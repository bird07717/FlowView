# ADR-003：Banner AI 生图服务 503 临时不可用记录

- **状态**：待观察 / 优雅降级
- **日期**：2026-12-25
- **阶段**：视觉精修（首页 Hero Banner）

## 背景与问题
调用内置 `image-generator`（`gemini-nano-banana-3`）生成深海蓝靛流体光带主视觉底图时，服务端返回：
```text
transport error (Unavailable, HTTP 503): No capacity available for model gemini-nano-banana-3 on the server: UNAVAILABLE (code 503)
```

## 决策方案
1. 暂不向 `src/components/home/WorkspaceBanner.tsx` 写入不存在的图片路径，避免出现破图或 404 控制台报错；
2. 保留 `public/images/hero-banner-bg.png` 的无痛接入槽位，若生图服务恢复可一键替换上线；
3. 当前采用高分辨率多层 SVG/CSS 深海蓝靛流体光带 + 细腻声呐等深线纹理作为等效视觉呈现，并完整保留右侧玻璃态「一稿三视」动态结构卡。
