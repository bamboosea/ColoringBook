import type {
  Difficulty,
  GenerationPath,
  Platform,
  ProviderProfile,
  ProviderProfileId
} from "../../types/task";
import type { FormEvent } from "react";
import { DEFAULT_PROVIDER_PROFILES } from "../../types/task";
import { PaperCard } from "../common/PaperCard";
import { SectionTitle } from "../common/SectionTitle";
import { StickerButton } from "../common/StickerButton";

export type NewTaskDraftInput = {
  prompt: string;
  theme: string;
  difficulty: Difficulty;
  pageCount: number;
  platforms: Platform[];
  styleKeywords: string[];
  generationMode: GenerationPath;
  providerProfileId: ProviderProfileId;
};

type NewTaskDrawerProps = {
  open: boolean;
  onClose: () => void;
  onSubmit?: (input: NewTaskDraftInput) => void;
  providerProfiles?: ProviderProfile[];
};

function normalizePlatforms(values: FormDataEntryValue[]): Platform[] {
  return values.filter((value): value is Platform => {
    return value === "etsy" || value === "gumroad";
  });
}

function normalizeStyleKeywords(value: string) {
  return value
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizePageCount(value: FormDataEntryValue | null) {
  const pageCount = Number(value ?? 12);

  if (!Number.isFinite(pageCount) || pageCount < 1) {
    return 12;
  }

  return Math.floor(pageCount);
}

function normalizeGenerationMode(value: FormDataEntryValue | null): GenerationPath {
  return value === "reference-to-line" ? "reference-to-line" : "direct-line";
}

function normalizeProviderProfileId(
  value: FormDataEntryValue | null,
  providerProfiles: ProviderProfile[]
): ProviderProfileId {
  const providerProfileId = String(value ?? DEFAULT_PROVIDER_PROFILES[0].id);

  return providerProfiles.some((profile) => profile.id === providerProfileId)
    ? providerProfileId
    : DEFAULT_PROVIDER_PROFILES[0].id;
}

export function NewTaskDrawer({
  open,
  onClose,
  onSubmit,
  providerProfiles = DEFAULT_PROVIDER_PROFILES
}: NewTaskDrawerProps) {
  if (!open) {
    return null;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const theme = String(formData.get("theme") ?? "").trim();
    const prompt = String(formData.get("prompt") ?? "").trim();
    const difficulty = String(formData.get("difficulty") ?? "easy") as Difficulty;
    const platforms = normalizePlatforms(formData.getAll("platforms"));
    const pageCount = normalizePageCount(formData.get("pageCount"));
    const styleKeywords = normalizeStyleKeywords(String(formData.get("styleKeywords") ?? ""));
    const generationMode = normalizeGenerationMode(formData.get("generationMode"));
    const providerProfileId = normalizeProviderProfileId(
      formData.get("providerProfileId"),
      providerProfiles
    );

    onSubmit?.({
      prompt,
      theme,
      difficulty,
      pageCount,
      platforms,
      styleKeywords,
      generationMode,
      providerProfileId
    });
  }

  return (
    <PaperCard as="section" className="task-drawer" aria-label="新建任务配置卡组">
      <div className="section-heading">
        <SectionTitle>新建任务配置卡组</SectionTitle>
        <p>先定主题，再把页数、平台和风格配好，后面的生成就能直接带着商品结构往前走。</p>
      </div>
      <form className="task-form" onSubmit={handleSubmit}>
        <label className="field-stack">
          <span>系统提示词</span>
          <textarea
            aria-label="系统提示词"
            rows={5}
            name="prompt"
            placeholder="例如：围绕春日花园里的动物和手工装饰，生成适合儿童上色的黑白线稿。"
          />
        </label>
        <label className="field-stack">
          <span>商品主题</span>
          <input
            aria-label="商品主题"
            type="text"
            name="theme"
            placeholder="例如：海底小丑鱼"
          />
        </label>
        <label className="field-stack">
          <span>目标平台</span>
          <select aria-label="目标平台" name="platforms" multiple defaultValue={["etsy", "gumroad"]}>
            <option value="etsy">Etsy</option>
            <option value="gumroad">Gumroad</option>
          </select>
        </label>
        <label className="field-stack">
          <span>页数</span>
          <input aria-label="页数" type="number" name="pageCount" min={1} defaultValue={12} />
        </label>
        <label className="field-stack">
          <span>风格关键词</span>
          <textarea
            aria-label="风格关键词"
            name="styleKeywords"
            rows={3}
            placeholder="例如：bold outline, cut paper, playful composition"
          />
        </label>
        <label className="field-stack">
          <span>生成流程</span>
          <select aria-label="生成流程" defaultValue="direct-line" name="generationMode">
            <option value="direct-line">直接线稿</option>
            <option value="reference-to-line">参考图转线稿</option>
          </select>
        </label>
        <label className="field-stack">
          <span>供应商档案</span>
          <select
            aria-label="供应商档案"
            name="providerProfileId"
            defaultValue={DEFAULT_PROVIDER_PROFILES[0].id}
          >
            {providerProfiles.map((profile) => (
              <option key={profile.id} value={profile.id}>
                {profile.label}
              </option>
            ))}
          </select>
        </label>
        <p className="helper-text">
          任务里只保存档案引用，API Key 只保存在全局供应商设置里。
        </p>
        <label className="field-stack">
          <span>难度档位</span>
          <select aria-label="难度档位" defaultValue="easy" name="difficulty">
            <option value="easy">简单</option>
            <option value="medium">中等</option>
            <option value="hard">复杂</option>
          </select>
        </label>
        <div className="button-row">
          <StickerButton type="submit">创建任务</StickerButton>
          <StickerButton type="button" className="sticker-button--secondary" onClick={onClose}>
            收起
          </StickerButton>
        </div>
      </form>
    </PaperCard>
  );
}
