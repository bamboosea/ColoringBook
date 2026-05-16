export type Audience = "children" | "adult";
export type Difficulty = "easy" | "medium" | "hard";
export type TaskStatus = "draft" | "generating" | "review" | "ready";
export type PageStatus = "kept" | "review" | "rerun" | "removed";
export type GenerationPath = "direct-line" | "reference-to-line";
export type Platform = "etsy" | "gumroad";
export type ProviderType = "default" | "custom";
export type ProviderProfileId = string;
export type GenerationJobStatus =
  | "idle"
  | "queued"
  | "running"
  | "failed"
  | "completed";

export interface ProviderProfile {
  id: ProviderProfileId;
  label: string;
  providerType: ProviderType;
  model: string;
  baseUrl: string;
  apiKey: string;
}

export interface PageAsset {
  id: string;
  title: string;
  thumbnail: string;
  status: PageStatus;
  generationPath: GenerationPath;
  assetPath?: string;
  providerImageUrl?: string;
}

export interface ProductCopy {
  title: string;
  highlights: string[];
  description: string;
  tags: string[];
  etsyNotes: string;
  gumroadNotes: string;
}

export interface TaskStyleInput {
  keywords: string[];
  referenceImages: string[];
}

export interface TaskGenerationConfig {
  mode: GenerationPath;
  providerProfileId: ProviderProfileId;
  status: GenerationJobStatus;
  errorMessage?: string;
}

export interface ExportBundle {
  imagePackReady: boolean;
  pdfReady: boolean;
  zipReady: boolean;
  previewCount: number;
  pdfPath?: string;
  zipPath?: string;
}

export interface Task {
  id: string;
  name: string;
  theme: string;
  prompt: string;
  audience: Audience;
  difficulty: Difficulty;
  pageCount: number;
  platforms: Platform[];
  style: TaskStyleInput;
  generation: TaskGenerationConfig;
  status: TaskStatus;
  updatedAt: string;
  pages: PageAsset[];
  copy: ProductCopy;
  exportBundle: ExportBundle;
}

export const DEFAULT_PROVIDER_PROFILES: ProviderProfile[] = [
  {
    id: "default",
    label: "默认档案",
    providerType: "default",
    model: "gpt-image-1",
    baseUrl: "https://api.openai.com/v1",
    apiKey: ""
  },
  {
    id: "custom",
    label: "自定义档案",
    providerType: "custom",
    model: "",
    baseUrl: "",
    apiKey: ""
  }
];
