import type { ProviderProfile } from "../../src/types/task.ts";
import type { TaskRecord } from "../types.ts";
import type { ImageProvider, ProviderImageResult } from "./provider.ts";
import { normalizeStyleInput } from "./styleNormalizer.ts";

export async function runLineArtPipeline(
  task: TaskRecord,
  provider: ImageProvider,
  providerProfile: ProviderProfile
): Promise<ProviderImageResult[]> {
  const normalized = normalizeStyleInput({
    prompt: task.prompt,
    theme: task.theme,
    styleKeywords: task.style.keywords,
    referenceImages: task.style.referenceImages
  });

  if (task.generation.mode === "direct-line") {
    return provider.generateLineArt(
      {
        prompt: normalized.combinedPrompt,
        count: task.pageCount,
        references: normalized.referenceImages
      },
      providerProfile
    );
  }

  const references = await provider.generateReference(
    {
      prompt: normalized.combinedPrompt,
      count: task.pageCount,
      references: normalized.referenceImages
    },
    providerProfile
  );

  return references.map((item, index) => ({
    id: `line-art-${index + 1}`,
    url: item.url.replace("/mock/reference-", "/mock/line-art-from-reference-"),
    kind: "line-art" as const
  }));
}
