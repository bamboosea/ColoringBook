import type { Task } from "../../types/task";
import { SectionTitle } from "../common/SectionTitle";
import { StickerButton } from "../common/StickerButton";
import { ExportChecklistCard } from "./ExportChecklistCard";

type ExportBundlePanelProps = {
  task: Task;
  onExportPdf: () => void;
  onExportZip: () => void;
};

function getPageAssetCount(task: Task) {
  return task.pages.length > 0 ? task.pages.length : task.pageCount;
}

function getRealPageAssetCount(task: Task) {
  return task.pages.filter((page) => Boolean(page.assetPath)).length;
}

function getPackageContents(task: Task) {
  const pageAssetCount = getPageAssetCount(task);
  const platformFiles = task.platforms.flatMap((platform) => {
    if (platform === "etsy") {
      return ["platform/etsy-notes.txt"];
    }

    if (platform === "gumroad") {
      return ["platform/gumroad-notes.txt"];
    }

    return [];
  });

  return [
    "manifest.json",
    "task.json",
    "copy.txt",
    "README.txt",
    "listing-notes.txt",
    `${pageAssetCount} 个分页 SVG`,
    ...platformFiles,
    ...(task.exportBundle.pdfPath ? ["printable.pdf"] : [])
  ];
}

function getPackageFileCount(task: Task) {
  return getPackageContents(task).length;
}

function buildChecklistItems(task: Task) {
  const pageAssetCount = getPageAssetCount(task);
  const realPageAssetCount = getRealPageAssetCount(task);

  return [
    `页面图资产：${task.exportBundle.imagePackReady ? "已就绪" : "待处理"}`,
    `真实页资产：${realPageAssetCount} / ${pageAssetCount}`,
    `可打印 PDF：${task.exportBundle.pdfReady ? "已导出" : "未导出"}`,
    `完整商品 ZIP：${task.exportBundle.zipReady ? "已导出" : "未导出"}`,
    `预览数量：${task.exportBundle.previewCount} 张`
  ];
}

export function ExportBundlePanel({ task, onExportPdf, onExportZip }: ExportBundlePanelProps) {
  const packageContents = getPackageContents(task);
  const packageFileCount = getPackageFileCount(task);

  return (
    <section className="task-panel-stack" aria-label="导出区工作台">
      <div className="section-heading">
        <SectionTitle>上架检查清单</SectionTitle>
        <p>先确认预览、打印稿和商品包状态，再导出给 Etsy 或 Gumroad 使用。</p>
      </div>
      <div className="button-row">
        <StickerButton type="button" onClick={onExportPdf}>
          导出 PDF
        </StickerButton>
        <StickerButton type="button" className="sticker-button--secondary" onClick={onExportZip}>
          导出 ZIP
        </StickerButton>
      </div>
      <ExportChecklistCard items={buildChecklistItems(task)} />
      <div className="paper-card export-checklist-card" aria-label="商品包内容">
        <p className="card-kicker">包内文件</p>
        <p className="helper-text">
          {task.exportBundle.zipReady
            ? `已打包 ${packageFileCount} 个文件`
            : `预计打包 ${packageFileCount} 个文件`}
        </p>
        <ul className="checklist">
          {packageContents.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
      {task.exportBundle.pdfPath ? (
        <p className="helper-text">PDF 路径：{task.exportBundle.pdfPath}</p>
      ) : null}
      {task.exportBundle.zipPath ? (
        <p className="helper-text">ZIP 路径：{task.exportBundle.zipPath}</p>
      ) : null}
      {task.generation.errorMessage ? (
        <p className="helper-text">最近一次生成错误：{task.generation.errorMessage}</p>
      ) : null}
    </section>
  );
}
