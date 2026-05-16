import { TASK_DEFAULTS } from "./taskFactory";
import {
  DEFAULT_PROVIDER_PROFILES,
  type Audience,
  Difficulty,
  ExportBundle,
  GenerationJobStatus,
  GenerationPath,
  PageStatus,
  Platform,
  ProviderProfile,
  Task,
  TaskStatus
} from "../types/task";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isNonNullable<T>(value: T | null): value is T {
  return value !== null;
}

function normalizePlatforms(value: unknown): Platform[] | null {
  if (!Array.isArray(value) || !value.every((item) => item === "etsy" || item === "gumroad")) {
    return null;
  }

  return [...value];
}

function normalizeGenerationMode(value: unknown): GenerationPath | null {
  return value === "direct-line" || value === "reference-to-line" ? value : null;
}

function normalizeGenerationStatus(value: unknown): GenerationJobStatus | null {
  return value === "idle" ||
    value === "queued" ||
    value === "running" ||
    value === "failed" ||
    value === "completed"
    ? value
    : null;
}

function normalizePageStatus(value: unknown): PageStatus | null {
  return value === "kept" ||
    value === "review" ||
    value === "rerun" ||
    value === "removed"
    ? value
    : null;
}

function normalizeTaskStatus(value: unknown): TaskStatus | null {
  return value === "draft" || value === "generating" || value === "review" || value === "ready"
    ? value
    : null;
}

function normalizeAudience(value: unknown): Audience | null {
  return value === "children" || value === "adult" ? value : null;
}

function normalizeDifficulty(value: unknown): Difficulty | null {
  return value === "easy" || value === "medium" || value === "hard" ? value : null;
}

function normalizePages(value: unknown): Task["pages"] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const pages = value.map((page) => {
    if (!isRecord(page)) {
      return null;
    }

    const mode = normalizeGenerationMode(page.generationPath);
    const status = normalizePageStatus(page.status);

    if (
      typeof page.id !== "string" ||
      typeof page.title !== "string" ||
      typeof page.thumbnail !== "string" ||
      (page.assetPath !== undefined && typeof page.assetPath !== "string") ||
      (page.providerImageUrl !== undefined && typeof page.providerImageUrl !== "string") ||
      !status ||
      !mode
    ) {
      return null;
    }

    return {
      id: page.id,
      title: page.title,
      thumbnail: page.thumbnail,
      status,
      generationPath: mode,
      assetPath: page.assetPath,
      providerImageUrl: page.providerImageUrl
    };
  });

  return pages.every(isNonNullable) ? pages : null;
}

function normalizeCopy(value: unknown): Task["copy"] | null {
  if (!isRecord(value)) {
    return null;
  }

  if (
    typeof value.title !== "string" ||
    !isStringArray(value.highlights) ||
    typeof value.description !== "string" ||
    !isStringArray(value.tags) ||
    typeof value.etsyNotes !== "string" ||
    typeof value.gumroadNotes !== "string"
  ) {
    return null;
  }

  return {
    title: value.title,
    highlights: [...value.highlights],
    description: value.description,
    tags: [...value.tags],
    etsyNotes: value.etsyNotes,
    gumroadNotes: value.gumroadNotes
  };
}

function normalizeStyle(value: unknown): Task["style"] | null {
  if (!isRecord(value) || !isStringArray(value.keywords) || !isStringArray(value.referenceImages)) {
    return null;
  }

  return {
    keywords: [...value.keywords],
    referenceImages: [...value.referenceImages]
  };
}

function normalizeGeneration(value: unknown): Task["generation"] | null {
  if (!isRecord(value)) {
    return null;
  }

  const mode = normalizeGenerationMode(value.mode);
  const status = normalizeGenerationStatus(value.status);
  const providerProfileId =
    typeof value.providerProfileId === "string"
      ? value.providerProfileId
      : typeof value.provider === "string"
        ? value.provider
        : TASK_DEFAULTS.generation.providerProfileId;

  if (!mode || !status) {
    return null;
  }

  if (value.errorMessage !== undefined && typeof value.errorMessage !== "string") {
    return null;
  }

  return {
    mode,
    providerProfileId,
    status,
    errorMessage: value.errorMessage
  };
}

function normalizeExportBundle(value: unknown): ExportBundle | null {
  if (!isRecord(value)) {
    return null;
  }

  if (
    typeof value.imagePackReady !== "boolean" ||
    typeof value.pdfReady !== "boolean" ||
    typeof value.zipReady !== "boolean" ||
    typeof value.previewCount !== "number"
  ) {
    return null;
  }

  if (
    (value.pdfPath !== undefined && typeof value.pdfPath !== "string") ||
    (value.zipPath !== undefined && typeof value.zipPath !== "string")
  ) {
    return null;
  }

  return {
    imagePackReady: value.imagePackReady,
    pdfReady: value.pdfReady,
    zipReady: value.zipReady,
    previewCount: value.previewCount,
    pdfPath: value.pdfPath,
    zipPath: value.zipPath
  };
}

function normalizeTask(value: unknown): Task | null {
  if (!isRecord(value)) {
    return null;
  }

  const audience = normalizeAudience(value.audience);
  const difficulty = normalizeDifficulty(value.difficulty);
  const platforms = normalizePlatforms(value.platforms);
  const style = normalizeStyle(value.style);
  const generation = normalizeGeneration(value.generation);
  const status = normalizeTaskStatus(value.status);
  const pages = normalizePages(value.pages);
  const copy = normalizeCopy(value.copy);
  const exportBundle = normalizeExportBundle(value.exportBundle);

  if (
    typeof value.id !== "string" ||
    typeof value.name !== "string" ||
    typeof value.theme !== "string" ||
    typeof value.prompt !== "string" ||
    !audience ||
    !difficulty ||
    typeof value.pageCount !== "number" ||
    !platforms ||
    !style ||
    !generation ||
    !status ||
    typeof value.updatedAt !== "string" ||
    !pages ||
    !copy ||
    !exportBundle
  ) {
    return null;
  }

  return {
    id: value.id,
    name: value.name,
    theme: value.theme,
    prompt: value.prompt,
    audience,
    difficulty,
    pageCount: value.pageCount,
    platforms,
    style,
    generation,
    status,
    updatedAt: value.updatedAt,
    pages,
    copy,
    exportBundle
  };
}

function normalizeProviderType(value: unknown): ProviderProfile["providerType"] | null {
  return value === "default" || value === "custom" ? value : null;
}

function normalizeProviderProfile(value: unknown): ProviderProfile | null {
  if (!isRecord(value)) {
    return null;
  }

  const providerType = normalizeProviderType(value.providerType);

  if (
    typeof value.id !== "string" ||
    typeof value.label !== "string" ||
    !providerType ||
    typeof value.model !== "string" ||
    typeof value.baseUrl !== "string" ||
    typeof value.apiKey !== "string"
  ) {
    return null;
  }

  return {
    id: value.id,
    label: value.label,
    providerType,
    model: value.model,
    baseUrl: value.baseUrl,
    apiKey: value.apiKey
  };
}

export function decodeTaskCollection(payload: unknown): Task[] {
  if (!Array.isArray(payload)) {
    throw new Error("Invalid task payload: expected an array");
  }

  const tasks = payload.map((task) => normalizeTask(task));

  if (!tasks.every(isNonNullable)) {
    throw new Error("Invalid task payload: task shape mismatch");
  }

  return tasks;
}

export function decodeTask(payload: unknown): Task {
  return decodeTaskCollection([payload])[0];
}

export function decodeProviderProfiles(payload: unknown): ProviderProfile[] {
  if (!Array.isArray(payload)) {
    throw new Error("Invalid provider profile payload: expected an array");
  }

  const profiles = payload.map((profile) => normalizeProviderProfile(profile));

  if (!profiles.every(isNonNullable)) {
    throw new Error("Invalid provider profile payload: profile shape mismatch");
  }

  return profiles;
}

export async function fetchTasks(): Promise<Task[]> {
  const response = await fetch("/api/tasks");

  if (!response.ok) {
    throw new Error(`Failed to fetch tasks: ${response.status}`);
  }

  return decodeTaskCollection(await response.json());
}

export async function createTask(task: Task): Promise<Task> {
  const response = await fetch("/api/tasks", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(task)
  });

  if (!response.ok) {
    throw new Error(`Failed to create task: ${response.status}`);
  }

  return decodeTask(await response.json());
}

export async function updateTask(taskId: string, task: Task): Promise<Task> {
  const response = await fetch(`/api/tasks/${taskId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(task)
  });

  if (!response.ok) {
    throw new Error(`Failed to update task: ${response.status}`);
  }

  return decodeTask(await response.json());
}

export async function rerunTaskPage(taskId: string, pageId: string): Promise<Task> {
  const response = await fetch(`/api/tasks/${taskId}/pages/${pageId}/rerun`, {
    method: "POST"
  });

  if (!response.ok) {
    throw new Error(`Failed to rerun task page: ${response.status}`);
  }

  return decodeTask(await response.json());
}

export async function requestTaskGeneration(taskId: string) {
  const response = await fetch(`/api/tasks/${taskId}/generate`, {
    method: "POST"
  });

  if (!response.ok) {
    const payload = (await response.json()) as { error?: string; task?: unknown };

    if (payload.task) {
      return {
        task: decodeTask(payload.task),
        images: [] as unknown[],
        error: payload.error ?? `Failed to request task generation: ${response.status}`
      };
    }

    throw new Error(payload.error ?? `Failed to request task generation: ${response.status}`);
  }

  const payload = (await response.json()) as { task: unknown; images: unknown[] };

  return {
    task: decodeTask(payload.task),
    images: payload.images
  } as { task: Task; images: unknown[]; error?: string };
}

export async function exportTaskPdf(taskId: string): Promise<Task> {
  const response = await fetch(`/api/tasks/${taskId}/export/pdf`, {
    method: "POST"
  });

  if (!response.ok) {
    throw new Error(`Failed to export PDF: ${response.status}`);
  }

  return decodeTask(await response.json());
}

export async function exportTaskZip(taskId: string): Promise<Task> {
  const response = await fetch(`/api/tasks/${taskId}/export/zip`, {
    method: "POST"
  });

  if (!response.ok) {
    throw new Error(`Failed to export ZIP: ${response.status}`);
  }

  return decodeTask(await response.json());
}

export async function fetchProviderProfiles(): Promise<ProviderProfile[]> {
  const response = await fetch("/api/provider-profiles");

  if (!response.ok) {
    throw new Error(`Failed to fetch provider profiles: ${response.status}`);
  }

  return decodeProviderProfiles(await response.json());
}

export async function updateProviderProfile(
  profileId: string,
  profile: ProviderProfile
): Promise<ProviderProfile> {
  const response = await fetch(`/api/provider-profiles/${profileId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(profile)
  });

  if (!response.ok) {
    throw new Error(`Failed to update provider profile: ${response.status}`);
  }

  return normalizeProviderProfile(await response.json()) ?? DEFAULT_PROVIDER_PROFILES[0];
}
