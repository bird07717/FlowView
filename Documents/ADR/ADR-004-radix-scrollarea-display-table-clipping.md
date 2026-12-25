# ADR-004：Radix ScrollArea 内部 `display: table` 导致 Flex 子项横向撑破截断

- **状态**：已采纳并修复
- **日期**：2026-12-25
- **阶段**：UI 细节修复（首页左侧导出历史边栏）

## 现象与根因
左侧「导出与复制历史」边栏中，长标题条目（如「湾屿理工近岸水下观测移动实验平台」）把右侧时间戳（`昨天 16:45`）和「重下 / 再复制」图标按钮直接挤出了可视区域并被截断。

**根本原因**：Radix UI 的 `ScrollAreaPrimitive.Viewport` 会在内部自动渲染一个带内联样式 `style="min-width: 100%; display: table;"` 的包裹 `<div>`。在 `display: table` 布局下，表格列宽会被内部长单行文本撑大，导致子元素上的 `flex-1`、`min-w-0`、`truncate` 全部失效。

## 决策方案
1. **全局根治** [scroll-area.tsx](file:///f:/FlowView/src/components/ui/scroll-area.tsx) 与 [globals.css](file:///f:/FlowView/src/app/globals.css)：通过 `[data-slot="scroll-area-viewport"] > div { display: block !important; width: 100% !important; min-width: 0 !important; }` 彻底覆盖 Radix 内联样式，一并避免 `AllProjectsDrawer`、`SourceMaterialsDrawer` 等处出现同样截断问题。
2. **双保险加固** [ExportHistorySidebar.tsx](file:///f:/FlowView/src/components/home/ExportHistorySidebar.tsx)：
   - 桌面宽度微调至 `lg:w-[280px]`，列表滚动区改用原生 `min-h-0 flex-1 overflow-y-auto overflow-x-hidden`；
   - 确保条目标题与版本名容器严格设置 `min-w-0 flex-1 truncate`，右侧时间与单操作按钮严格 `shrink-0`。

## 预防措施
后续在包含 `truncate` 或弹性左右对齐的列表容器中使用 Radix `ScrollArea` 时，保持上述全局规则生效。
