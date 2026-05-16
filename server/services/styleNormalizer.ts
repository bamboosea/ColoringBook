export interface NormalizeStyleInput {
  prompt: string;
  theme: string;
  styleKeywords: string[];
  referenceImages?: string[];
}

export interface NormalizedStyleInput {
  combinedPrompt: string;
  styleKeywords: string[];
  referenceImages: string[];
}

export function normalizeStyleInput(
  input: NormalizeStyleInput
): NormalizedStyleInput {
  return {
    combinedPrompt: [input.prompt, input.theme, ...input.styleKeywords]
      .map((item) => item.trim())
      .filter(Boolean)
      .join("，"),
    styleKeywords: input.styleKeywords.map((item) => item.trim()).filter(Boolean),
    referenceImages: [...(input.referenceImages ?? [])]
  };
}
