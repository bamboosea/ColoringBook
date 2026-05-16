import { mockTasks } from "../data/mockTasks";
import { decodeTaskCollection } from "./api";
import type { Task } from "../types/task";

const STORAGE_KEY = "coloring-page-workbench/tasks";
const STORAGE_INITIALIZED_KEY = "coloring-page-workbench/tasks-initialized";
const listeners = new Set<TaskStoreListener>();

let cachedTasks: Task[] | null = null;
let cachedStorageValue: string | null | undefined;
let cachedInitializedValue: string | null | undefined;

export type TaskStoreListener = () => void;

function cloneSeedTasks() {
  return JSON.parse(JSON.stringify(mockTasks)) as Task[];
}

function cloneTasks(tasks: Task[]) {
  return JSON.parse(JSON.stringify(tasks)) as Task[];
}

function isStorageInitialized() {
  return window.localStorage.getItem(STORAGE_INITIALIZED_KEY) === "true";
}

function setStorageInitialized() {
  window.localStorage.setItem(STORAGE_INITIALIZED_KEY, "true");
}

function readTasksFromStorage(): Task[] {
  const raw = window.localStorage.getItem(STORAGE_KEY);

  if (!raw) {
    return cloneSeedTasks();
  }

  try {
    const tasks = decodeTaskCollection(JSON.parse(raw));

    if (tasks.length === 0 && !isStorageInitialized()) {
      return cloneSeedTasks();
    }

    return tasks;
  } catch {
    return cloneSeedTasks();
  }
}

function emitTasksChanged() {
  listeners.forEach((listener) => listener());
}

function ensureStorageSubscription() {
  if (typeof window === "undefined") {
    return;
  }

  if ((window as typeof window & { __coloringTaskStoreBound__?: boolean })
    .__coloringTaskStoreBound__) {
    return;
  }

  window.addEventListener("storage", (event) => {
    if (event.key && event.key !== STORAGE_KEY && event.key !== STORAGE_INITIALIZED_KEY) {
      return;
    }

    cachedTasks = readTasksFromStorage();
    cachedStorageValue = window.localStorage.getItem(STORAGE_KEY);
    cachedInitializedValue = window.localStorage.getItem(STORAGE_INITIALIZED_KEY);
    emitTasksChanged();
  });

  (window as typeof window & { __coloringTaskStoreBound__?: boolean })
    .__coloringTaskStoreBound__ = true;
}

export function loadTasks(): Task[] {
  return cloneTasks(readTasksSnapshot());
}

export function readTasksSnapshot(): Task[] {
  ensureStorageSubscription();

  const storageValue = window.localStorage.getItem(STORAGE_KEY);
  const initializedValue = window.localStorage.getItem(STORAGE_INITIALIZED_KEY);

  if (
    cachedTasks &&
    cachedStorageValue === storageValue &&
    cachedInitializedValue === initializedValue
  ) {
    return cachedTasks;
  }

  cachedTasks = readTasksFromStorage();
  cachedStorageValue = storageValue;
  cachedInitializedValue = initializedValue;

  return cachedTasks;
}

export function saveTasks(tasks: Task[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  setStorageInitialized();
  cachedTasks = cloneTasks(tasks);
  cachedStorageValue = window.localStorage.getItem(STORAGE_KEY);
  cachedInitializedValue = window.localStorage.getItem(STORAGE_INITIALIZED_KEY);
  emitTasksChanged();
}

export function subscribeTasks(listener: TaskStoreListener) {
  ensureStorageSubscription();
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}
