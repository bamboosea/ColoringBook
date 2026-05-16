import type { Task } from "../../types/task";
import { CopyFieldCard } from "./CopyFieldCard";

type ProductCopyPanelProps = {
  task: Task;
  onUpdateCopy: (patch: Partial<Task["copy"]>) => void;
};

export function ProductCopyPanel({ task, onUpdateCopy }: ProductCopyPanelProps) {
  return (
    <section className="task-panel-stack" aria-label="商品文案工作区">
      <CopyFieldCard
        label="商品标题"
        control={
          <input
            aria-label="商品标题"
            value={task.copy.title}
            onChange={(event) => onUpdateCopy({ title: event.target.value })}
          />
        }
      >
        保持标题直白，突出主题、受众与可打印属性。
      </CopyFieldCard>
      <CopyFieldCard
        label="商品描述"
        control={
          <textarea
            aria-label="商品描述"
            value={task.copy.description}
            onChange={(event) => onUpdateCopy({ description: event.target.value })}
          />
        }
      >
        这里可以整理卖点、下载形式和适合的使用场景。
      </CopyFieldCard>
    </section>
  );
}
