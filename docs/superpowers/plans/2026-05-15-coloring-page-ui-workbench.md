# 涂色页商品生成器前端工作台 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个可运行的本地 Web 前端工作台原型，完整覆盖首页、新建任务、任务详情四大工作区，并用本地假数据跑通“创建任务 -> 浏览页面 -> 选择封面与预览 -> 编辑文案 -> 检查导出”的交互链路。

**Architecture:** 采用 Vite + React + TypeScript 的单仓前端应用，先实现高保真 UI、任务状态模型和本地持久化，不接真实生成供应商。界面遵循“重拼贴儿童手工桌面”设计稿：首页承担世界观和任务入口，任务详情页采用顶部摘要 + 标签工作区结构，所有业务数据先由本地 mock 与 localStorage 驱动。

**Tech Stack:** Vite, React, TypeScript, React Router, CSS Modules, Vitest, Testing Library

---

## 范围声明

本计划只覆盖第一阶段前端 UI 工作台，不包含以下能力：

- 真实图像生成调用
- 真实线稿清洗流水线
- 真实 PDF / ZIP 导出
- 真实供应商接口抽象实现

这些能力应在下一份后端/流水线计划中单独展开。本计划的完成标准是：UI、状态流转、假数据、交互行为、测试和本地运行链路完整可演示。

## 文件结构

- `package.json`：项目脚本与依赖
- `tsconfig.json`：TypeScript 配置
- `vite.config.ts`：Vite 与 Vitest 配置
- `index.html`：应用挂载入口
- `src/main.tsx`：React 启动入口
- `src/app/App.tsx`：应用根组件
- `src/app/router.tsx`：首页与任务详情路由
- `src/styles/reset.css`：基础 reset
- `src/styles/theme.css`：全局主题变量与基础背景
- `src/styles/layout.css`：全局布局工具类
- `src/types/task.ts`：Task / PageAsset / ProductCopy / ExportBundle 类型
- `src/data/mockTasks.ts`：初始任务假数据
- `src/lib/storage.ts`：localStorage 读写
- `src/lib/taskFactory.ts`：创建任务草稿与默认内容
- `src/lib/taskSelectors.ts`：任务视图层派生字段
- `src/components/common/StickerButton.tsx`：贴纸主按钮
- `src/components/common/PaperCard.tsx`：彩纸卡片容器
- `src/components/common/StatusSticker.tsx`：状态圆贴
- `src/components/common/SectionTitle.tsx`：区块标题
- `src/components/common/EmptyState.tsx`：空状态提示
- `src/components/home/HomePage.tsx`：首页容器
- `src/components/home/NewTaskBox.tsx`：贴纸收纳盒入口
- `src/components/home/NewTaskDrawer.tsx`：新建任务抽屉
- `src/components/home/RecentTaskBoard.tsx`：最近任务区
- `src/components/home/RecentTaskCard.tsx`：任务卡
- `src/components/task/TaskDetailPage.tsx`：任务详情页容器
- `src/components/task/TaskSummaryCard.tsx`：顶部摘要卡
- `src/components/task/TaskTabs.tsx`：标签切换
- `src/components/task/PageLibraryPanel.tsx`：页面库
- `src/components/task/PageAssetCard.tsx`：单页作品卡
- `src/components/task/CoverPreviewPanel.tsx`：封面与预览
- `src/components/task/ProductCopyPanel.tsx`：商品文案
- `src/components/task/CopyFieldCard.tsx`：文案字段卡
- `src/components/task/ExportBundlePanel.tsx`：导出包
- `src/components/task/ExportChecklistCard.tsx`：导出检查清单
- `src/tests/home-page.test.tsx`：首页与入口测试
- `src/tests/new-task-drawer.test.tsx`：新建任务抽屉测试
- `src/tests/task-detail.test.tsx`：任务详情四大工作区测试
- `src/tests/storage.test.ts`：本地存储与建任务测试
- `src/tests/task-selectors.test.ts`：派生数据测试

### Task 1: 建立前端脚手架与测试底座

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `index.html`
- Create: `src/main.tsx`
- Create: `src/app/App.tsx`
- Create: `src/app/router.tsx`
- Create: `src/styles/reset.css`
- Create: `src/styles/theme.css`
- Create: `src/styles/layout.css`
- Test: `src/tests/home-page.test.tsx`

- [ ] **Step 1: 先写首页入口的失败测试**

```tsx
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { App } from "../app/App";

test("首页展示主标题和新建任务入口", () => {
  render(
    <MemoryRouter initialEntries={["/"]}>
      <App />
    </MemoryRouter>
  );

  expect(screen.getByText("今天来做新的涂色商品包")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "打开贴纸收纳盒" })).toBeInTheDocument();
});
```

- [ ] **Step 2: 运行测试确认当前失败**

Run: `npm test -- home-page.test.tsx`

Expected: FAIL，提示找不到 `App`、路由配置或测试环境未初始化。

- [ ] **Step 3: 写最小可运行脚手架**

```json
{
  "name": "coloring-page-workbench",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "react-router-dom": "^7.0.0"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.6.3",
    "@testing-library/react": "^16.3.0",
    "@testing-library/user-event": "^14.6.1",
    "@types/react": "^19.0.10",
    "@types/react-dom": "^19.0.4",
    "@vitejs/plugin-react": "^4.4.1",
    "jsdom": "^26.0.0",
    "typescript": "^5.8.3",
    "vite": "^6.3.5",
    "vitest": "^3.1.4"
  }
}
```

```tsx
// src/app/App.tsx
import { RouterProvider } from "react-router-dom";
import { router } from "./router";

export function App() {
  return <RouterProvider router={router} />;
}
```

```tsx
// src/app/router.tsx
import { createBrowserRouter } from "react-router-dom";

function HomeStub() {
  return (
    <main>
      <h1>今天来做新的涂色商品包</h1>
      <button type="button">打开贴纸收纳盒</button>
    </main>
  );
}

export const router = createBrowserRouter([{ path: "/", element: <HomeStub /> }]);
```

- [ ] **Step 4: 接入应用入口与基础样式**

```tsx
// src/main.tsx
import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./app/App";
import "./styles/reset.css";
import "./styles/theme.css";
import "./styles/layout.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

```css
/* src/styles/theme.css */
:root {
  --bg: #fff7ed;
  --paper: #fffdf8;
  --paper-2: #fff3c9;
  --ink: #5f4225;
  --muted: #8b6a49;
  --yellow: #ffd968;
  --pink: #ffc3d7;
  --blue: #cae4ff;
  --green: #d9f2cf;
  --line: #ebd1ab;
  --shadow: 0 18px 40px rgba(179, 130, 70, 0.14);
}

body {
  margin: 0;
  min-width: 320px;
  color: var(--ink);
  background:
    radial-gradient(circle at top, #fffefb 0%, #fff8ef 32%, #ffefda 100%);
  font-family: "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
}
```

```css
/* src/styles/layout.css */
#root {
  min-height: 100vh;
}

.page-shell {
  width: min(1200px, calc(100vw - 32px));
  margin: 0 auto;
  padding: 24px 0 48px;
}
```

- [ ] **Step 5: 运行测试确认通过**

Run: `npm test -- home-page.test.tsx`

Expected: PASS

- [ ] **Step 6: 提交当前批次**

```bash
git add package.json tsconfig.json vite.config.ts index.html src
git commit -m "搭建前端工作台脚手架与测试底座"
```

### Task 2: 建立任务类型、本地存储与假数据工厂

**Files:**
- Create: `src/types/task.ts`
- Create: `src/data/mockTasks.ts`
- Create: `src/lib/storage.ts`
- Create: `src/lib/taskFactory.ts`
- Create: `src/lib/taskSelectors.ts`
- Test: `src/tests/storage.test.ts`
- Test: `src/tests/task-selectors.test.ts`

- [ ] **Step 1: 写建任务与存储失败测试**

```ts
import { createTaskDraft } from "../lib/taskFactory";
import { loadTasks, saveTasks } from "../lib/storage";

test("创建任务草稿并持久化到本地", () => {
  const task = createTaskDraft({
    theme: "春天兔子花园",
    audience: "children",
    difficulty: "easy",
    pageCount: 12
  });

  saveTasks([task]);
  const tasks = loadTasks();

  expect(tasks).toHaveLength(1);
  expect(tasks[0].theme).toBe("春天兔子花园");
  expect(tasks[0].status).toBe("draft");
});
```

```ts
import { getTaskProgressLabel } from "../lib/taskSelectors";
import { mockTasks } from "../data/mockTasks";

test("根据任务页数生成进度文案", () => {
  expect(getTaskProgressLabel(mockTasks[0])).toBe("目标 12 页 / 已保留 8 页");
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- storage.test.ts task-selectors.test.ts`

Expected: FAIL，提示缺少 `createTaskDraft`、`loadTasks`、`getTaskProgressLabel` 等实现。

- [ ] **Step 3: 定义任务模型**

```ts
// src/types/task.ts
export type Audience = "children" | "adult";
export type Difficulty = "easy" | "medium" | "hard";
export type TaskStatus = "draft" | "generating" | "review" | "ready";
export type PageStatus = "kept" | "review" | "rerun" | "removed";
export type GenerationPath = "direct-line" | "reference-to-line";
export type Platform = "etsy" | "gumroad";

export interface PageAsset {
  id: string;
  title: string;
  thumbnail: string;
  status: PageStatus;
  generationPath: GenerationPath;
}

export interface ProductCopy {
  title: string;
  highlights: string[];
  description: string;
  tags: string[];
  etsyNotes: string;
  gumroadNotes: string;
}

export interface ExportBundle {
  imagePackReady: boolean;
  pdfReady: boolean;
  zipReady: boolean;
  previewCount: number;
}

export interface Task {
  id: string;
  name: string;
  theme: string;
  prompt: string;
  audience: Audience;
  difficulty: Difficulty;
  pageCount: number;
  platforms: Platform[];
  status: TaskStatus;
  updatedAt: string;
  pages: PageAsset[];
  copy: ProductCopy;
  exportBundle: ExportBundle;
}
```

- [ ] **Step 4: 实现假数据、存储与派生函数**

```ts
// src/lib/storage.ts
import { mockTasks } from "../data/mockTasks";
import type { Task } from "../types/task";

const STORAGE_KEY = "coloring-page-workbench/tasks";

export function loadTasks(): Task[] {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return mockTasks;
  return JSON.parse(raw) as Task[];
}

export function saveTasks(tasks: Task[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}
```

```ts
// src/lib/taskFactory.ts
import type { Audience, Difficulty, Task } from "../types/task";

export function createTaskDraft(input: {
  theme: string;
  audience: Audience;
  difficulty: Difficulty;
  pageCount: number;
}): Task {
  return {
    id: `task-${Date.now()}`,
    name: `${input.theme}涂色商品包`,
    theme: input.theme,
    prompt: "",
    audience: input.audience,
    difficulty: input.difficulty,
    pageCount: input.pageCount,
    platforms: ["etsy", "gumroad"],
    status: "draft",
    updatedAt: new Date().toISOString(),
    pages: [],
    copy: {
      title: "",
      highlights: [],
      description: "",
      tags: [],
      etsyNotes: "",
      gumroadNotes: ""
    },
    exportBundle: {
      imagePackReady: false,
      pdfReady: false,
      zipReady: false,
      previewCount: 0
    }
  };
}
```

```ts
// src/lib/taskSelectors.ts
import type { Task } from "../types/task";

export function getKeptPageCount(task: Task) {
  return task.pages.filter((page) => page.status === "kept").length;
}

export function getTaskProgressLabel(task: Task) {
  return `目标 ${task.pageCount} 页 / 已保留 ${getKeptPageCount(task)} 页`;
}
```

- [ ] **Step 5: 运行测试确认通过**

Run: `npm test -- storage.test.ts task-selectors.test.ts`

Expected: PASS

- [ ] **Step 6: 提交当前批次**

```bash
git add src/types/task.ts src/data/mockTasks.ts src/lib/storage.ts src/lib/taskFactory.ts src/lib/taskSelectors.ts src/tests/storage.test.ts src/tests/task-selectors.test.ts
git commit -m "建立任务模型、本地存储与假数据工厂"
```

### Task 3: 实现首页、贴纸收纳盒与新建任务抽屉

**Files:**
- Create: `src/components/common/StickerButton.tsx`
- Create: `src/components/common/PaperCard.tsx`
- Create: `src/components/common/SectionTitle.tsx`
- Create: `src/components/home/HomePage.tsx`
- Create: `src/components/home/NewTaskBox.tsx`
- Create: `src/components/home/NewTaskDrawer.tsx`
- Create: `src/components/home/RecentTaskBoard.tsx`
- Create: `src/components/home/RecentTaskCard.tsx`
- Modify: `src/app/router.tsx`
- Test: `src/tests/home-page.test.tsx`
- Test: `src/tests/new-task-drawer.test.tsx`

- [ ] **Step 1: 写打开抽屉与展示字段的失败测试**

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HomePage } from "../components/home/HomePage";

test("点击贴纸收纳盒后展开新建任务抽屉", async () => {
  const user = userEvent.setup();
  render(<HomePage />);

  await user.click(screen.getByRole("button", { name: "打开贴纸收纳盒" }));

  expect(screen.getByLabelText("系统提示词")).toBeInTheDocument();
  expect(screen.getByLabelText("商品主题")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "创建任务" })).toBeInTheDocument();
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- home-page.test.tsx new-task-drawer.test.tsx`

Expected: FAIL，提示缺少 `HomePage` 或抽屉字段。

- [ ] **Step 3: 实现首页结构与入口组件**

```tsx
// src/components/home/HomePage.tsx
import { useMemo, useState } from "react";
import { loadTasks } from "../../lib/storage";
import { NewTaskBox } from "./NewTaskBox";
import { NewTaskDrawer } from "./NewTaskDrawer";
import { RecentTaskBoard } from "./RecentTaskBoard";

export function HomePage() {
  const [open, setOpen] = useState(false);
  const tasks = useMemo(() => loadTasks(), []);

  return (
    <main className="page-shell">
      <section aria-label="创作桌面主区域">
        <h1>今天来做新的涂色商品包</h1>
        <p>像在儿童手工桌上整理一套准备出售的作品。</p>
        <NewTaskBox onOpen={() => setOpen(true)} />
      </section>
      <RecentTaskBoard tasks={tasks} />
      <NewTaskDrawer open={open} onClose={() => setOpen(false)} />
    </main>
  );
}
```

```tsx
// src/components/home/NewTaskBox.tsx
export function NewTaskBox({ onOpen }: { onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} aria-label="打开贴纸收纳盒">
      打开贴纸收纳盒
    </button>
  );
}
```

- [ ] **Step 4: 实现新建任务抽屉**

```tsx
// src/components/home/NewTaskDrawer.tsx
export function NewTaskDrawer(props: { open: boolean; onClose: () => void }) {
  if (!props.open) return null;

  return (
    <section aria-label="新建任务配置卡组">
      <label>
        系统提示词
        <textarea aria-label="系统提示词" />
      </label>
      <label>
        商品主题
        <input aria-label="商品主题" />
      </label>
      <label>
        难度档位
        <select aria-label="难度档位" defaultValue="easy">
          <option value="easy">简单</option>
          <option value="medium">中等</option>
          <option value="hard">复杂</option>
        </select>
      </label>
      <button type="button">创建任务</button>
      <button type="button" onClick={props.onClose}>
        收起
      </button>
    </section>
  );
}
```

- [ ] **Step 5: 路由接入首页并回归测试**

```tsx
// src/app/router.tsx
import { createBrowserRouter } from "react-router-dom";
import { HomePage } from "../components/home/HomePage";

export const router = createBrowserRouter([{ path: "/", element: <HomePage /> }]);
```

- [ ] **Step 6: 运行测试确认通过**

Run: `npm test -- home-page.test.tsx new-task-drawer.test.tsx`

Expected: PASS

- [ ] **Step 7: 提交当前批次**

```bash
git add src/components/common src/components/home src/app/router.tsx src/tests/home-page.test.tsx src/tests/new-task-drawer.test.tsx
git commit -m "实现首页与新建任务收纳盒交互"
```

### Task 4: 实现任务详情骨架、顶部摘要与页面库

**Files:**
- Create: `src/components/common/StatusSticker.tsx`
- Create: `src/components/common/EmptyState.tsx`
- Create: `src/components/task/TaskDetailPage.tsx`
- Create: `src/components/task/TaskSummaryCard.tsx`
- Create: `src/components/task/TaskTabs.tsx`
- Create: `src/components/task/PageLibraryPanel.tsx`
- Create: `src/components/task/PageAssetCard.tsx`
- Modify: `src/app/router.tsx`
- Test: `src/tests/task-detail.test.tsx`

- [ ] **Step 1: 写页面库标签与操作的失败测试**

```tsx
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import userEvent from "@testing-library/user-event";
import { TaskDetailPage } from "../components/task/TaskDetailPage";

test("任务详情页默认展示页面库并支持重跑动作按钮", async () => {
  const user = userEvent.setup();

  render(
    <MemoryRouter initialEntries={["/tasks/task-1"]}>
      <Routes>
        <Route path="/tasks/:taskId" element={<TaskDetailPage />} />
      </Routes>
    </MemoryRouter>
  );

  expect(screen.getByText("小兔子春日花园涂色包")).toBeInTheDocument();
  await user.click(screen.getByRole("tab", { name: "页面库" }));
  expect(screen.getByRole("button", { name: "重跑 花园秋千" })).toBeInTheDocument();
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- task-detail.test.tsx`

Expected: FAIL，提示缺少 `TaskDetailPage` 或页面库标签。

- [ ] **Step 3: 实现任务详情页骨架**

```tsx
// src/components/task/TaskDetailPage.tsx
import { useMemo, useState } from "react";
import { loadTasks } from "../../lib/storage";
import { TaskSummaryCard } from "./TaskSummaryCard";
import { TaskTabs, type TaskTabKey } from "./TaskTabs";
import { PageLibraryPanel } from "./PageLibraryPanel";

export function TaskDetailPage() {
  const task = useMemo(() => loadTasks()[0], []);
  const [tab, setTab] = useState<TaskTabKey>("pages");

  return (
    <main className="page-shell">
      <TaskSummaryCard task={task} />
      <TaskTabs tab={tab} onChange={setTab} />
      {tab === "pages" ? <PageLibraryPanel task={task} /> : null}
    </main>
  );
}
```

```tsx
// src/components/task/TaskTabs.tsx
export type TaskTabKey = "pages" | "cover" | "copy" | "export";

export function TaskTabs(props: {
  tab: TaskTabKey;
  onChange: (tab: TaskTabKey) => void;
}) {
  return (
    <div role="tablist" aria-label="任务工作区">
      <button role="tab" aria-selected={props.tab === "pages"} onClick={() => props.onChange("pages")}>页面库</button>
      <button role="tab" aria-selected={props.tab === "cover"} onClick={() => props.onChange("cover")}>封面与预览</button>
      <button role="tab" aria-selected={props.tab === "copy"} onClick={() => props.onChange("copy")}>商品文案</button>
      <button role="tab" aria-selected={props.tab === "export"} onClick={() => props.onChange("export")}>导出包</button>
    </div>
  );
}
```

- [ ] **Step 4: 实现摘要卡与页面库**

```tsx
// src/components/task/TaskSummaryCard.tsx
import type { Task } from "../../types/task";
import { getTaskProgressLabel } from "../../lib/taskSelectors";

export function TaskSummaryCard({ task }: { task: Task }) {
  return (
    <section>
      <h1>{task.name}</h1>
      <p>{task.status === "review" ? "待筛选" : "生成进行中"}</p>
      <span>{task.audience === "children" ? "儿童向" : "成人向"}</span>
      <span>{getTaskProgressLabel(task)}</span>
    </section>
  );
}
```

```tsx
// src/components/task/PageAssetCard.tsx
import type { PageAsset } from "../../types/task";

export function PageAssetCard({ asset }: { asset: PageAsset }) {
  return (
    <article>
      <h3>{asset.title}</h3>
      <p>{asset.generationPath === "direct-line" ? "直接线稿" : "参考图转线稿"}</p>
      <button type="button" aria-label={`重跑 ${asset.title}`}>重跑</button>
      <button type="button" aria-label={`保留 ${asset.title}`}>保留</button>
      <button type="button" aria-label={`删除 ${asset.title}`}>删除</button>
    </article>
  );
}
```

```tsx
// src/components/task/PageLibraryPanel.tsx
import type { Task } from "../../types/task";
import { PageAssetCard } from "./PageAssetCard";

export function PageLibraryPanel({ task }: { task: Task }) {
  return (
    <section aria-label="页面库">
      {task.pages.map((asset) => (
        <PageAssetCard key={asset.id} asset={asset} />
      ))}
    </section>
  );
}
```

- [ ] **Step 5: 接入任务详情路由并回归测试**

```tsx
// src/app/router.tsx
import { createBrowserRouter } from "react-router-dom";
import { HomePage } from "../components/home/HomePage";
import { TaskDetailPage } from "../components/task/TaskDetailPage";

export const router = createBrowserRouter([
  { path: "/", element: <HomePage /> },
  { path: "/tasks/:taskId", element: <TaskDetailPage /> }
]);
```

- [ ] **Step 6: 运行测试确认通过**

Run: `npm test -- task-detail.test.tsx`

Expected: PASS

- [ ] **Step 7: 提交当前批次**

```bash
git add src/components/task src/components/common src/app/router.tsx src/tests/task-detail.test.tsx
git commit -m "实现任务详情骨架与页面库工作区"
```

### Task 5: 实现封面与预览、商品文案、导出包三个工作区

**Files:**
- Create: `src/components/task/CoverPreviewPanel.tsx`
- Create: `src/components/task/ProductCopyPanel.tsx`
- Create: `src/components/task/CopyFieldCard.tsx`
- Create: `src/components/task/ExportBundlePanel.tsx`
- Create: `src/components/task/ExportChecklistCard.tsx`
- Modify: `src/components/task/TaskDetailPage.tsx`
- Modify: `src/tests/task-detail.test.tsx`

- [ ] **Step 1: 扩展失败测试覆盖三个工作区切换**

```tsx
test("可在封面、文案和导出工作区之间切换", async () => {
  const user = userEvent.setup();

  render(
    <MemoryRouter initialEntries={["/tasks/task-1"]}>
      <Routes>
        <Route path="/tasks/:taskId" element={<TaskDetailPage />} />
      </Routes>
    </MemoryRouter>
  );

  await user.click(screen.getByRole("tab", { name: "封面与预览" }));
  expect(screen.getByText("主封面候选")).toBeInTheDocument();

  await user.click(screen.getByRole("tab", { name: "商品文案" }));
  expect(screen.getByLabelText("商品标题")).toBeInTheDocument();

  await user.click(screen.getByRole("tab", { name: "导出包" }));
  expect(screen.getByText("上架检查清单")).toBeInTheDocument();
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- task-detail.test.tsx`

Expected: FAIL，提示缺少三个面板的内容。

- [ ] **Step 3: 实现三个工作区最小内容**

```tsx
// src/components/task/CoverPreviewPanel.tsx
export function CoverPreviewPanel() {
  return (
    <section>
      <h2>主封面候选</h2>
      <p>像在展示架上挑选更适合摆出去卖的封面和预览图。</p>
    </section>
  );
}
```

```tsx
// src/components/task/ProductCopyPanel.tsx
export function ProductCopyPanel() {
  return (
    <section>
      <label>
        商品标题
        <input aria-label="商品标题" />
      </label>
      <label>
        商品描述
        <textarea aria-label="商品描述" />
      </label>
    </section>
  );
}
```

```tsx
// src/components/task/ExportBundlePanel.tsx
export function ExportBundlePanel() {
  return (
    <section>
      <h2>上架检查清单</h2>
      <ul>
        <li>页面图片包</li>
        <li>打印版 PDF</li>
        <li>完整商品 ZIP</li>
      </ul>
    </section>
  );
}
```

- [ ] **Step 4: 挂接三个工作区到任务详情页**

```tsx
// src/components/task/TaskDetailPage.tsx
import { CoverPreviewPanel } from "./CoverPreviewPanel";
import { ProductCopyPanel } from "./ProductCopyPanel";
import { ExportBundlePanel } from "./ExportBundlePanel";

// render 内部改为
{tab === "pages" ? <PageLibraryPanel task={task} /> : null}
{tab === "cover" ? <CoverPreviewPanel /> : null}
{tab === "copy" ? <ProductCopyPanel /> : null}
{tab === "export" ? <ExportBundlePanel /> : null}
```

- [ ] **Step 5: 运行测试确认通过**

Run: `npm test -- task-detail.test.tsx`

Expected: PASS

- [ ] **Step 6: 提交当前批次**

```bash
git add src/components/task src/tests/task-detail.test.tsx
git commit -m "实现封面预览、商品文案和导出包工作区"
```

### Task 6: 完成拼贴主题收束、响应式与端到端验证

**Files:**
- Modify: `src/styles/theme.css`
- Modify: `src/styles/layout.css`
- Modify: `src/components/common/*.tsx`
- Modify: `src/components/home/*.tsx`
- Modify: `src/components/task/*.tsx`
- Modify: `src/tests/home-page.test.tsx`
- Modify: `src/tests/task-detail.test.tsx`

- [ ] **Step 1: 先补摘要信息与视觉文案测试**

```tsx
test("任务摘要区展示状态、受众与页数进度", () => {
  render(
    <MemoryRouter initialEntries={["/tasks/task-1"]}>
      <Routes>
        <Route path="/tasks/:taskId" element={<TaskDetailPage />} />
      </Routes>
    </MemoryRouter>
  );

  expect(screen.getByText("待筛选")).toBeInTheDocument();
  expect(screen.getByText("儿童向")).toBeInTheDocument();
  expect(screen.getByText("目标 12 页 / 已保留 8 页")).toBeInTheDocument();
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test -- task-detail.test.tsx`

Expected: FAIL，说明摘要区和 mock 数据还没对齐最终展示。

- [ ] **Step 3: 收束拼贴视觉与基础组件样式**

```css
/* src/styles/theme.css */
.paper-card {
  background: rgba(255, 253, 248, 0.92);
  border: 2px solid var(--line);
  border-radius: 24px;
  box-shadow: var(--shadow);
}

.sticker-button {
  border: 0;
  border-radius: 999px;
  background: var(--yellow);
  color: var(--ink);
  font-weight: 700;
  padding: 12px 18px;
  cursor: pointer;
  transition: transform 160ms ease;
}

.sticker-button:hover {
  transform: translateY(-2px) rotate(-1deg);
}
```

```tsx
// src/components/common/StatusSticker.tsx
export function StatusSticker({ text }: { text: string }) {
  return <span>{text}</span>;
}
```

```tsx
// src/components/task/TaskSummaryCard.tsx
import type { Task } from "../../types/task";
import { getTaskProgressLabel } from "../../lib/taskSelectors";
import { StatusSticker } from "../common/StatusSticker";

export function TaskSummaryCard({ task }: { task: Task }) {
  return (
    <section>
      <h1>{task.name}</h1>
      <StatusSticker text={task.status === "review" ? "待筛选" : "生成进行中"} />
      <span>{task.audience === "children" ? "儿童向" : "成人向"}</span>
      <span>{getTaskProgressLabel(task)}</span>
    </section>
  );
}
```

- [ ] **Step 4: 跑完整验证**

Run: `npm test`

Expected: 全部 PASS

Run: `npm run build`

Expected: `vite build` 成功，无 TypeScript 错误。

- [ ] **Step 5: 提交当前批次**

```bash
git add src/styles src/components src/tests
git commit -m "收束拼贴主题并完成前端工作台验证"
```

## Self-Review

- Spec coverage:
  - 首页与新建任务入口：Task 3
  - 任务详情顶部摘要：Task 4 + Task 6
  - 页面库：Task 4
  - 封面与预览：Task 5
  - 商品文案：Task 5
  - 导出包与检查清单：Task 5
  - 本地任务数据、状态、假数据：Task 2
  - 视觉主题与可运行验证：Task 1 + Task 6
- Gaps:
  - 真实生成、真实导出、供应商接口不在本计划范围内，需要下一份后端/流水线计划承接。
  - 当前计划默认单用户本地运行，不覆盖账户体系和云端任务。
- Placeholder scan:
  - 已移除 `TODO`、`TBD`、`后续补充` 之类占位语。
  - 每个任务都给了明确文件路径、测试命令和最小实现代码片段。
- Type consistency:
  - `Task`、`PageAsset`、`ProductCopy`、`ExportBundle` 都在 Task 2 定义，后续任务统一复用这些命名。

## 执行交接

Plan complete and saved to `docs/superpowers/plans/2026-05-15-coloring-page-ui-workbench.md`. Two execution options:

**1. Subagent-Driven (recommended)** - 我按任务逐个派发新子代理实现，每个任务之间做 review，推进快，回滚也清楚。

**2. Inline Execution** - 我在当前会话里按这份计划直接执行，分批实现并在关键节点停下来验收。

Which approach?
