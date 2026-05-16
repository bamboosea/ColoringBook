import { PaperCard } from "../common/PaperCard";
import { StickerButton } from "../common/StickerButton";

type NewTaskBoxProps = {
  onOpen: () => void;
  onOpenSettings: () => void;
};

export function NewTaskBox({ onOpen, onOpenSettings }: NewTaskBoxProps) {
  return (
    <PaperCard as="section" className="new-task-box" aria-label="新建任务入口">
      <p className="card-kicker">任务启动盒</p>
      <h2>先把这一批商品包的配置摊开</h2>
      <p>从主题、难度和提示词开始，先定好这轮要上架的涂色页商品。</p>
      <div className="button-row">
        <StickerButton onClick={onOpen} aria-label="打开任务启动盒">
          打开任务启动盒
        </StickerButton>
        <StickerButton
          onClick={onOpenSettings}
          aria-label="打开供应商设置"
          className="sticker-button--secondary"
        >
          供应商设置
        </StickerButton>
      </div>
    </PaperCard>
  );
}
