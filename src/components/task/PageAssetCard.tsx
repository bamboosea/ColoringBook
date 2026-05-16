import type { PageAsset, PageStatus } from "../../types/task";
import { PaperCard } from "../common/PaperCard";
import { StatusSticker } from "../common/StatusSticker";
import { StickerButton } from "../common/StickerButton";

const generationPathLabelMap = {
  "direct-line": "直接线稿",
  "reference-to-line": "参考图转线稿"
} as const;

const pageStatusLabelMap: Record<PageStatus, string> = {
  kept: "已保留",
  review: "候选中",
  rerun: "待重跑",
  removed: "已删除"
};

const pageStatusToneMap: Record<PageStatus, "sun" | "mint" | "sky" | "peach"> = {
  kept: "mint",
  review: "sun",
  rerun: "sky",
  removed: "peach"
};

type PageAssetCardProps = {
  asset: PageAsset;
  onRerun?: () => void;
  onKeep?: () => void;
  onRemove?: () => void;
};

export function PageAssetCard({ asset, onRerun, onKeep, onRemove }: PageAssetCardProps) {
  return (
    <PaperCard as="article" className="page-asset-card">
      <div className="page-asset-card__header">
        <StatusSticker tone={pageStatusToneMap[asset.status]}>
          {pageStatusLabelMap[asset.status]}
        </StatusSticker>
        <span className="page-asset-card__path">{generationPathLabelMap[asset.generationPath]}</span>
      </div>
      <div className="page-asset-card__preview" aria-hidden="true">
        <img src={asset.thumbnail} alt="" />
      </div>
      <h3>{asset.title}</h3>
      <div className="button-row">
        <StickerButton aria-label={`重跑 ${asset.title}`} onClick={onRerun}>
          重跑
        </StickerButton>
        <StickerButton className="sticker-button--secondary" aria-label={`保留 ${asset.title}`} onClick={onKeep}>
          保留
        </StickerButton>
        <StickerButton className="sticker-button--secondary" aria-label={`删除 ${asset.title}`} onClick={onRemove}>
          删除
        </StickerButton>
      </div>
    </PaperCard>
  );
}
