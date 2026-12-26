# ADR-005：Radix `Sheet` 内嵌 `ScrollArea` 无法滚动及 Portal 异步挂载导致定位失效

- **状态**：已采纳并修复
- **日期**：2026-12-26
- **阶段**：工作台 Bug 修复（原始物料溯源库、全量项目抽屉）

## 现象与根因
1. **抽屉打开后无法下滑**：在 `SourceMaterialsDrawer` 与 `AllProjectsDrawer` 中，点击打开后只能看到顶部内容，滚轮无法继续向下滚动。
   - **根因**：`flex-col` 布局的 `SheetContent` 未显式设置 `h-full overflow-hidden`，且子级 `<ScrollArea className="flex-1">` 缺少 `min-h-0`；同时 Radix `ScrollArea` 根元素自带 `overflow-hidden`，导致内部高度撑开超出视口后滚轮失效。
2. **点击原始项目记录无法精准跳转到对应文档**：
   - **根因一**：Radix `Sheet` 通过 `Portal` 异步挂载，打开首帧 `useEffect` 执行时目标 DOM 尚未完成挂载与滑入布局，`scrollIntoView` 未能触发滚动。
   - **根因二**：原先 `isHit` 仅按冒号/空格拆分首词做模糊匹配（例如 `贺旭`、`微信聊天记录`），导致多份物料同时命中、共用单个 `ref` 互相覆盖。

## 决策方案
1. **原生 Flex 安全滚动容器**：在 `SheetContent` 上固定 `h-full overflow-hidden`，`SheetHeader` / 底部栏加 `shrink-0`，滚动区域改用原生 `min-h-0 flex-1 overflow-y-auto`（同步修复 `SourceMaterialsDrawer` 与 `AllProjectsDrawer`）。
2. **ID 精准传递 + 综合评分匹配 + 快捷目录条**：
   - `MaterialsGapsTab` 点击原始记录时直接传入精确的 `mat.id`；
   - `SourceMaterialsDrawer` 内置 `findBestMatchedMaterialId`（ID/标题精确 → 标题包含 → 时间戳/引文/关键词评分），唯一选定 1 份目标物料，并提供顶部「快速跳转」目录条；
   - 每个卡片通过 `itemRefs.current[mat.id]` 独立存引用。
3. **等待 Portal 布局完成再滚动**：在 `useEffect` 中结合双 `requestAnimationFrame` 与 `120ms` 定时器，使用容器级 `scrollTo` 平滑定位目标卡片，并在清理函数中取消挂起的帧与定时器。

## 预防措施
后续所有在 `Sheet` / `Dialog` 抽屉内部承载长列表的组件，一律使用 `h-full overflow-hidden`（父） + `shrink-0`（头/尾） + `min-h-0 flex-1 overflow-y-auto`（滚动体），避免在 flex 抽屉内直接嵌套未设高度约束的 Radix `ScrollArea`。
