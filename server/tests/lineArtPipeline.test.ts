// @vitest-environment node

import { expect, test, vi } from "vitest";
import { DEFAULT_PROVIDER_PROFILES } from "../../src/types/task";
import { runLineArtPipeline } from "../services/lineArtPipeline";
import type { ImageProvider } from "../services/provider";
import type { TaskRecord } from "../types";

function createTask(mode: TaskRecord["generation"]["mode"]): TaskRecord {
  return {
    id: "task-1",
    name: "春日兔子花园涂色商品包",
    theme: "春日兔子花园",
    prompt: "儿童向粗线条",
    audience: "children",
    difficulty: "easy",
    pageCount: 2,
    platforms: ["etsy", "gumroad"],
    style: {
      keywords: ["simple outline"],
      referenceImages: ["/refs/bunny-1.png"]
    },
    generation: {
      mode,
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

function createMockProvider(): ImageProvider {
  return {
    generateLineArt: vi.fn(async () => [
      { id: "line-1", url: "/mock/line-art-1.png", kind: "line-art" as const }
    ]),
    generateReference: vi.fn(async () => [
      { id: "ref-1", url: "/mock/reference-1.png", kind: "reference" as const }
    ])
  };
}

test("direct-line 模式调用线稿生成分支", async () => {
  const provider = createMockProvider();

  await runLineArtPipeline(createTask("direct-line"), provider, DEFAULT_PROVIDER_PROFILES[0]);

  expect(provider.generateLineArt).toHaveBeenCalledWith(
    expect.objectContaining({
      count: 2
    }),
    expect.objectContaining({
      id: "default"
    })
  );
  expect(provider.generateReference).not.toHaveBeenCalled();
});

test("reference-to-line 模式先生成参考图再映射为线稿结果", async () => {
  const provider = createMockProvider();

  const result = await runLineArtPipeline(
    createTask("reference-to-line"),
    provider,
    DEFAULT_PROVIDER_PROFILES[0]
  );

  expect(provider.generateReference).toHaveBeenCalledWith(
    expect.objectContaining({
      count: 2
    }),
    expect.objectContaining({
      id: "default"
    })
  );
  expect(result[0]?.kind).toBe("line-art");
  expect(result[0]?.url).toContain("line-art-from-reference");
});
