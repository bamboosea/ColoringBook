import { useSyncExternalStore } from "react";
import {
  createTask,
  exportTaskPdf,
  exportTaskZip,
  fetchTasks,
  requestTaskGeneration,
  rerunTaskPage,
  updateTask
} from "./api";
import {
  loadTasks,
  readTasksSnapshot,
  saveTasks,
  subscribeTasks,
  type TaskStoreListener
} from "./storage";
import type { PageStatus, Task } from "../types/task";

function subscribe(onStoreChange: TaskStoreListener) {
  return subscribeTasks(onStoreChange);
}

function getSnapshot() {
  return readTasksSnapshot();
}

export function useTasks() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function useTask(taskId: string | undefined) {
  const tasks = useTasks();

  return tasks.find((task) => task.id === taskId) ?? null;
}

export function replaceTaskCollection(tasks: Task[]) {
  saveTasks(tasks);
  return loadTasks();
}

export async function fetchTaskCollection() {
  const tasks = await fetchTasks();
  return replaceTaskCollection(tasks);
}

export function saveTaskCollection(tasks: Task[]) {
  return replaceTaskCollection(tasks);
}

export async function createTaskRecord(task: Task) {
  const createdTask = await createTask(task);
  const currentTasks = loadTasks().filter((item) => item.id !== createdTask.id);

  replaceTaskCollection([createdTask, ...currentTasks]);
  return createdTask;
}

export async function generateTaskRecord(taskId: string) {
  const { task } = await requestTaskGeneration(taskId);
  const currentTasks = loadTasks();
  const nextTasks = currentTasks.map((item) => (item.id === taskId ? task : item));

  return replaceTaskCollection(nextTasks).find((item) => item.id === taskId) ?? null;
}

export async function updateTaskPageStatus(
  taskId: string,
  pageId: string,
  status: PageStatus
) {
  const currentTasks = loadTasks();
  const currentTask = currentTasks.find((task) => task.id === taskId);

  if (!currentTask) {
    return null;
  }

  const nextTask: Task = {
    ...currentTask,
    updatedAt: new Date().toISOString(),
    pages: currentTask.pages.map((page) =>
      page.id === pageId ? { ...page, status } : page
    )
  };
  const savedTask = await updateTask(taskId, nextTask);
  const nextTasks = currentTasks.map((task) =>
    task.id === taskId ? savedTask : task
  );

  return replaceTaskCollection(nextTasks).find((task) => task.id === taskId) ?? null;
}

export async function rerunTaskPageRecord(taskId: string, pageId: string) {
  const savedTask = await rerunTaskPage(taskId, pageId);
  const currentTasks = loadTasks();
  const nextTasks = currentTasks.map((task) =>
    task.id === taskId ? savedTask : task
  );

  return replaceTaskCollection(nextTasks).find((task) => task.id === taskId) ?? null;
}

export async function updateTaskCopy(
  taskId: string,
  patch: Partial<Task["copy"]>
) {
  const currentTasks = loadTasks();
  const currentTask = currentTasks.find((task) => task.id === taskId);

  if (!currentTask) {
    return null;
  }

  const nextTask: Task = {
    ...currentTask,
    updatedAt: new Date().toISOString(),
    copy: {
      ...currentTask.copy,
      ...patch
    }
  };
  const savedTask = await updateTask(taskId, nextTask);
  const nextTasks = currentTasks.map((task) =>
    task.id === taskId ? savedTask : task
  );

  return replaceTaskCollection(nextTasks).find((task) => task.id === taskId) ?? null;
}

export async function exportTaskPdfRecord(taskId: string) {
  const savedTask = await exportTaskPdf(taskId);
  const currentTasks = loadTasks();
  const nextTasks = currentTasks.map((task) =>
    task.id === taskId ? savedTask : task
  );

  return replaceTaskCollection(nextTasks).find((task) => task.id === taskId) ?? null;
}

export async function exportTaskZipRecord(taskId: string) {
  const savedTask = await exportTaskZip(taskId);
  const currentTasks = loadTasks();
  const nextTasks = currentTasks.map((task) =>
    task.id === taskId ? savedTask : task
  );

  return replaceTaskCollection(nextTasks).find((task) => task.id === taskId) ?? null;
}
