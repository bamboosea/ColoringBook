import { createTaskDraft } from "../lib/taskFactory";
import { fetchTaskCollection } from "../lib/taskStore";
import { loadTasks, saveTasks, subscribeTasks } from "../lib/storage";
import type { Task } from "../types/task";

const STORAGE_KEY = "coloring-page-workbench/tasks";
const STORAGE_INITIALIZED_KEY = "coloring-page-workbench/tasks-initialized";

function createCompleteTaskFixture(): Task {
  return {
    id: "task-complete-1",
    name: "春日兔子花园涂色商品包",
    theme: "春日兔子花园",
    prompt: "儿童向粗线条",
    audience: "children",
    difficulty: "easy",
    pageCount: 12,
    platforms: ["etsy", "gumroad"],
    style: {
      keywords: ["cut paper", "bold outline"],
      referenceImages: ["/refs/bunny-garden-1.png"]
    },
    generation: {
      mode: "reference-to-line",
      providerProfileId: "custom",
      status: "queued"
    },
    status: "draft",
    updatedAt: "2026-05-16T00:00:00.000Z",
    pages: [],
    copy: {
      title: "春日兔子花园涂色页套装",
      highlights: ["12 页", "粗线条"],
      description: "适合儿童打印与下载。",
      tags: ["spring coloring", "bunny garden"],
      etsyNotes: "首图突出 PDF。",
      gumroadNotes: "强调可打印。"
    },
    exportBundle: {
      imagePackReady: true,
      pdfReady: true,
      zipReady: false,
      previewCount: 3,
      pdfPath: "/exports/bunny-garden.pdf",
      zipPath: "/exports/bunny-garden.zip"
    }
  };
}

function expectSeedTaskShape(tasks: Task[]) {
  expect(tasks.length).toBeGreaterThan(0);
  expect(tasks[0]).toEqual(
    expect.objectContaining({
      id: expect.any(String),
      theme: expect.any(String),
      platforms: expect.any(Array),
      style: expect.objectContaining({
        keywords: expect.any(Array),
        referenceImages: expect.any(Array)
      }),
      generation: expect.objectContaining({
        mode: expect.any(String),
        providerProfileId: expect.any(String),
        status: expect.any(String)
      }),
      exportBundle: expect.objectContaining({
        imagePackReady: expect.any(Boolean),
        pdfReady: expect.any(Boolean),
        zipReady: expect.any(Boolean),
        previewCount: expect.any(Number)
      })
    })
  );
}

beforeEach(() => {
  window.localStorage.clear();
  vi.restoreAllMocks();
});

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

  expect(task.platforms).toEqual(["etsy", "gumroad"]);
  expect(task.generation.mode).toBe("direct-line");
  expect(task.generation.providerProfileId).toBe("default");
  expect(task.style.keywords).toEqual(["cut paper", "bold outline"]);
  expect(task.style.referenceImages).toEqual([]);
  expect(task.exportBundle.pdfReady).toBe(false);
});

test("完整任务保存后再读取会保留平台、风格、流程、文案和导出配置", () => {
  const task = createCompleteTaskFixture();

  saveTasks([task]);

  expect(loadTasks()).toEqual([task]);
});

test("首次无存储值时回退到默认任务种子", () => {
  const tasks = loadTasks();

  expectSeedTaskShape(tasks);
});

test("本地存储为空数组且无初始化标记时回退到默认任务种子", () => {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify([]));

  const tasks = loadTasks();

  expectSeedTaskShape(tasks);
});

test("fallback 返回的种子副本不会污染后续重新读取的默认任务", () => {
  const tasks = loadTasks();

  tasks[0].theme = "被污染的主题";
  window.localStorage.clear();

  const nextTasks = loadTasks();

  expect(nextTasks[0].theme).not.toBe("被污染的主题");
});

test("调用 saveTasks([]) 后再次读取返回空数组", () => {
  saveTasks([]);

  const tasks = loadTasks();

  expect(tasks).toEqual([]);
  expect(window.localStorage.getItem(STORAGE_INITIALIZED_KEY)).toBe("true");
});

test("本地存储为损坏 JSON 时安全回退到默认任务种子", () => {
  window.localStorage.setItem(STORAGE_KEY, "{invalid-json");

  const tasks = loadTasks();

  expectSeedTaskShape(tasks);
});

test("本地存储为非数组数据时安全回退到默认任务种子", () => {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ hello: "world" }));

  const tasks = loadTasks();

  expectSeedTaskShape(tasks);
});

test("本地存储为数组但元素结构不合法时安全回退到默认任务种子", () => {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify([{}]));

  const tasks = loadTasks();

  expectSeedTaskShape(tasks);
});

test("拉取任务集合后会回写当前 store 并通知订阅者", async () => {
  const remoteTasks = [createCompleteTaskFixture()];
  const listener = vi.fn();
  const unsubscribe = subscribeTasks(listener);

  vi.spyOn(globalThis, "fetch").mockResolvedValue({
    ok: true,
    json: async () => remoteTasks
  } as Response);

  const tasks = await fetchTaskCollection();

  expect(tasks).toEqual(remoteTasks);
  expect(loadTasks()).toEqual(remoteTasks);
  expect(listener).toHaveBeenCalledTimes(1);

  unsubscribe();
});

test("坏任务 payload 不会覆盖当前 store", async () => {
  const existingTask = createCompleteTaskFixture();
  saveTasks([existingTask]);

  vi.spyOn(globalThis, "fetch").mockResolvedValue({
    ok: true,
    json: async () => [{ id: "broken-task" }]
  } as Response);

  await expect(fetchTaskCollection()).rejects.toThrow("Invalid task payload");
  expect(loadTasks()).toEqual([existingTask]);
});
