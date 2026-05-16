import type { PageStatus, Task } from "../../types/task";
import { EmptyState } from "../common/EmptyState";
import { StickerButton } from "../common/StickerButton";
import { PageAssetCard } from "./PageAssetCard";

type PageLibraryPanelProps = {
  task: Task;
  onUpdateStatus?: (pageId: string, status: PageStatus) => void;
  onRerunPage?: (pageId: string) => void;
  onGenerate?: () => void;
  generating?: boolean;
};

export function PageLibraryPanel({
  task,
  onUpdateStatus,
  onRerunPage,
  onGenerate,
  generating = false
}: PageLibraryPanelProps) {
  if (task.pages.length === 0) {
    return (
      <EmptyState
        title="页面库暂时为空"
        description="先运行一次生成流程，把候选页面做出来后再回来筛选。"
      >
        {onGenerate ? (
          <div className="button-row">
            <StickerButton type="button" onClick={onGenerate} disabled={generating}>
              {generating ? "生成中..." : "开始生成页面"}
            </StickerButton>
          </div>
        ) : null}
      </EmptyState>
    );
  }

  return (
    <section className="page-library-panel" aria-label="页面库">
      {task.pages.map((asset) => (
        <PageAssetCard
          key={asset.id}
          asset={asset}
          onRemove={() => onUpdateStatus?.(asset.id, "removed")}
          onKeep={() => onUpdateStatus?.(asset.id, "kept")}
          onRerun={() => onRerunPage?.(asset.id)}
        />
      ))}
    </section>
  );
}
