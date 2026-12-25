# ADR-003：Banner AI 生图服务 503 临时不可用记录

- **状态**：已解决（已接入用户提供的高清 Banner 底图）
- **日期**：2026-12-25
- **阶段**：视觉精修（首页 Hero Banner）

## 背景与问题
调用内置 `image-generator`（`gemini-nano-banana-3`）生成深海蓝靛流体光带主视觉底图时，服务端返回：
```text
transport error (Unavailable, HTTP 503): No capacity available for model gemini-nano-banana-3 on the server: UNAVAILABLE (code 503)
```

## 决策方案
1. 暂不向 `src/components/home/WorkspaceBanner.tsx` 写入不存在的图片路径，避免出现破图或 404 控制台报错；
2. 先以多层深海蓝靛流体光带 + 声呐等深线 SVG 主视觉等效过渡；
3. **最终更新**：用户自行生成并提供高清深海青蓝波纹底图，已保存至 `public/images/hero-banner-bg.jpg` 并正式接入 `WorkspaceBanner.tsx`，同步精简 Banner 左侧文字密度、调轻左侧压暗遮罩与右侧玻璃态卡片透明度，与左侧边栏 Logo 色系保持深海蓝靛统一。
