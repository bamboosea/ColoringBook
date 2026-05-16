import type { IncomingMessage, ServerResponse } from "node:http";
import type { TaskRepository } from "../types.ts";
import { exportPdf } from "../services/export/pdfExporter.ts";
import { exportZip } from "../services/export/zipExporter.ts";

function sendJson(response: ServerResponse, statusCode: number, body: unknown) {
  response.statusCode = statusCode;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.end(JSON.stringify(body));
}

export function createExportRoute(repo: TaskRepository, taskBaseDir: string) {
  return async function handleExportRoute(
    request: IncomingMessage,
    response: ServerResponse
  ) {
    const url = new URL(request.url ?? "/", "http://127.0.0.1");
    const pdfMatch = url.pathname.match(/^\/api\/tasks\/([^/]+)\/export\/pdf$/);
    const zipMatch = url.pathname.match(/^\/api\/tasks\/([^/]+)\/export\/zip$/);

    if (pdfMatch && request.method === "POST") {
      const taskId = decodeURIComponent(pdfMatch[1]);
      const task = await repo.load(taskId);

      if (!task) {
        sendJson(response, 404, { error: "Task not found" });
        return true;
      }

      const result = await exportPdf(task, taskBaseDir);
      const nextTask = {
        ...task,
        updatedAt: new Date().toISOString(),
        exportBundle: {
          ...task.exportBundle,
          ...result
        }
      };

      await repo.save(nextTask);
      sendJson(response, 200, nextTask);
      return true;
    }

    if (zipMatch && request.method === "POST") {
      const taskId = decodeURIComponent(zipMatch[1]);
      const task = await repo.load(taskId);

      if (!task) {
        sendJson(response, 404, { error: "Task not found" });
        return true;
      }

      const result = await exportZip(task, taskBaseDir);
      const nextTask = {
        ...task,
        updatedAt: new Date().toISOString(),
        exportBundle: {
          ...task.exportBundle,
          ...result
        }
      };

      await repo.save(nextTask);
      sendJson(response, 200, nextTask);
      return true;
    }

    return false;
  };
}
