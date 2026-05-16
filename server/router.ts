import type { IncomingMessage, ServerResponse } from "node:http";
import { createExportRoute } from "./routes/export.ts";
import { createGenerateRoute } from "./routes/generate.ts";
import { createProviderProfilesRoute } from "./routes/providerProfiles.ts";
import { createTasksRoute } from "./routes/tasks.ts";
import { createDefaultProvider } from "./services/defaultProvider.ts";
import { createTaskRepository } from "./store/taskRepository.ts";
import { createProviderProfileRepository } from "./store/providerProfileRepository.ts";

function sendJson(response: ServerResponse, statusCode: number, body: unknown) {
  response.statusCode = statusCode;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.end(JSON.stringify(body));
}

export function createRouter(taskBaseDir = "tmp/tasks") {
  const repo = createTaskRepository(taskBaseDir);
  const providerProfilesRepo = createProviderProfileRepository(taskBaseDir);
  const provider = createDefaultProvider();
  const handleTasksRoute = createTasksRoute(repo);
  const handleProviderProfilesRoute = createProviderProfilesRoute(providerProfilesRepo);
  const handleGenerateRoute = createGenerateRoute(
    repo,
    providerProfilesRepo,
    provider,
    taskBaseDir
  );
  const handleExportRoute = createExportRoute(repo, taskBaseDir);

  return async function router(
    request: IncomingMessage,
    response: ServerResponse
  ) {
    const handled = await handleTasksRoute(request, response);

    if (handled) {
      return;
    }

    const providerProfilesHandled = await handleProviderProfilesRoute(request, response);

    if (providerProfilesHandled) {
      return;
    }

    const generateHandled = await handleGenerateRoute(request, response);

    if (generateHandled) {
      return;
    }

    const exportHandled = await handleExportRoute(request, response);

    if (exportHandled) {
      return;
    }

    sendJson(response, 404, {
      error: "Not Found"
    });
  };
}
