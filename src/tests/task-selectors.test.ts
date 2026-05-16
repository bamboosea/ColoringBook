import {
  getKeptPageCount,
  getTaskProgressLabel,
  getTaskProgressStats
} from "../lib/taskSelectors";
import type { Task } from "../types/task";

function createTaskFixture(): Task {
  return {
    id: "task-fixture-1",
    name: "测试任务",
    theme: "测试主题",
    prompt: "",
    audience: "children",
    difficulty: "easy",
    pageCount: 5,
    platforms: ["etsy"],
    style: {
      keywords: ["bold outline"],
      referenceImages: []
    },
    generation: {
      mode: "direct-line",
      providerProfileId: "default",
      status: "completed"
    },
    status: "review",
    updatedAt: "2026-05-15T00:00:00.000Z",
    pages: [
      {
        id: "page-1",
        title: "第 1 页",
        thumbnail: "/fixture/page-1.png",
        status: "kept",
        generationPath: "direct-line"
      },
      {
        id: "page-2",
        title: "第 2 页",
        thumbnail: "/fixture/page-2.png",
        status: "review",
        generationPath: "direct-line"
      },
      {
        id: "page-3",
        title: "第 3 页",
        thumbnail: "/fixture/page-3.png",
        status: "kept",
        generationPath: "reference-to-line"
      }
    ],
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

test("统计任务中已保留的页面数量", () => {
  const task = createTaskFixture();

  expect(getKeptPageCount(task)).toBe(2);
});

test("返回结构化的任务进度统计", () => {
  const task = createTaskFixture();

  expect(getTaskProgressStats(task)).toEqual({
    targetPageCount: 5,
    keptPageCount: 2
  });
});

test("根据任务页数生成进度文案", () => {
  const task = createTaskFixture();

  expect(getTaskProgressLabel(task)).toBe("目标 5 页 / 已保留 2 页");
});
