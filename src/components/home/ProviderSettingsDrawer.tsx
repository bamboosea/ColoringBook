import { useEffect, useMemo, useState } from "react";
import { DEFAULT_PROVIDER_PROFILES } from "../../types/task";
import type { ProviderProfile } from "../../types/task";
import { PaperCard } from "../common/PaperCard";
import { SectionTitle } from "../common/SectionTitle";
import { StickerButton } from "../common/StickerButton";

type ProviderSettingsDrawerProps = {
  open: boolean;
  profiles: ProviderProfile[];
  onClose: () => void;
  onSave: (profile: ProviderProfile) => Promise<void>;
};

function createProfileMap(profiles: ProviderProfile[]) {
  const map = new Map<string, ProviderProfile>();

  for (const profile of profiles) {
    map.set(profile.id, { ...profile });
  }

  for (const profile of DEFAULT_PROVIDER_PROFILES) {
    if (!map.has(profile.id)) {
      map.set(profile.id, { ...profile });
    }
  }

  return Object.fromEntries(map.entries()) as Record<string, ProviderProfile>;
}

function validateProviderProfile(profile: ProviderProfile) {
  if (!profile.label.trim()) {
    return "档案名称不能为空。";
  }

  if (!profile.model.trim()) {
    return "模型名称不能为空。";
  }

  try {
    const parsed = new URL(profile.baseUrl);

    if (!/^https?:$/.test(parsed.protocol)) {
      return "接口地址必须使用 http 或 https。";
    }
  } catch {
    return "接口地址格式不正确。";
  }

  return null;
}

export function ProviderSettingsDrawer({
  open,
  profiles,
  onClose,
  onSave
}: ProviderSettingsDrawerProps) {
  const [activeProfileId, setActiveProfileId] = useState("default");
  const [drafts, setDrafts] = useState<Record<string, ProviderProfile>>(() =>
    createProfileMap(profiles)
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setDrafts(createProfileMap(profiles));
  }, [profiles]);

  const activeProfile = useMemo(() => {
    return drafts[activeProfileId] ?? drafts.default ?? DEFAULT_PROVIDER_PROFILES[0];
  }, [activeProfileId, drafts]);

  if (!open) {
    return null;
  }

  function updateField(field: keyof ProviderProfile, value: string) {
    setMessage(null);
    setDrafts((current) => ({
      ...current,
      [activeProfile.id]: {
        ...activeProfile,
        [field]: value
      }
    }));
  }

  async function handleSave() {
    const validationError = validateProviderProfile(activeProfile);

    if (validationError) {
      setMessage(validationError);
      return;
    }

    setSaving(true);
    setMessage(null);

    try {
      await onSave(activeProfile);
      setMessage("当前档案已保存。");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "保存失败，请稍后重试。");
    } finally {
      setSaving(false);
    }
  }

  return (
    <PaperCard as="section" className="task-drawer" aria-label="供应商设置">
      <div className="section-heading">
        <SectionTitle>供应商设置</SectionTitle>
        <p>统一维护全局供应商档案。任务里只引用档案，不保存 API Key。</p>
      </div>
      <div className="task-tabs" role="tablist" aria-label="供应商档案切换">
        {profiles.map((profile) => (
          <button
            key={profile.id}
            type="button"
            role="tab"
            aria-selected={profile.id === activeProfileId}
            className="task-tabs__button"
            onClick={() => {
              setActiveProfileId(profile.id);
              setMessage(null);
            }}
          >
            {profile.label}
          </button>
        ))}
      </div>
      <div className="task-form">
        <label className="field-stack">
          <span>档案名称</span>
          <input
            aria-label="档案名称"
            type="text"
            value={activeProfile.label}
            onChange={(event) => updateField("label", event.target.value)}
          />
        </label>
        <label className="field-stack">
          <span>模型名称</span>
          <input
            aria-label="模型名称"
            type="text"
            value={activeProfile.model}
            onChange={(event) => updateField("model", event.target.value)}
          />
        </label>
        <label className="field-stack">
          <span>接口地址</span>
          <input
            aria-label="接口地址"
            type="text"
            value={activeProfile.baseUrl}
            onChange={(event) => updateField("baseUrl", event.target.value)}
          />
        </label>
        <label className="field-stack">
          <span>API Key</span>
          <input
            aria-label="API Key"
            type="password"
            value={activeProfile.apiKey}
            onChange={(event) => updateField("apiKey", event.target.value)}
          />
        </label>
        {message ? <p className="helper-text">{message}</p> : null}
        <div className="button-row">
          <StickerButton type="button" onClick={handleSave} disabled={saving}>
            {saving ? "保存中..." : "保存当前档案"}
          </StickerButton>
          <StickerButton type="button" className="sticker-button--secondary" onClick={onClose}>
            收起
          </StickerButton>
        </div>
      </div>
    </PaperCard>
  );
}
