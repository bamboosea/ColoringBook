# 涂色页商品生成器第二阶段 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把当前“可演示的本地前端原型”推进为“能真实创建任务、生成资产、整理商品文案、导出 PDF/ZIP 的本地生产工具”。

**Architecture:** 保留现有 Vite + React 前端工作台，新增一个本地 Node 服务层，负责文件上传、任务执行、图像供应商调用、线稿清洗、PDF/ZIP 导出。前端继续作为任务工作台，所有真实执行都通过本地 API 和任务存储层完成。

**Tech Stack:** Vite, React, TypeScript, React Router, Vitest, Testing Library, Node.js HTTP/FS APIs, 本地任务服务层

---

## 范围声明

本计划覆盖第二阶段的“真实功能落地”：

- 完整任务配置
- 本地任务状态流转
- 前端四大工作区的真实数据联动
- 图像供应商抽象层
- 双生成流程骨架
- 可打印 PDF 与完整商品 ZIP 导出

本计划不覆盖：

- 云端部署
- 多用户协作
- 平台自动上架
- 大规模队列系统

## 约束与前置说明

- 当前仓库工作约定是“无明确请求不新增依赖”。本阶段如果需要 `pdf-lib`、`jszip`、图像处理库或上传解析库，先在实施开始时列出依赖清单并单独确认，再执行安装。
- 当前目录不是 Git 仓库，因此计划中的 commit 步骤在本地执行时可能需要跳过；实现阶段仍按任务边界推进。
- 生成供应商先做抽象层 + 一个默认实现，不在第二阶段一次性做多家接入。

## 文件结构

- `src/types/task.ts`：扩展任务、页面、导出、生成请求与执行状态模型
- `src/lib/taskStore.ts`：前端任务订阅、刷新、保存与 API 同步边界
- `src/lib/api.ts`：前端调用本地服务的 fetch 包装
- `src/lib/taskFactory.ts`：根据完整表单生成真实任务草稿
- `src/components/home/NewTaskDrawer.tsx`：完整任务配置表单
- `src/components/task/PageLibraryPanel.tsx`：页面库真实操作
- `src/components/task/CoverPreviewPanel.tsx`：封面与预览真实状态读取
- `src/components/task/ProductCopyPanel.tsx`：商品文案真实编辑保存
- `src/components/task/ExportBundlePanel.tsx`：真实导出状态与执行入口
- `src/tests/*.tsx`：前端交互与状态联动测试
- `server/index.ts`：本地服务启动入口
- `server/router.ts`：API 路由分发
- `server/types.ts`：服务端任务与请求类型
- `server/store/taskRepository.ts`：任务文件读写
- `server/store/fileLayout.ts`：任务目录结构与路径规则
- `server/routes/tasks.ts`：任务 CRUD、状态读取
- `server/routes/generate.ts`：触发生成与单页重跑
- `server/routes/export.ts`：导出 PDF / ZIP
- `server/services/provider.ts`：图像供应商接口
- `server/services/defaultProvider.ts`：默认供应商实现
- `server/services/styleNormalizer.ts`：提示词、风格词、参考图归一
- `server/services/lineArtPipeline.ts`：双生成流程编排
- `server/services/export/pdfExporter.ts`：PDF 导出
- `server/services/export/zipExporter.ts`：ZIP 导出
- `server/services/export/manifestBuilder.ts`：商品包清单与目录构建
- `server/tests/*.test.ts`：服务端单元/流程测试

### Task 1: 扩展任务模型与前端任务存储边界

**Files:**
- Modify: `src/types/task.ts`
- Modify: `src/lib/taskFactory.ts`
- Modify: `src/lib/taskStore.ts`
- Create: `src/lib/api.ts`
- Modify: `src/tests/storage.test.ts`
- Modify: `src/tests/task-selectors.test.ts`

- [ ] **Step 1: 先写模型与任务状态失败测试**

```ts
import { createTaskDraft } from "../lib/taskFactory";

test("完整任务草稿包含平台、风格、流程与导出配置", () => {
  const task = createTaskDraft({
    theme: "春日兔子花园",
    prompt: "儿童向粗线条",
    audience: "children",
    difficulty: "easy",
    pageCount: 12,
    platforms: ["etsy", "gumroad"],
    styleKeywords: ["cut paper", "bold outline"],
    generationMode: "direct-line"
  });

  expect(task.generation.mode).toBe("direct-line");
  expect(task.style.keywords).toEqual(["cut paper", "bold outline"]);
  expect(task.exportBundle.pdfReady).toBe(false);
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- storage.test.ts task-selectors.test.ts`

Expected: FAIL，提示新字段或新结构不存在。

- [ ] **Step 3: 扩展前端领域模型**

```ts
export interface TaskStyleInput {
  keywords: string[];
  referenceImages: string[];
}

export interface TaskGenerationConfig {
  mode: "direct-line" | "reference-to-line";
  provider: "default";
  status: "idle" | "queued" | "running" | "failed" | "completed";
}

export interface ExportBundle {
  imagePackReady: boolean;
  pdfReady: boolean;
  zipReady: boolean;
  previewCount: number;
  pdfPath?: string;
  zipPath?: string;
}
```

- [ ] **Step 4: 改造任务工厂与前端任务源**

```ts
export function createTaskDraft(input: CreateTaskDraftInput): Task {
  return {
    id: `task-${Date.now()}`,
    name: `${input.theme}涂色商品包`,
    prompt: input.prompt,
    theme: input.theme,
    audience: input.audience,
    difficulty: input.difficulty,
    pageCount: input.pageCount,
    platforms: input.platforms,
    style: {
      keywords: input.styleKeywords,
      referenceImages: []
    },
    generation: {
      mode: input.generationMode,
      provider: "default",
      status: "idle"
    },
    ...
  };
}
```

```ts
export async function fetchTasks() {
  const response = await fetch("/api/tasks");
  return (await response.json()) as Task[];
}
```

- [ ] **Step 5: 运行测试确认通过**

Run: `npm test -- storage.test.ts task-selectors.test.ts`

Expected: PASS

- [ ] **Step 6: 提交当前批次**

```bash
git add src/types/task.ts src/lib/taskFactory.ts src/lib/taskStore.ts src/lib/api.ts src/tests/storage.test.ts src/tests/task-selectors.test.ts
git commit -m "扩展任务模型与前端任务存储边界"
```

### Task 2: 补全首页任务创建表单与任务创建链路

**Files:**
- Modify: `src/components/home/NewTaskDrawer.tsx`
- Modify: `src/components/home/HomePage.tsx`
- Modify: `src/tests/home-page.test.tsx`
- Modify: `src/tests/new-task-drawer.test.tsx`

- [ ] **Step 1: 先写完整表单失败测试**

```tsx
test("新建任务抽屉展示平台、页数、风格词和生成流程字段", async () => {
  const user = userEvent.setup();
  renderHomePage();

  await user.click(screen.getByRole("button", { name: "打开贴纸收纳盒" }));

  expect(screen.getByLabelText("目标平台")).toBeInTheDocument();
  expect(screen.getByLabelText("页数")).toBeInTheDocument();
  expect(screen.getByLabelText("风格关键词")).toBeInTheDocument();
  expect(screen.getByLabelText("生成流程")).toBeInTheDocument();
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- home-page.test.tsx new-task-drawer.test.tsx`

Expected: FAIL，提示新字段缺失。

- [ ] **Step 3: 扩展抽屉表单结构**

```tsx
<label>
  目标平台
  <select aria-label="目标平台" name="platforms" multiple>
    <option value="etsy">Etsy</option>
    <option value="gumroad">Gumroad</option>
  </select>
</label>
<label>
  页数
  <input aria-label="页数" type="number" name="pageCount" min={1} />
</label>
<label>
  风格关键词
  <textarea aria-label="风格关键词" name="styleKeywords" />
</label>
<label>
  生成流程
  <select aria-label="生成流程" name="generationMode">
    <option value="direct-line">直接线稿</option>
    <option value="reference-to-line">参考图转线稿</option>
  </select>
</label>
```

- [ ] **Step 4: 让提交真实落到完整任务草稿**

```tsx
const nextTask = createTaskDraft({
  prompt: input.prompt,
  theme: input.theme,
  audience: input.audience,
  difficulty: input.difficulty,
  pageCount: input.pageCount,
  platforms: input.platforms,
  styleKeywords: input.styleKeywords,
  generationMode: input.generationMode
});
```

- [ ] **Step 5: 运行测试确认通过**

Run: `npm test -- home-page.test.tsx new-task-drawer.test.tsx`

Expected: PASS

- [ ] **Step 6: 提交当前批次**

```bash
git add src/components/home/HomePage.tsx src/components/home/NewTaskDrawer.tsx src/tests/home-page.test.tsx src/tests/new-task-drawer.test.tsx
git commit -m "补全首页任务创建表单与创建链路"
```

### Task 3: 搭建本地 Node 服务骨架与任务仓储

**Files:**
- Create: `server/index.ts`
- Create: `server/router.ts`
- Create: `server/types.ts`
- Create: `server/store/taskRepository.ts`
- Create: `server/store/fileLayout.ts`
- Create: `server/routes/tasks.ts`
- Create: `server/tests/taskRepository.test.ts`
- Modify: `package.json`

- [ ] **Step 1: 先写服务端仓储失败测试**

```ts
import { createTaskRepository } from "../store/taskRepository";

test("仓储可写入并读取任务文件", async () => {
  const repo = createTaskRepository("tmp/tasks");
  await repo.save({ id: "task-1", name: "春日兔子花园" });
  const task = await repo.load("task-1");

  expect(task?.name).toBe("春日兔子花园");
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- server/tests/taskRepository.test.ts`

Expected: FAIL，提示仓储实现不存在。

- [ ] **Step 3: 新建本地服务入口与路由分发**

```ts
import http from "node:http";
import { createRouter } from "./router";

const router = createRouter();
const server = http.createServer(router);

server.listen(8787, "127.0.0.1");
```

- [ ] **Step 4: 实现任务仓储与文件布局**

```ts
export function createTaskRepository(baseDir: string) {
  return {
    async save(task: TaskRecord) {
      await fs.mkdir(baseDir, { recursive: true });
      await fs.writeFile(path.join(baseDir, `${task.id}.json`), JSON.stringify(task, null, 2));
    },
    async load(id: string) {
      const file = path.join(baseDir, `${id}.json`);
      const raw = await fs.readFile(file, "utf8");
      return JSON.parse(raw) as TaskRecord;
    }
  };
}
```

- [ ] **Step 5: 运行测试确认通过**

Run: `npm test -- server/tests/taskRepository.test.ts`

Expected: PASS

- [ ] **Step 6: 提交当前批次**

```bash
git add package.json server
git commit -m "搭建本地任务服务与仓储骨架"
```

### Task 4: 实现任务 API 与前端任务源接线

**Files:**
- Create: `server/routes/tasks.ts`
- Modify: `server/router.ts`
- Modify: `src/lib/api.ts`
- Modify: `src/lib/taskStore.ts`
- Modify: `src/tests/home-page.test.tsx`
- Create: `server/tests/tasksRoute.test.ts`

- [ ] **Step 1: 先写任务 API 失败测试**

```ts
test("GET /api/tasks 返回任务列表", async () => {
  const response = await request(server).get("/api/tasks");
  expect(response.status).toBe(200);
  expect(Array.isArray(response.body)).toBe(true);
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- server/tests/tasksRoute.test.ts`

Expected: FAIL

- [ ] **Step 3: 实现任务列表与任务详情 API**

```ts
if (req.method === "GET" && req.url === "/api/tasks") {
  const tasks = await repo.list();
  return json(res, 200, tasks);
}

if (req.method === "POST" && req.url === "/api/tasks") {
  const body = await readJson(req);
  await repo.save(body);
  return json(res, 201, body);
}
```

- [ ] **Step 4: 前端任务源改走 API**

```ts
export async function createTask(task: Task) {
  const response = await fetch("/api/tasks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(task)
  });
  return (await response.json()) as Task;
}
```

- [ ] **Step 5: 运行测试确认通过**

Run: `npm test -- server/tests/tasksRoute.test.ts home-page.test.tsx`

Expected: PASS

- [ ] **Step 6: 提交当前批次**

```bash
git add server/routes/tasks.ts server/router.ts src/lib/api.ts src/lib/taskStore.ts src/tests/home-page.test.tsx server/tests/tasksRoute.test.ts
git commit -m "实现任务 API 与前端任务源接线"
```

### Task 5: 实现页面库真实状态更新与单页操作

**Files:**
- Modify: `src/components/task/PageLibraryPanel.tsx`
- Modify: `src/components/task/PageAssetCard.tsx`
- Modify: `src/lib/taskStore.ts`
- Modify: `server/routes/tasks.ts`
- Modify: `src/tests/task-detail.test.tsx`

- [ ] **Step 1: 先写单页保留/删除失败测试**

```tsx
test("点击删除后页面卡片状态更新", async () => {
  const user = userEvent.setup();
  renderTaskRoute();

  await user.click(screen.getByRole("button", { name: "删除 花园秋千" }));

  expect(screen.getByText("已删除")).toBeInTheDocument();
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- task-detail.test.tsx`

Expected: FAIL

- [ ] **Step 3: 给页面卡片接真实回调**

```tsx
<PageAssetCard
  asset={asset}
  onRemove={() => updatePageStatus(asset.id, "removed")}
  onKeep={() => updatePageStatus(asset.id, "kept")}
  onRerun={() => updatePageStatus(asset.id, "rerun")}
/>
```

- [ ] **Step 4: 持久化任务页面状态**

```ts
const nextTask = {
  ...task,
  pages: task.pages.map((page) =>
    page.id === pageId ? { ...page, status } : page
  )
};
await repo.save(nextTask);
```

- [ ] **Step 5: 运行测试确认通过**

Run: `npm test -- task-detail.test.tsx`

Expected: PASS

- [ ] **Step 6: 提交当前批次**

```bash
git add src/components/task/PageLibraryPanel.tsx src/components/task/PageAssetCard.tsx src/lib/taskStore.ts server/routes/tasks.ts src/tests/task-detail.test.tsx
git commit -m "实现页面库真实状态更新与单页操作"
```

### Task 6: 实现商品文案真实编辑与保存

**Files:**
- Modify: `src/components/task/ProductCopyPanel.tsx`
- Modify: `src/components/task/CopyFieldCard.tsx`
- Modify: `src/lib/taskStore.ts`
- Modify: `server/routes/tasks.ts`
- Modify: `src/tests/task-detail.test.tsx`

- [ ] **Step 1: 先写文案编辑保存失败测试**

```tsx
test("编辑商品标题后重新渲染仍保留修改", async () => {
  const user = userEvent.setup();
  renderTaskRoute();

  await user.click(screen.getByRole("tab", { name: "商品文案" }));
  await user.clear(screen.getByLabelText("商品标题"));
  await user.type(screen.getByLabelText("商品标题"), "春日兔子花园 Printable Bundle");

  expect(screen.getByDisplayValue("春日兔子花园 Printable Bundle")).toBeInTheDocument();
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- task-detail.test.tsx`

Expected: FAIL

- [ ] **Step 3: 接入受控文案字段**

```tsx
<input
  aria-label="商品标题"
  value={task.copy.title}
  onChange={(event) => updateCopy({ title: event.target.value })}
/>
```

- [ ] **Step 4: 保存文案到任务仓储**

```ts
await updateTask(task.id, {
  copy: {
    ...task.copy,
    ...patch
  }
});
```

- [ ] **Step 5: 运行测试确认通过**

Run: `npm test -- task-detail.test.tsx`

Expected: PASS

- [ ] **Step 6: 提交当前批次**

```bash
git add src/components/task/ProductCopyPanel.tsx src/components/task/CopyFieldCard.tsx src/lib/taskStore.ts server/routes/tasks.ts src/tests/task-detail.test.tsx
git commit -m "实现商品文案真实编辑与保存"
```

### Task 7: 搭建图像供应商抽象与风格归一服务

**Files:**
- Create: `server/services/provider.ts`
- Create: `server/services/defaultProvider.ts`
- Create: `server/services/styleNormalizer.ts`
- Create: `server/tests/styleNormalizer.test.ts`

- [ ] **Step 1: 先写风格归一失败测试**

```ts
test("系统提示词、主题与风格词合并为统一生成提示", () => {
  const result = normalizeStyleInput({
    prompt: "儿童向粗线条",
    theme: "春日兔子花园",
    styleKeywords: ["cut paper", "simple outline"]
  });

  expect(result.combinedPrompt).toContain("春日兔子花园");
  expect(result.combinedPrompt).toContain("simple outline");
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- server/tests/styleNormalizer.test.ts`

Expected: FAIL

- [ ] **Step 3: 定义供应商接口与默认实现**

```ts
export interface ImageProvider {
  generateLineArt(input: ProviderPrompt): Promise<ProviderImageResult[]>;
  generateReference(input: ProviderPrompt): Promise<ProviderImageResult[]>;
}
```

- [ ] **Step 4: 实现风格归一服务**

```ts
export function normalizeStyleInput(input: NormalizeStyleInput) {
  return {
    combinedPrompt: [
      input.prompt,
      input.theme,
      ...input.styleKeywords
    ].filter(Boolean).join("，")
  };
}
```

- [ ] **Step 5: 运行测试确认通过**

Run: `npm test -- server/tests/styleNormalizer.test.ts`

Expected: PASS

- [ ] **Step 6: 提交当前批次**

```bash
git add server/services/provider.ts server/services/defaultProvider.ts server/services/styleNormalizer.ts server/tests/styleNormalizer.test.ts
git commit -m "搭建图像供应商抽象与风格归一服务"
```

### Task 8: 实现双生成流程骨架与单页重跑 API

**Files:**
- Create: `server/services/lineArtPipeline.ts`
- Create: `server/routes/generate.ts`
- Modify: `server/router.ts`
- Modify: `src/lib/api.ts`
- Modify: `src/components/task/PageLibraryPanel.tsx`
- Create: `server/tests/lineArtPipeline.test.ts`

- [ ] **Step 1: 先写流程编排失败测试**

```ts
test("direct-line 模式调用线稿生成分支", async () => {
  const provider = createMockProvider();
  await runLineArtPipeline({ mode: "direct-line" }, provider);

  expect(provider.generateLineArt).toHaveBeenCalled();
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- server/tests/lineArtPipeline.test.ts`

Expected: FAIL

- [ ] **Step 3: 实现双流程编排**

```ts
if (task.generation.mode === "direct-line") {
  return provider.generateLineArt(prompt);
}

const reference = await provider.generateReference(prompt);
return convertReferenceToLineArt(reference);
```

- [ ] **Step 4: 暴露“整任务生成 / 单页重跑” API**

```ts
POST /api/tasks/:taskId/generate
POST /api/tasks/:taskId/pages/:pageId/rerun
```

- [ ] **Step 5: 运行测试确认通过**

Run: `npm test -- server/tests/lineArtPipeline.test.ts`

Expected: PASS

- [ ] **Step 6: 提交当前批次**

```bash
git add server/services/lineArtPipeline.ts server/routes/generate.ts server/router.ts src/lib/api.ts src/components/task/PageLibraryPanel.tsx server/tests/lineArtPipeline.test.ts
git commit -m "实现双生成流程骨架与单页重跑 API"
```

### Task 9: 实现 PDF/ZIP 导出与导出工作区真实状态

**Files:**
- Create: `server/services/export/pdfExporter.ts`
- Create: `server/services/export/zipExporter.ts`
- Create: `server/services/export/manifestBuilder.ts`
- Create: `server/routes/export.ts`
- Modify: `server/router.ts`
- Modify: `src/components/task/ExportBundlePanel.tsx`
- Modify: `src/components/task/ExportChecklistCard.tsx`
- Modify: `src/lib/api.ts`
- Create: `server/tests/exporter.test.ts`

- [ ] **Step 1: 先写导出失败测试**

```ts
test("导出 PDF 后任务记录 pdfReady=true", async () => {
  const result = await exportPdf(task);
  expect(result.pdfReady).toBe(true);
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- server/tests/exporter.test.ts`

Expected: FAIL

- [ ] **Step 3: 实现导出服务骨架**

```ts
export async function exportPdf(task: TaskRecord) {
  const filePath = path.join(taskDir, "printable.pdf");
  ...
  return { pdfReady: true, pdfPath: filePath };
}
```

```ts
export async function exportZip(task: TaskRecord) {
  const filePath = path.join(taskDir, "product-bundle.zip");
  ...
  return { zipReady: true, zipPath: filePath };
}
```

- [ ] **Step 4: 前端导出工作区接状态与按钮**

```tsx
<button type="button" onClick={() => runExport("pdf")}>导出 PDF</button>
<button type="button" onClick={() => runExport("zip")}>导出 ZIP</button>
```

- [ ] **Step 5: 运行测试确认通过**

Run: `npm test -- server/tests/exporter.test.ts task-detail.test.tsx`

Expected: PASS

- [ ] **Step 6: 提交当前批次**

```bash
git add server/services/export server/routes/export.ts server/router.ts src/components/task/ExportBundlePanel.tsx src/components/task/ExportChecklistCard.tsx src/lib/api.ts server/tests/exporter.test.ts
git commit -m "实现 PDF 与 ZIP 导出链路"
```

### Task 10: 端到端回归与第二阶段收口

**Files:**
- Modify: `src/tests/home-page.test.tsx`
- Modify: `src/tests/task-detail.test.tsx`
- Create: `server/tests/e2e-flow.test.ts`
- Modify: `docs/superpowers/specs/2026-05-15-涂色页商品生成器-design.md`

- [ ] **Step 1: 先写端到端失败测试**

```ts
test("创建任务 -> 进入详情页 -> 编辑文案 -> 导出 PDF 完整通过", async () => {
  ...
  expect(result.exportBundle.pdfReady).toBe(true);
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- server/tests/e2e-flow.test.ts`

Expected: FAIL

- [ ] **Step 3: 补齐跨层回归测试**

```tsx
test("首页创建的新任务可以进入详情页并编辑文案", async () => {
  ...
});
```

- [ ] **Step 4: 更新设计文档中的已实现与未实现项**

```md
## 第二阶段实现状态
- 已完成：...
- 未完成：...
```

- [ ] **Step 5: 跑完整验证**

Run: `npm test`

Expected: 全部 PASS

Run: `npm run build`

Expected: PASS

- [ ] **Step 6: 提交当前批次**

```bash
git add src/tests server/tests docs/superpowers/specs/2026-05-15-涂色页商品生成器-design.md
git commit -m "完成第二阶段端到端回归与文档收口"
```

## Self-Review

- Spec coverage:
  - 完整任务配置：Task 1 + Task 2
  - 本地任务服务层：Task 3 + Task 4
  - 页面库真实操作：Task 5
  - 商品文案真实编辑：Task 6
  - 供应商抽象与风格归一：Task 7
  - 双生成流程与单页重跑：Task 8
  - PDF / ZIP 导出：Task 9
  - 端到端回归：Task 10
- Gaps:
  - 参考图上传的真实文件处理在本计划中只铺服务骨架，若要做图像预处理，需要第三阶段继续细化。
  - 平台自动上架仍不在范围内。
- Placeholder scan:
  - 已避免 `TODO`、`TBD`、`稍后补` 这类占位词。
  - 每个任务都给了明确文件路径、命令和核心实现骨架。
- Type consistency:
  - `Task`、`TaskGenerationConfig`、`TaskStyleInput`、`ExportBundle` 作为第二阶段统一模型，前后端都围绕它们展开。

## 执行交接

Plan complete and saved to `docs/superpowers/plans/2026-05-16-coloring-page-phase2-runtime.md`. Two execution options:

**1. Subagent-Driven (recommended)** - 我按任务逐个派发新子代理实现，每个任务之间做 review，适合这种跨前后端的长链路工作。

**2. Inline Execution** - 我在当前会话里直接按这份计划分批实现。

Which approach?
