import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { getTaskFilePath, getTaskStoreDir } from "./fileLayout.ts";
import type { TaskRecord, TaskRepository } from "../types.ts";

async function ensureStoreDir(baseDir: string) {
  await mkdir(getTaskStoreDir(baseDir), { recursive: true });
}

export function createTaskRepository(baseDir: string): TaskRepository {
  return {
    async save(task) {
      await ensureStoreDir(baseDir);
      await writeFile(
        getTaskFilePath(baseDir, task.id),
        JSON.stringify(task, null, 2),
        "utf8"
      );
    },
    async load(taskId) {
      try {
        const raw = await readFile(getTaskFilePath(baseDir, taskId), "utf8");
        return JSON.parse(raw) as TaskRecord;
      } catch (error) {
        if (error instanceof Error && "code" in error && error.code === "ENOENT") {
          return null;
        }

        throw error;
      }
    },
    async list() {
      await ensureStoreDir(baseDir);
      const entries = (await readdir(getTaskStoreDir(baseDir), {
        withFileTypes: true
      })) as Array<{ name: string; isFile(): boolean }>;
      const taskFiles = entries
        .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
        .map((entry) => entry.name.replace(/\.json$/, ""));

      const tasks = await Promise.all(taskFiles.map((taskId) => this.load(taskId)));

      return tasks.filter((task): task is TaskRecord => task !== null);
    }
  };
}
