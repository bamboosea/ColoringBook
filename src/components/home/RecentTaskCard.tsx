import { Link } from "react-router-dom";
import type { Task, TaskStatus } from "../../types/task";
import { PaperCard } from "../common/PaperCard";
import { StatusSticker } from "../common/StatusSticker";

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

export function RecentTaskCard({ task }: { task: Task }) {
  return (
    <PaperCard as="article" className="recent-task-card">
      <div className="recent-task-card__meta">
        <StatusSticker tone={statusToneMap[task.status]}>
          {statusLabelMap[task.status]}
        </StatusSticker>
        <span className="recent-task-card__date">
          最近更新 {new Date(task.updatedAt).toLocaleDateString()}
        </span>
      </div>
      <h3>{task.name}</h3>
      <p>{task.theme}</p>
      <p className="recent-task-card__count">目标 {task.pageCount} 页</p>
      <Link
        className="text-link"
        to={`/tasks/${task.id}`}
        aria-label={`查看任务 ${task.name}`}
      >
        查看详情
      </Link>
    </PaperCard>
  );
}
