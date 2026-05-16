import type {
  ImageProvider,
  ProviderImageResult,
  ProviderPrompt
} from "./provider.ts";

function createResults(
  kind: ProviderImageResult["kind"],
  count: number
): ProviderImageResult[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `${kind}-${index + 1}`,
    url: `/mock/${kind}-${index + 1}.png`,
    kind
  }));
}

export function createDefaultProvider(): ImageProvider {
  return {
    async generateLineArt(input: ProviderPrompt) {
      return createResults("line-art", input.count ?? 1);
    },
    async generateReference(input: ProviderPrompt) {
      return createResults("reference", input.count ?? 1);
    }
  };
}
