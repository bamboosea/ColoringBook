// @vitest-environment node

import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, test, expect } from "vitest";
import { createTaskRepository } from "../store/taskRepository";
import type { TaskRecord } from "../types";

const tempDirs: string[] = [];

async function createTempTaskDir() {
  const tempDir = await mkdtemp(path.join(os.tmpdir(), "coloring-page-repo-"));
  tempDirs.push(tempDir);
  return tempDir;
}

function createTaskRecord(): TaskRecord {
  return {
    id: "task-1",
    name: "春日兔子花园涂色商品包",
    theme: "春日兔子花园",
    prompt: "围绕春日花园里的兔子和花门生成线稿。",
    audience: "children",
    difficulty: "easy",
    pageCount: 12,
    platforms: ["etsy", "gumroad"],
    style: {
      keywords: ["bold outline", "spring garden"],
      referenceImages: []
    },
    generation: {
      mode: "direct-line",
      providerProfileId: "default",
      status: "idle"
    },
    status: "draft",
    updatedAt: "2026-05-16T00:00:00.000Z",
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

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((tempDir) => rm(tempDir, { recursive: true, force: true }))
  );
});

test("仓储可写入并读取任务文件", async () => {
  const repo = createTaskRepository(await createTempTaskDir());
  const task = createTaskRecord();

  await repo.save(task);

  const savedTask = await repo.load(task.id);

  expect(savedTask?.name).toBe("春日兔子花园涂色商品包");
  expect(savedTask?.platforms).toEqual(["etsy", "gumroad"]);
});

test("仓储可列出已保存任务", async () => {
  const repo = createTaskRepository(await createTempTaskDir());
  const firstTask = createTaskRecord();
  const secondTask = {
    ...createTaskRecord(),
    id: "task-2",
    name: "森林蘑菇静心涂色包",
    theme: "森林蘑菇静心"
  };

  await repo.save(firstTask);
  await repo.save(secondTask);

  const tasks = await repo.list();

  expect(tasks).toHaveLength(2);
  expect(tasks.map((task) => task.id).sort()).toEqual(["task-1", "task-2"]);
});
