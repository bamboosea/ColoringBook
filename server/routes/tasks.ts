import type { IncomingMessage, ServerResponse } from "node:http";
import type { TaskRecord, TaskRepository } from "../types.ts";

function sendJson(response: ServerResponse, statusCode: number, body: unknown) {
  response.statusCode = statusCode;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.end(JSON.stringify(body));
}

async function readJson<T>(request: IncomingMessage): Promise<T> {
  const chunks: Uint8Array[] = [];

  for await (const chunk of request) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }

  const raw = Buffer.concat(chunks).toString("utf8");

  return JSON.parse(raw) as T;
}

function isTaskRecord(value: unknown): value is TaskRecord {
  return value !== null && typeof value === "object" && "id" in value;
}

export function createTasksRoute(repo: TaskRepository) {
  return async function handleTasksRoute(
    request: IncomingMessage,
    response: ServerResponse
  ) {
    const url = new URL(request.url ?? "/", "http://127.0.0.1");
    const taskIdMatch = url.pathname.match(/^\/api\/tasks\/([^/]+)$/);

    if (url.pathname === "/api/tasks") {
      if (request.method === "GET") {
        const tasks = await repo.list();
        sendJson(response, 200, tasks);
        return true;
      }

      if (request.method === "POST") {
        const task = await readJson<TaskRecord>(request);

        if (!isTaskRecord(task)) {
          sendJson(response, 400, { error: "Invalid task payload" });
          return true;
        }

        await repo.save(task);
        sendJson(response, 201, task);
        return true;
      }

      sendJson(response, 405, { error: "Method Not Allowed" });
      return true;
    }

    if (taskIdMatch) {
      const taskId = decodeURIComponent(taskIdMatch[1]);

      if (request.method === "PUT") {
        const task = await readJson<TaskRecord>(request);

        if (!isTaskRecord(task) || task.id !== taskId) {
          sendJson(response, 400, { error: "Invalid task payload" });
          return true;
        }

        await repo.save(task);
        sendJson(response, 200, task);
        return true;
      }

      sendJson(response, 405, { error: "Method Not Allowed" });
      return true;
    }

    return false;
  };
}
