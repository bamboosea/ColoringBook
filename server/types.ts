import type { ProviderProfile, Task } from "../src/types/task";

export type TaskRecord = Task;
export type ProviderProfileRecord = ProviderProfile;

export interface TaskRepository {
  save(task: TaskRecord): Promise<void>;
  load(taskId: string): Promise<TaskRecord | null>;
  list(): Promise<TaskRecord[]>;
}

export interface ProviderProfileRepository {
  list(): Promise<ProviderProfileRecord[]>;
  save(profile: ProviderProfileRecord): Promise<void>;
}
