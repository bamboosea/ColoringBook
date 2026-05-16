import { mkdir, writeFile } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import path from "node:path";
import { DEFAULT_PROVIDER_PROFILES } from "../../src/types/task.ts";
import type { PageAsset } from "../../src/types/task.ts";
import { createPageArtwork, renderArtworkToSvg } from "../services/artwork.ts";
import { runLineArtPipeline } from "../services/lineArtPipeline.ts";
import type { ImageProvider } from "../services/provider.ts";
import { getTaskWorkspaceDir } from "../store/fileLayout.ts";
import type { ProviderProfileRepository, TaskRepository } from "../types.ts";

function sendJson(response: ServerResponse, statusCode: number, body: unknown) {
  response.statusCode = statusCode;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.end(JSON.stringify(body));
}

function validateProviderProfile(profile: { label: string; model: string; baseUrl: string }) {
  if (!profile.label.trim()) {
    return "供应商档案名称不能为空";
  }

  if (!profile.model.trim()) {
    return "模型名称不能为空";
  }

  try {
    const parsed = new URL(profile.baseUrl);

    if (!/^https?:$/.test(parsed.protocol)) {
      return "接口地址必须使用 http 或 https";
    }
  } catch {
    return "接口地址格式不正确";
  }

  return null;
}

function findTaskPageIndex(task: Awaited<ReturnType<TaskRepository["load"]>>, pageId: string) {
  if (!task) {
    return -1;
  }

  return task.pages.findIndex((page) => page.id === pageId);
}

export function createGenerateRoute(
  repo: TaskRepository,
  providerProfilesRepo: ProviderProfileRepository,
  provider: ImageProvider,
  taskBaseDir: string
) {
  async function saveFailedTask(
    task: NonNullable<Awaited<ReturnType<TaskRepository["load"]>>>,
    errorMessage: string
  ) {
    const failedTask = {
      ...task,
      updatedAt: new Date().toISOString(),
      status: "generating" as const,
      generation: {
        ...task.generation,
        status: "failed" as const,
        errorMessage
      }
    };

    await repo.save(failedTask);
    return failedTask;
  }

  async function persistGeneratedPages(
    task: NonNullable<Awaited<ReturnType<TaskRepository["load"]>>>,
    images: Awaited<ReturnType<typeof runLineArtPipeline>>
  ): Promise<PageAsset[]> {
    const pagesDir = path.join(getTaskWorkspaceDir(taskBaseDir, task.id), "pages");
    await mkdir(pagesDir, { recursive: true });

    return Promise.all(
      images.map(async (image, index) => {
        const fileName = `page-${String(index + 1).padStart(2, "0")}.svg`;
        const filePath = path.join(pagesDir, fileName);
        const title = task.pages[index]?.title ?? `${task.theme} 第 ${index + 1} 页`;
        const status = task.pages[index]?.status ?? "review";
        const artwork = createPageArtwork(task, { title }, index);

        await writeFile(filePath, renderArtworkToSvg(artwork), "utf8");

        return {
          id: `${task.id}-page-${index + 1}`,
          title,
          thumbnail: `/generated/${task.id}/pages/${fileName}`,
          status,
          generationPath: task.generation.mode,
          assetPath: filePath,
          providerImageUrl: image.url
        } satisfies PageAsset;
      })
    );
  }

  return async function handleGenerateRoute(request: IncomingMessage, response: ServerResponse) {
    const url = new URL(request.url ?? "/", "http://127.0.0.1");
    const taskGenerateMatch = url.pathname.match(/^\/api\/tasks\/([^/]+)\/generate$/);
    const pageRerunMatch = url.pathname.match(/^\/api\/tasks\/([^/]+)\/pages\/([^/]+)\/rerun$/);

    if (taskGenerateMatch && request.method === "POST") {
      const taskId = decodeURIComponent(taskGenerateMatch[1]);
      const task = await repo.load(taskId);

      if (!task) {
        sendJson(response, 404, { error: "Task not found" });
        return true;
      }

      const providerProfiles = await providerProfilesRepo.list();
      const providerProfile =
        providerProfiles.find((profile) => profile.id === task.generation.providerProfileId) ??
        DEFAULT_PROVIDER_PROFILES[0];
      const providerProfileError = validateProviderProfile(providerProfile);

      if (providerProfileError) {
        const failedTask = await saveFailedTask(task, providerProfileError);
        sendJson(response, 400, { error: providerProfileError, task: failedTask });
        return true;
      }

      try {
        const images = await runLineArtPipeline(task, provider, providerProfile);
        const pages = await persistGeneratedPages(task, images);
        const nextTask = {
          ...task,
          updatedAt: new Date().toISOString(),
          status: "review" as const,
          generation: {
            ...task.generation,
            status: "completed" as const,
            errorMessage: undefined
          },
          pages,
          exportBundle: {
            ...task.exportBundle,
            imagePackReady: pages.length > 0,
            pdfReady: false,
            zipReady: false,
            pdfPath: undefined,
            zipPath: undefined,
            previewCount: pages.length
          }
        };

        await repo.save(nextTask);
        sendJson(response, 200, { task: nextTask, images });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "生成失败，请检查供应商配置后重试";
        const failedTask = await saveFailedTask(task, message);
        sendJson(response, 500, { error: message, task: failedTask });
      }

      return true;
    }

    if (pageRerunMatch && request.method === "POST") {
      const taskId = decodeURIComponent(pageRerunMatch[1]);
      const pageId = decodeURIComponent(pageRerunMatch[2]);
      const task = await repo.load(taskId);

      if (!task) {
        sendJson(response, 404, { error: "Task not found" });
        return true;
      }

      const pageIndex = findTaskPageIndex(task, pageId);

      if (pageIndex < 0) {
        sendJson(response, 404, { error: "Page not found" });
        return true;
      }

      const nextTask = {
        ...task,
        updatedAt: new Date().toISOString(),
        status: "generating" as const,
        generation: {
          ...task.generation,
          status: "running" as const,
          errorMessage: undefined
        },
        pages: task.pages.map((page) =>
          page.id === pageId ? { ...page, status: "rerun" as const } : page
        )
      };

      await repo.save(nextTask);
      sendJson(response, 200, nextTask);
      return true;
    }

    return false;
  };
}
