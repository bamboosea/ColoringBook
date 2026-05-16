# Coloring Page Phase 3 Productization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把当前“可演示、可导出结构化商品包”的工具推进到“更接近可直接上架的电子商品生产工具”。

**Architecture:** 继续沿用当前 `React + Vite + Node` 的本地工作台结构，不新增依赖，优先把真实页面资产贯通到预览、PDF、SVG、ZIP 四条链路；在此基础上补齐商品包说明文件、导出状态和验收流程。

**Tech Stack:** React, TypeScript, Vite, Vitest, Node.js FS/HTTP APIs, 本地任务存储、现有导出服务。

---

## 顺序执行原则

1. 先打通真实资产链路，再优化展示。
2. 先补导出内容，再补交互细节。
3. 每一步都跑对应测试，避免把“商品包可交付”这条主线搞松。

## 文件边界

- `server/services/lineArtPipeline.ts`：生成结果与页面资产落盘边界
- `server/routes/generate.ts`：生成完成后的任务回写
- `server/services/export/pdfExporter.ts`：可打印 PDF 排版与内容拼装
- `server/services/export/zipExporter.ts`：商品包目录与文件集合
- `server/services/export/manifestBuilder.ts`：导出清单声明
- `server/tests/exporter.test.ts`：导出链路回归
- `server/tests/e2e-flow.test.ts`：服务端主流程回归
- `src/components/task/ExportBundlePanel.tsx`：导出区状态展示
- `src/tests/task-detail.test.tsx`：任务详情页导出交互回归
- `docs/superpowers/specs/*.md`：阶段进展与风险记录

### Task 1: 接入真实页面资产并落盘

**Files:**
- Modify: `server/services/lineArtPipeline.ts`
- Modify: `server/routes/generate.ts`
- Modify: `server/types.ts`
- Modify: `server/tests/lineArtPipeline.test.ts`
- Modify: `server/tests/e2e-flow.test.ts`

- [ ] 让生成链路返回每页可复用的真实资产字段，而不只是一组页面标题和状态。
- [ ] 约定页面资产最小集合：页面 `id`、标题、预览图路径、线稿源路径或内容引用。
- [ ] 生成完成后把页面资产写回任务数据，确保导出链路不再只能依赖占位内容。
- [ ] 跑 `npm test -- server/tests/lineArtPipeline.test.ts server/tests/e2e-flow.test.ts`。

### Task 2: 用真实页面资产替换分页 SVG 占位内容

**Files:**
- Modify: `server/services/export/zipExporter.ts`
- Modify: `server/services/export/manifestBuilder.ts`
- Modify: `server/tests/exporter.test.ts`

- [ ] 优先读取任务页资产，生成真实 `pages/page-XX.svg`，只有缺失时才回退占位内容。
- [ ] 在 `manifest.json` 中标明真实页资产数量与缺失回退情况。
- [ ] 补测试：当任务存在真实页资产时，ZIP 中应包含对应 SVG 内容或文件名。
- [ ] 跑 `npm test -- server/tests/exporter.test.ts`。

### Task 3: 升级 PDF 为更像正式商品的打印稿

**Files:**
- Modify: `server/services/export/pdfExporter.ts`
- Modify: `server/tests/exporter.test.ts`

- [ ] 给 PDF 增加更正式的结构：封面页、内页、页码、基础打印说明。
- [ ] 内页优先使用真实页面资产信息，而不是纯文本占位说明。
- [ ] 保持无新依赖前提下，继续输出合法、可打开、可打印的 PDF。
- [ ] 补测试：页数、封面标题、页码标记、真实任务标题仍能稳定验证。
- [ ] 跑 `npm test -- server/tests/exporter.test.ts`。

### Task 4: 扩充可上架商品包内容

**Files:**
- Modify: `server/services/export/zipExporter.ts`
- Modify: `server/services/export/manifestBuilder.ts`
- Modify: `src/components/task/ExportBundlePanel.tsx`
- Modify: `src/tests/task-detail.test.tsx`

- [ ] 在现有 `README.txt`、平台说明文件基础上，补 `listing-notes.txt` 或 `preview/` 目录说明文件。
- [ ] 让前端导出区显示更完整的包内文件摘要、页资产数量、已打包状态。
- [ ] ZIP 导出后，如果可推断文件数，则在前端显示“已打包 N 个文件”。
- [ ] 跑 `npm test -- src/tests/task-detail.test.tsx server/tests/exporter.test.ts`。

### Task 5: 补强供应商设置与生成错误处理

**Files:**
- Modify: `src/components/home/ProviderSettingsDrawer.tsx`
- Modify: `server/services/provider.ts`
- Modify: `server/routes/generate.ts`
- Modify: `src/lib/api.ts`
- Modify: `src/tests/home-page.test.tsx`

- [ ] 为供应商设置补基础校验：空模型、空地址、明显错误地址格式。
- [ ] 为生成接口补失败态回写：任务状态、错误信息、前端提示。
- [ ] 不改动“任务只保存 `providerProfileId`”这一既定决策。
- [ ] 跑 `npm test -- src/tests/home-page.test.tsx server/tests/e2e-flow.test.ts`。

### Task 6: 做一轮端到端收口与文档更新

**Files:**
- Modify: `server/tests/e2e-flow.test.ts`
- Modify: `src/tests/task-detail.test.tsx`
- Modify: `docs/superpowers/specs/2026-05-15-涂色页商品生成器-design.md`
- Modify: `docs/superpowers/specs/2026-05-16-供应商档案设置-design.md`

- [ ] 把“新建任务 -> 生成 -> 导出 PDF -> 导出 ZIP”整理成一条稳定回归用例。
- [ ] 更新文档中的“已完成 / 未完成 / 风险”部分，和当前真实实现对齐。
- [ ] 跑全量验证：`npm test`、`npm run build:server`、`npm run build -- --emptyOutDir false`。

## 风险跟踪

- `API Key` 仍是本地明文存储：记录风险，暂不阻塞主线。
- 当前不新增依赖：PDF 与 ZIP 的实现复杂度要继续控制。
- 如果真实页资产格式不稳定，优先先统一资产模型，再做更深的 PDF 排版。

## 执行顺序

1. Task 1 真实页面资产落盘
2. Task 2 真实 SVG 导出
3. Task 3 正式化 PDF
4. Task 4 完整商品包
5. Task 5 供应商与错误处理
6. Task 6 收口验收

## Self-Review

- Spec coverage:
  - 真实导出内容：Task 1-4
  - 供应商与失败态补强：Task 5
  - 阶段收口与验证：Task 6
- Gaps:
  - 未覆盖云端部署、多用户协作、自动上架。
- Placeholder scan:
  - 已避免 TBD / TODO 式占位。
- Type consistency:
  - 继续围绕现有 `Task`、`PageAsset`、`ExportBundle`、`ProviderProfile` 模型推进。

## 执行交接

Plan complete and saved to `docs/superpowers/plans/2026-05-16-coloring-page-phase3-productization.md`. Two execution options:

**1. Subagent-Driven (recommended)** - 按任务切分实现与校验，适合这类跨前后端、带回归验证的链路。

**2. Inline Execution** - 继续在当前会话里按这个顺序直接推进。
