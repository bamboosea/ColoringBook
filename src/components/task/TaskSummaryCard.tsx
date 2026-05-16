import { getTaskProgressLabel } from "../../lib/taskSelectors";
import type { Task, TaskStatus } from "../../types/task";
import { PaperCard } from "../common/PaperCard";
import { StatusSticker } from "../common/StatusSticker";
import { StickerButton } from "../common/StickerButton";

const statusLabelMap: Record<TaskStatus, string> = {
  draft: "草稿中",
  generating: "生成进行中",
  review: "待筛选",
  ready: "可导出"
};

const statusToneMap: Record<TaskStatus, "sun" | "mint" | "sky" | "peach"> = {
  draft: "peach",
  generating: "sky",
  review: "sun",
  ready: "mint"
};

const audienceLabelMap = {
  children: "儿童向",
  adult: "成人向"
} as const;

export function TaskSummaryCard(props: {
  task: Task;
  onGenerate?: () => void;
  generating?: boolean;
}) {
  const { task, onGenerate, generating = false } = props;

  return (
    <PaperCard as="section" className="task-summary-card" aria-label="任务摘要">
      <div className="task-summary-card__topline">
        <StatusSticker text={statusLabelMap[task.status]} tone={statusToneMap[task.status]} />
        <p className="task-summary-card__theme">{task.theme}</p>
      </div>
      <h1>{task.name}</h1>
      <p className="task-summary-card__prompt">{task.prompt}</p>
      <div className="task-summary-card__facts">
        <StatusSticker text={audienceLabelMap[task.audience]} tone="mint" />
        <StatusSticker text={getTaskProgressLabel(task)} tone="peach" />
      </div>
      {task.generation.errorMessage ? (
        <p className="helper-text">最近一次生成失败：{task.generation.errorMessage}</p>
      ) : null}
      <div className="button-row">
        <StickerButton type="button" onClick={onGenerate} disabled={!onGenerate || generating}>
          {generating ? "生成中..." : task.pages.length > 0 ? "重新生成页面" : "开始生成页面"}
        </StickerButton>
      </div>
    </PaperCard>
  );
}
