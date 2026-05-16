// @vitest-environment node

import { expect, test } from "vitest";
import { normalizeStyleInput } from "../services/styleNormalizer";

test("系统提示词、主题与风格词合并为统一生成提示", () => {
  const result = normalizeStyleInput({
    prompt: "儿童向粗线条",
    theme: "春日兔子花园",
    styleKeywords: ["cut paper", "simple outline"]
  });

  expect(result.combinedPrompt).toContain("春日兔子花园");
  expect(result.combinedPrompt).toContain("simple outline");
  expect(result.styleKeywords).toEqual(["cut paper", "simple outline"]);
});

test("会过滤空白风格词并保留参考图列表", () => {
  const result = normalizeStyleInput({
    prompt: "成人向森林线稿",
    theme: "蘑菇与月夜",
    styleKeywords: [" calm composition ", "", "  "],
    referenceImages: ["/refs/mushroom-1.png"]
  });

  expect(result.styleKeywords).toEqual(["calm composition"]);
  expect(result.referenceImages).toEqual(["/refs/mushroom-1.png"]);
});
