# ADR-002：切换 deepseek-flash 推理模型与服务端三层防刷限流策略

- **状态**：已采纳
- **日期**：2026-12-25
- **阶段**：Phase 3（AI 语义审校与后端路由接入）

## 背景与问题
1. 实测当前账号 `https://api.deepseek.com/models` 返回的模型为 **`deepseek-flash`（DeepSeek-V4.1-Flash）** 与 `deepseek-v4-pro`，并非旧文档默认写的 `deepseek-chat`。
2. 实测 `deepseek-flash` 支持 `response_format: { type: "json_object" }`，但属于带推理链模型，响应包含 `reasoning_content` 且 `reasoning_tokens` 会**计入 `max_tokens` 配额**（如 `ping` 探测请求即消耗了 `20` 个 `reasoning_tokens` + `6` 个输出 token）。若按普通非推理模型设置较小 `max_tokens`（如 `512`–`1024`），复杂审校 JSON 将在思考中途被截断导致解析失败。
3. 产品需直接托管服务端 `DEEPSEEK_API_KEY`，免除用户自填 Key 门槛，但必须防止公网访问时被高频恶意刷量消耗额度。

## 决策方案
1. **统一模型名与安全 Token 预算**：
   - 服务端 `src/lib/deepseek.ts` 默认使用 `process.env.DEEPSEEK_MODEL || "deepseek-flash"`；
   - 所有结构化 JSON 调用统一设定宽裕的 `max_tokens: 3072`–`4096`，配合 `safeParseJson` 自动剥离 Markdown 代码块残留，避免推理链挤占 JSON 正文。
2. **托管 Key + 移除前端 Key 透传**：
   - 全部 `/api/ai/*` 路由仅读取服务端 `process.env.DEEPSEEK_API_KEY`，忽略任何客户端请求头 Key；
   - 首页左下角弹窗升级为只读「AI 引擎与防刷额度」面板，仅展示服务状态与剩余调用配额。
3. **服务端三层防刷限流（`src/lib/rate-limit.ts`）**：
   - 单 IP 突发限流：30 秒内最多 `6` 次；
   - 单 IP 滑动窗口：10 分钟内最多 `25` 次（可通过 `AI_RATE_LIMIT_MAX_PER_WINDOW` 调整）；
   - 全站每日安全总量上限：北京时间每日最多 `300` 次（可通过 `AI_DAILY_MAX_CALLS` 调整）；
   - 输入体积上限保护：截断超长文本防 Token 轰炸。
   - 触发限流时返回 HTTP `429` 与友好提示，前端自动平滑降级到本地确定性规则引擎，保证交互不断流。

## 已知局限与后续改进
- 当前限流器基于 Node.js 进程内存（`globalThis`），适用于单实例演示与本地部署；后续若部署至多实例 Serverless 平台（如 Vercel），建议接入 Upstash Redis 等分布式限流存储。
