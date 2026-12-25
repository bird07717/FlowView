# ADR-001：非空目录脚手架初始化与 npm 包名限制

- **状态**：已采纳
- **日期**：2026-12-25
- **阶段**：Phase 0（工程初始化）

## 背景与问题
1. 工作区 `F:\FlowView` 已包含 `.git`、`LICENSE` 与 `Documents/` 目录，直接执行 `create-next-app .` 会因非空目录拒绝初始化。
2. 尝试使用临时目录 `_next_tmp` 执行 `npx create-next-app@15.5.31 _next_tmp` 时报错：
   ```text
   Could not create a project called "_next_tmp" because of npm naming restrictions:
       * name cannot start with an underscore
   ```

## 决策方案
1. 改用符合 npm 命名规范的临时目录 `flowview-tmp` 执行 `create-next-app@15.5.31`。
2. 完成后将除 `.git` 外的所有脚手架文件移至 `F:\FlowView` 根目录，删除 `flowview-tmp`，并将 `package.json` 的 `"name"` 字段调整为 `"flowview"`。
3. 同时补全 `.gitignore`，加入 `Documents/*.docx` 与 `.env.local`，避免原始比赛二进制文档与密钥被误提交。

## 预防措施
后续在自动化脚本或子项目脚手架初始化时，临时目录名统一使用小写字母与短横线（如 `flowview-tmp`），禁止以下划线或大写字母开头。
