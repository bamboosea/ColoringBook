import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { HomePage } from "../components/home/HomePage";
import { TaskDetailPage } from "../components/task/TaskDetailPage";
import { mockTasks } from "../data/mockTasks";
import { getTaskProgressLabel } from "../lib/taskSelectors";
import { loadTasks, saveTasks } from "../lib/storage";

function renderTaskRoute(initialEntry = "/tasks/task-1") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/tasks/:taskId" element={<TaskDetailPage />} />
      </Routes>
    </MemoryRouter>
  );
}

function getTabs() {
  return screen.getAllByRole("tab");
}

beforeEach(() => {
  window.localStorage.clear();
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    if (
      typeof input === "string" &&
      input.startsWith("/api/tasks/") &&
      input.endsWith("/rerun") &&
      init?.method === "POST"
    ) {
      const taskId = input.split("/")[3];
      const pageId = input.split("/")[5];
      const currentTask = loadTasks().find((task) => task.id === taskId);

      if (!currentTask) {
        throw new Error("Missing task in rerun mock");
      }

      const nextTask = {
        ...currentTask,
        generation: {
          ...currentTask.generation,
          status: "running" as const
        },
        pages: currentTask.pages.map((page) =>
          page.id === pageId ? { ...page, status: "rerun" as const } : page
        )
      };

      return {
        ok: true,
        json: async () => nextTask
      } as Response;
    }

    if (
      typeof input === "string" &&
      input.startsWith("/api/tasks/") &&
      input.endsWith("/generate") &&
      init?.method === "POST"
    ) {
      const taskId = input.split("/")[3];
      const currentTask = loadTasks().find((task) => task.id === taskId);

      if (!currentTask) {
        throw new Error("Missing task in generate mock");
      }

      const nextTask = {
        ...currentTask,
        status: "review" as const,
        generation: {
          ...currentTask.generation,
          status: "completed" as const,
          errorMessage: undefined
        },
        pages:
          currentTask.pages.length > 0
            ? currentTask.pages.map((page, index) => ({
                ...page,
                thumbnail: `/generated/${taskId}/pages/page-${String(index + 1).padStart(2, "0")}.svg`,
                assetPath: `D:/mock/${taskId}/pages/page-${String(index + 1).padStart(2, "0")}.svg`,
                providerImageUrl: `/mock/line-art-${index + 1}.png`
              }))
            : [
                {
                  id: `${taskId}-page-1`,
                  title: `${currentTask.theme} 第 1 页`,
                  thumbnail: `/generated/${taskId}/pages/page-01.svg`,
                  status: "review" as const,
                  generationPath: currentTask.generation.mode,
                  assetPath: `D:/mock/${taskId}/pages/page-01.svg`,
                  providerImageUrl: "/mock/line-art-1.png"
                }
              ],
        exportBundle: {
          ...currentTask.exportBundle,
          imagePackReady: true,
          pdfReady: false,
          zipReady: false,
          pdfPath: undefined,
          zipPath: undefined,
          previewCount: currentTask.pages.length > 0 ? currentTask.pages.length : 1
        }
      };

      return {
        ok: true,
        json: async () => ({
          task: nextTask,
          images: nextTask.pages.map((page, index) => ({
            id: `image-${index + 1}`,
            url: page.providerImageUrl
          }))
        })
      } as Response;
    }

    if (
      typeof input === "string" &&
      input.startsWith("/api/tasks/") &&
      input.includes("/export/pdf") &&
      init?.method === "POST"
    ) {
      const taskId = input.split("/")[3];
      const currentTask = loadTasks().find((task) => task.id === taskId);

      if (!currentTask) {
        throw new Error("Missing task in pdf export mock");
      }

      return {
        ok: true,
        json: async () => ({
          ...currentTask,
          exportBundle: {
            ...currentTask.exportBundle,
            pdfReady: true,
            pdfPath: `/exports/${taskId}/printable.pdf`
          }
        })
      } as Response;
    }

    if (
      typeof input === "string" &&
      input.startsWith("/api/tasks/") &&
      input.includes("/export/zip") &&
      init?.method === "POST"
    ) {
      const taskId = input.split("/")[3];
      const currentTask = loadTasks().find((task) => task.id === taskId);

      if (!currentTask) {
        throw new Error("Missing task in zip export mock");
      }

      return {
        ok: true,
        json: async () => ({
          ...currentTask,
          exportBundle: {
            ...currentTask.exportBundle,
            zipReady: true,
            zipPath: `/exports/${taskId}/product-bundle.zip`
          }
        })
      } as Response;
    }

    if (typeof input === "string" && input.startsWith("/api/tasks/") && init?.method === "PUT") {
      return {
        ok: true,
        json: async () => JSON.parse(String(init.body))
      } as Response;
    }

    if (input === "/api/tasks" && init?.method === "POST") {
      return {
        ok: true,
        json: async () => JSON.parse(String(init.body))
      } as Response;
    }

    if (input === "/api/tasks") {
      return {
        ok: true,
        json: async () => []
      } as Response;
    }

    if (input === "/api/provider-profiles") {
      return {
        ok: true,
        json: async () => []
      } as Response;
    }

    throw new Error(`Unexpected fetch request: ${String(input)}`);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

test("导出页显示商品包内容摘要", async () => {
  const user = userEvent.setup();

  renderTaskRoute();

  await user.click(getTabs()[3]);

  expect(screen.getByText("包内文件")).toBeInTheDocument();
  expect(screen.getByText("manifest.json")).toBeInTheDocument();
  expect(screen.getByText("task.json")).toBeInTheDocument();
  expect(screen.getByText("copy.txt")).toBeInTheDocument();
  expect(screen.getByText("README.txt")).toBeInTheDocument();
  expect(screen.getByText("listing-notes.txt")).toBeInTheDocument();
  expect(screen.getByText("platform/etsy-notes.txt")).toBeInTheDocument();
  expect(screen.getByText("platform/gumroad-notes.txt")).toBeInTheDocument();
  expect(screen.getByText(/SVG/)).toBeInTheDocument();
});

test("任务摘要展示种子任务内容", () => {
  renderTaskRoute();

  const task = mockTasks[0];
  expect(screen.getByRole("heading", { level: 1, name: task.name })).toBeInTheDocument();
  expect(screen.getByText(task.theme)).toBeInTheDocument();
  expect(screen.getByText(task.prompt)).toBeInTheDocument();
  expect(screen.getByText(getTaskProgressLabel(task))).toBeInTheDocument();
});

test("任务详情默认显示页面库并为每一页渲染卡片", () => {
  renderTaskRoute();

  expect(screen.getAllByRole("article")).toHaveLength(mockTasks[0].pages.length);
});

test("点击删除会更新存储中的页面状态", async () => {
  const user = userEvent.setup();
  const targetPage = mockTasks[0].pages[9];

  renderTaskRoute();

  await user.click(screen.getByRole("button", { name: `删除 ${targetPage.title}` }));

  expect(loadTasks()[0].pages.find((page) => page.id === targetPage.id)?.status).toBe("removed");
});

test("点击保留会更新存储中的页面状态", async () => {
  const user = userEvent.setup();
  const targetPage = mockTasks[0].pages[8];

  renderTaskRoute();

  await user.click(screen.getByRole("button", { name: `保留 ${targetPage.title}` }));

  expect(loadTasks()[0].pages.find((page) => page.id === targetPage.id)?.status).toBe("kept");
});

test("点击重跑会更新页面和生成状态", async () => {
  const user = userEvent.setup();
  const targetPage = mockTasks[0].pages[2];

  renderTaskRoute();

  await user.click(screen.getByRole("button", { name: `重跑 ${targetPage.title}` }));

  expect(loadTasks()[0].generation.status).toBe("running");
  expect(loadTasks()[0].pages.find((page) => page.id === targetPage.id)?.status).toBe("rerun");
});

test("编辑商品标题后在重新渲染后仍然保留", async () => {
  const user = userEvent.setup();

  renderTaskRoute();

  await user.click(getTabs()[2]);
  const textboxes = screen.getAllByRole("textbox");
  await user.clear(textboxes[0]);
  await user.type(textboxes[0], "可打印春日花园商品包");

  expect(await screen.findByDisplayValue("可打印春日花园商品包")).toBeInTheDocument();
  expect(loadTasks()[0].copy.title).toBe("可打印春日花园商品包");
});

test("导出 pdf 会更新导出状态", async () => {
  const user = userEvent.setup();

  renderTaskRoute();

  await user.click(getTabs()[3]);
  await user.click(screen.getByRole("button", { name: "导出 PDF" }));

  expect(await screen.findByText("页面图资产：已就绪")).toBeInTheDocument();
  expect(await screen.findByText("可打印 PDF：已导出")).toBeInTheDocument();
  expect(loadTasks()[0].exportBundle.pdfReady).toBe(true);
  expect(loadTasks()[0].exportBundle.pdfPath).toBe("/exports/task-1/printable.pdf");
});

test("详情页可以直接开始生成页面", async () => {
  const user = userEvent.setup();

  renderTaskRoute();

  await user.click(screen.getByRole("button", { name: "重新生成页面" }));

  await waitFor(() => {
    expect(loadTasks()[0].generation.status).toBe("completed");
  });
  expect(loadTasks()[0].pages[0]?.assetPath).toContain("page-01.svg");
  expect(loadTasks()[0].exportBundle.previewCount).toBe(mockTasks[0].pages.length);
});

test("无效任务 id 会显示空状态", () => {
  renderTaskRoute("/tasks/missing-task");

  expect(screen.getByRole("heading", { level: 2, name: "没有找到这个任务" })).toBeInTheDocument();
  expect(screen.queryByRole("tab")).not.toBeInTheDocument();
});

test("标签页可以在封面 文案 和导出视图之间切换", async () => {
  const user = userEvent.setup();

  renderTaskRoute();

  const tabs = getTabs();
  await user.click(tabs[1]);
  expect(tabs[1]).toHaveAttribute("aria-selected", "true");

  await user.click(tabs[2]);
  expect(tabs[2]).toHaveAttribute("aria-selected", "true");
  expect(screen.getAllByRole("textbox")).toHaveLength(2);

  await user.click(tabs[3]);
  expect(tabs[3]).toHaveAttribute("aria-selected", "true");
  expect(screen.getByText("上架检查清单")).toBeInTheDocument();
});

test("可以从首页最近任务列表进入详情页", async () => {
  const user = userEvent.setup();

  renderTaskRoute("/");

  const links = screen.getAllByRole("link");
  await user.click(links[0]);

  expect(await screen.findByRole("heading", { level: 1, name: mockTasks[0].name })).toBeInTheDocument();
  expect(screen.getAllByRole("tab")).toHaveLength(4);
});

test("同路由下的存储更新会刷新详情页", async () => {
  renderTaskRoute();

  const nextName = "更新后的春日花园商品包";
  const nextTasks = loadTasks().map((task) => (task.id === "task-1" ? { ...task, name: nextName } : task));

  await act(async () => {
    saveTasks(nextTasks);
  });

  await waitFor(() => {
    expect(screen.getByRole("heading", { level: 1, name: nextName })).toBeInTheDocument();
  });
});
