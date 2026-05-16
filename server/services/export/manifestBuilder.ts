import type { TaskRecord } from "../../types.ts";

export function buildManifest(task: TaskRecord) {
  const pageFiles = Array.from(
    { length: task.pages.length > 0 ? task.pages.length : task.pageCount },
    (_, index) => `pages/page-${String(index + 1).padStart(2, "0")}.svg`
  );
  const realPageAssetCount = task.pages.filter((page) => Boolean(page.assetPath)).length;
  const platformFiles = task.platforms.flatMap((platform) => {
    if (platform === "etsy") {
      return ["platform/etsy-notes.txt"];
    }

    if (platform === "gumroad") {
      return ["platform/gumroad-notes.txt"];
    }

    return [];
  });

  return {
    taskId: task.id,
    taskName: task.name,
    theme: task.theme,
    pageCount: task.pageCount,
    printablePdf: task.exportBundle.pdfPath ?? null,
    imagePackReady: task.exportBundle.imagePackReady,
    realPageAssetCount,
    placeholderPageAssetCount: Math.max(pageFiles.length - realPageAssetCount, 0),
    files: [
      "manifest.json",
      "task.json",
      "copy.txt",
      "README.txt",
      "listing-notes.txt",
      ...pageFiles,
      ...platformFiles,
      ...(task.exportBundle.pdfPath ? ["printable.pdf"] : [])
    ]
  };
}
