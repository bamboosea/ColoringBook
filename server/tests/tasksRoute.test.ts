// @vitest-environment node

import { createServer } from "node:http";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, expect, test } from "vitest";
import { createRouter } from "../router";
import type { TaskRecord } from "../types";

const tempDirs: string[] = [];

async function createTempTaskDir() {
  const tempDir = await mkdtemp(path.join(os.tmpdir(), "coloring-page-route-"));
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

async function withServer<T>(
  taskBaseDir: string,
  run: (baseUrl: string) => Promise<T>
) {
  const server = createServer(createRouter(taskBaseDir));

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve());
  });

  const address = server.address();

  if (!address || typeof address === "string") {
    throw new Error("Failed to resolve test server address");
  }

  try {
    return await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });
  }
}

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((tempDir) => rm(tempDir, { recursive: true, force: true }))
  );
});

test("GET /api/tasks 返回任务列表", async () => {
  await withServer(await createTempTaskDir(), async (baseUrl) => {
    const task = createTaskRecord();

    await fetch(`${baseUrl}/api/tasks`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(task)
    });

    const response = await fetch(`${baseUrl}/api/tasks`);
    const tasks = (await response.json()) as TaskRecord[];

    expect(response.status).toBe(200);
    expect(Array.isArray(tasks)).toBe(true);
    expect(tasks[0]?.name).toBe("春日兔子花园涂色商品包");
  });
});

test("POST /api/tasks 保存并返回任务", async () => {
  await withServer(await createTempTaskDir(), async (baseUrl) => {
    const task = createTaskRecord();
    const response = await fetch(`${baseUrl}/api/tasks`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(task)
    });
    const createdTask = (await response.json()) as TaskRecord;

    expect(response.status).toBe(201);
    expect(createdTask.id).toBe(task.id);
    expect(createdTask.theme).toBe("春日兔子花园");
  });
});
