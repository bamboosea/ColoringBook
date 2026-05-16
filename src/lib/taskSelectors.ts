import type { Task } from "../types/task";

export interface TaskProgressStats {
  targetPageCount: number;
  keptPageCount: number;
}

export function getKeptPageCount(task: Task) {
  return task.pages.filter((page) => page.status === "kept").length;
}

export function getTaskProgressStats(task: Task): TaskProgressStats {
  return {
    targetPageCount: task.pageCount,
    keptPageCount: getKeptPageCount(task)
  };
}

export function getTaskProgressLabel(task: Task) {
  const stats = getTaskProgressStats(task);
  return `目标 ${stats.targetPageCount} 页 / 已保留 ${stats.keptPageCount} 页`;
}
