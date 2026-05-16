import type {
  Audience,
  Difficulty,
  ExportBundle,
  GenerationJobStatus,
  GenerationPath,
  Platform,
  ProviderProfileId,
  Task,
  TaskStyleInput
} from "../types/task";

export interface CreateTaskDraftInput {
  theme: string;
  prompt?: string;
  audience: Audience;
  difficulty: Difficulty;
  pageCount: number;
  platforms?: Platform[];
  styleKeywords?: string[];
  generationMode?: GenerationPath;
  providerProfileId?: ProviderProfileId;
}

export const TASK_DEFAULTS = {
  platforms: ["etsy", "gumroad"] as Platform[],
  style: {
    keywords: [],
    referenceImages: []
  } satisfies TaskStyleInput,
  generation: {
    mode: "direct-line" as GenerationPath,
    providerProfileId: "default" as ProviderProfileId,
    status: "idle" as GenerationJobStatus
  },
  exportBundle: {
    imagePackReady: false,
    pdfReady: false,
    zipReady: false,
    previewCount: 0
  } satisfies ExportBundle
} as const;

function createDefaultStyle(keywords: string[] = []) {
  return {
    keywords,
    referenceImages: [...TASK_DEFAULTS.style.referenceImages]
  };
}

function createDefaultGeneration(
  mode = TASK_DEFAULTS.generation.mode,
  providerProfileId = TASK_DEFAULTS.generation.providerProfileId
) {
  return {
    mode,
    providerProfileId,
    status: TASK_DEFAULTS.generation.status
  };
}

function createDefaultExportBundle(): ExportBundle {
  return {
    ...TASK_DEFAULTS.exportBundle
  };
}

export function createTaskDraft(input: CreateTaskDraftInput): Task {
  return {
    id: `task-${Date.now()}`,
    name: `${input.theme}涂色商品包`,
    theme: input.theme,
    prompt: input.prompt ?? "",
    audience: input.audience,
    difficulty: input.difficulty,
    pageCount: input.pageCount,
    platforms: [...(input.platforms ?? TASK_DEFAULTS.platforms)],
    style: createDefaultStyle(input.styleKeywords ?? []),
    generation: createDefaultGeneration(input.generationMode, input.providerProfileId),
    status: "draft",
    updatedAt: new Date().toISOString(),
    pages: [],
    copy: {
      title: "",
      highlights: [],
      description: "",
      tags: [],
      etsyNotes: "",
      gumroadNotes: ""
    },
    exportBundle: createDefaultExportBundle()
  };
}
