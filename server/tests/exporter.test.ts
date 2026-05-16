// @vitest-environment node

import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, expect, test } from "vitest";
import { exportPdf } from "../services/export/pdfExporter";
import { exportZip } from "../services/export/zipExporter";
import type { TaskRecord } from "../types";

const tempDirs: string[] = [];

function createTask(): TaskRecord {
  return {
    id: "task-1",
    name: "春日兔子花园涂色商品包",
    theme: "春日兔子花园",
    prompt: "儿童向粗线条",
    audience: "children",
    difficulty: "easy",
    pageCount: 12,
    platforms: ["etsy", "gumroad"],
    style: {
      keywords: ["simple outline"],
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
      imagePackReady: true,
      pdfReady: false,
      zipReady: false,
      previewCount: 0
    }
  };
}

async function createTempDir() {
  const tempDir = await mkdtemp(path.join(os.tmpdir(), "coloring-page-export-"));
  tempDirs.push(tempDir);
  return tempDir;
}

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((tempDir) => rm(tempDir, { recursive: true, force: true }))
  );
});

test("导出 PDF 后返回 pdfReady=true 且文件包含真实矢量线稿命令", async () => {
  const baseDir = await createTempDir();
  const task = createTask();
  task.copy.title = "Spring Bunny Garden Printable Bundle";
  task.pages = [
    {
      id: "page-1",
      title: "Bunny Welcome Gate",
      thumbnail: "/preview/page-1.png",
      status: "kept",
      generationPath: "direct-line",
      assetPath: path.join(baseDir, "page-01.svg"),
      providerImageUrl: "/mock/line-art-1.png"
    },
    {
      id: "page-2",
      title: "Carrot Cottage",
      thumbnail: "/preview/page-2.png",
      status: "review",
      generationPath: "reference-to-line",
      assetPath: path.join(baseDir, "page-02.svg"),
      providerImageUrl: "/mock/line-art-2.png"
    }
  ];

  const result = await exportPdf(task, baseDir);
  const raw = await readFile(result.pdfPath, "utf8");

  expect(result.pdfReady).toBe(true);
  expect(raw.startsWith("%PDF-1.4")).toBe(true);
  expect(raw).toContain("Spring Bunny Garden Printable Bundle");
  expect(raw).toContain("Printable Coloring Page Bundle");
  expect(raw).toContain("Print at 100% scale");
  expect(raw).toContain("Bunny Welcome Gate");
  expect(raw).toContain("Asset file: page-01.svg");
  expect(raw).toContain("Page 2 / 3");
  expect(raw).toContain("0.16 0 0 0.16 74 118 cm");
  expect(raw).toMatch(/\n\d+(\.\d+)? \d+(\.\d+)? m\n/);
  expect(raw).toContain("%%EOF");
  expect((raw.match(/\/Type \/Page\b/g) ?? []).length).toBe(task.pages.length + 1);
});

test("导出 ZIP 后优先打包真实页面资产和 printable.pdf", async () => {
  const baseDir = await createTempDir();
  const task = createTask();
  task.copy.title = "Spring Bunny Garden Printable Bundle";

  const firstAssetPath = path.join(baseDir, "page-01.svg");
  const secondAssetPath = path.join(baseDir, "page-02.svg");
  await writeFile(firstAssetPath, '<svg><path d="M 10 10 L 20 20" /></svg>', "utf8");
  await writeFile(secondAssetPath, '<svg><ellipse cx="20" cy="20" rx="8" ry="10" /></svg>', "utf8");

  task.pages = [
    {
      id: "page-1",
      title: "Bunny Welcome Gate",
      thumbnail: "/preview/page-1.png",
      status: "kept",
      generationPath: "direct-line",
      assetPath: firstAssetPath
    },
    {
      id: "page-2",
      title: "Carrot Cottage",
      thumbnail: "/preview/page-2.png",
      status: "review",
      generationPath: "reference-to-line",
      assetPath: secondAssetPath
    }
  ];

  const pdfResult = await exportPdf(task, baseDir);
  task.exportBundle.pdfPath = pdfResult.pdfPath;

  const result = await exportZip(task, baseDir);
  const raw = (await readFile(result.zipPath)).toString("utf8");

  expect(result.zipReady).toBe(true);
  expect(raw.startsWith("PK")).toBe(true);
  expect(raw).toContain("manifest.json");
  expect(raw).toContain("copy.txt");
  expect(raw).toContain("task.json");
  expect(raw).toContain("README.txt");
  expect(raw).toContain("listing-notes.txt");
  expect(raw).toContain("pages/page-01.svg");
  expect(raw).toContain("pages/page-02.svg");
  expect(raw).toContain("platform/etsy-notes.txt");
  expect(raw).toContain("platform/gumroad-notes.txt");
  expect(raw).toContain("printable.pdf");
  expect(raw).toContain("%PDF-1.4");
  expect(raw).toContain('<path d="M 10 10 L 20 20" />');
  expect(raw).toContain('<ellipse cx="20" cy="20" rx="8" ry="10" />');
  expect(raw).toContain('"realPageAssetCount": 2');
  expect(raw).toContain('"placeholderPageAssetCount": 0');
  expect(raw).toContain("Spring Bunny Garden Printable Bundle");
});
