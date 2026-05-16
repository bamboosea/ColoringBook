import type { Task } from "../../types/task";
import { SectionTitle } from "../common/SectionTitle";
import { RecentTaskCard } from "./RecentTaskCard";

export function RecentTaskBoard({ tasks }: { tasks: Task[] }) {
  return (
    <section className="recent-task-board" aria-label="最近任务看板">
      <div className="section-heading">
        <SectionTitle>最近任务</SectionTitle>
        <p>保留最近几批主题包，方便继续筛页、补文案和导出。</p>
      </div>
      <div className="recent-task-grid">
        {tasks.map((task) => (
          <RecentTaskCard key={task.id} task={task} />
        ))}
      </div>
    </section>
  );
}
