// @vitest-environment node

import { createServer } from "node:http";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, expect, test } from "vitest";
import { createRouter } from "../router";
import type { TaskRecord } from "../types";

const tempDirs: string[] = [];

async function createTempTaskDir() {
  const tempDir = await mkdtemp(path.join(os.tmpdir(), "coloring-page-e2e-"));
  tempDirs.push(tempDir);
  return tempDir;
}

function createTaskRecord(): TaskRecord {
  return {
    id: "task-e2e-1",
    name: "春日兔子花园涂色商品包",
    theme: "春日兔子花园",
    prompt: "儿童向粗线条",
    audience: "children",
    difficulty: "easy",
    pageCount: 12,
    platforms: ["etsy", "gumroad"],
    style: {
      keywords: ["bold outline", "simple outline"],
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

async function withServer<T>(taskBaseDir: string, run: (baseUrl: string) => Promise<T>) {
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

test("创建任务 -> 生成页面资产 -> 更新文案 -> 导出 PDF 整条链路通过", async () => {
  await withServer(await createTempTaskDir(), async (baseUrl) => {
    const createdTaskResponse = await fetch(`${baseUrl}/api/tasks`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(createTaskRecord())
    });
    const createdTask = (await createdTaskResponse.json()) as TaskRecord;

    const generatedTaskResponse = await fetch(`${baseUrl}/api/tasks/${createdTask.id}/generate`, {
      method: "POST"
    });
    const generatedPayload = (await generatedTaskResponse.json()) as {
      task: TaskRecord;
      images: Array<{ id: string; url: string }>;
    };
    const generatedTask = generatedPayload.task;

    const updatedTaskResponse = await fetch(`${baseUrl}/api/tasks/${createdTask.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        ...generatedTask,
        copy: {
          ...generatedTask.copy,
          title: "春日兔子花园 Printable Bundle"
        }
      })
    });
    const updatedTask = (await updatedTaskResponse.json()) as TaskRecord;

    const exportedTaskResponse = await fetch(`${baseUrl}/api/tasks/${createdTask.id}/export/pdf`, {
      method: "POST"
    });
    const exportedTask = (await exportedTaskResponse.json()) as TaskRecord;

    expect(generatedTask.generation.status).toBe("completed");
    expect(generatedTask.pages).toHaveLength(createdTask.pageCount);
    expect(generatedTask.exportBundle.imagePackReady).toBe(true);
    expect(generatedTask.exportBundle.previewCount).toBe(createdTask.pageCount);
    expect(generatedTask.pages[0]?.assetPath).toBeTruthy();

    const firstPageAsset = await readFile(String(generatedTask.pages[0]?.assetPath), "utf8");
    expect(firstPageAsset).toContain("<svg");
    expect(firstPageAsset).toMatch(/<(path|ellipse|line)\b/);
    expect(firstPageAsset).not.toContain(generatedTask.pages[0]?.providerImageUrl ?? "");

    expect(updatedTask.copy.title).toBe("春日兔子花园 Printable Bundle");
    expect(exportedTask.exportBundle.pdfReady).toBe(true);
    expect(exportedTask.exportBundle.pdfPath).toContain("printable.pdf");

    const pdfRaw = await readFile(String(exportedTask.exportBundle.pdfPath), "utf8");
    expect(pdfRaw).toContain("%PDF-1.4");
    expect(pdfRaw).toContain("0.16 0 0 0.16 74 118 cm");
  });
});

test("供应商档案无效时生成接口会回写失败状态", async () => {
  await withServer(await createTempTaskDir(), async (baseUrl) => {
    const createdTaskResponse = await fetch(`${baseUrl}/api/tasks`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        ...createTaskRecord(),
        id: "task-e2e-invalid-provider",
        generation: {
          mode: "direct-line",
          providerProfileId: "custom",
          status: "idle"
        }
      })
    });
    const createdTask = (await createdTaskResponse.json()) as TaskRecord;

    const generateResponse = await fetch(`${baseUrl}/api/tasks/${createdTask.id}/generate`, {
      method: "POST"
    });
    const body = (await generateResponse.json()) as {
      error: string;
      task: TaskRecord;
    };

    expect(generateResponse.status).toBe(400);
    expect(body.error).toContain("模型名称");
    expect(body.task.generation.status).toBe("failed");
    expect(body.task.generation.errorMessage).toContain("模型名称");
  });
});
