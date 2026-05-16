import path from "node:path";

export function getTaskStoreDir(baseDir: string) {
  return path.resolve(baseDir);
}

export function getTaskWorkspaceDir(baseDir: string, taskId: string) {
  return path.join(getTaskStoreDir(baseDir), taskId);
}

export function getTaskFilePath(baseDir: string, taskId: string) {
  return path.join(getTaskStoreDir(baseDir), `${taskId}.json`);
}
