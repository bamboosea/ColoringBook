import type { ProviderProfile } from "../../src/types/task.ts";

export interface ProviderPrompt {
  prompt: string;
  count?: number;
  references?: string[];
}

export interface ProviderImageResult {
  id: string;
  url: string;
  kind: "line-art" | "reference";
}

export interface ImageProvider {
  generateLineArt(
    input: ProviderPrompt,
    config: ProviderProfile
  ): Promise<ProviderImageResult[]>;
  generateReference(
    input: ProviderPrompt,
    config: ProviderProfile
  ): Promise<ProviderImageResult[]>;
}
