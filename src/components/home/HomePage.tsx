import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchProviderProfiles, updateProviderProfile } from "../../lib/api";
import { createTaskDraft } from "../../lib/taskFactory";
import { createTaskRecord, useTasks } from "../../lib/taskStore";
import { DEFAULT_PROVIDER_PROFILES, type ProviderProfile } from "../../types/task";
import { NewTaskBox } from "./NewTaskBox";
import { NewTaskDrawer, type NewTaskDraftInput } from "./NewTaskDrawer";
import { ProviderSettingsDrawer } from "./ProviderSettingsDrawer";
import { RecentTaskBoard } from "./RecentTaskBoard";

export function HomePage() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [providerProfiles, setProviderProfiles] = useState<ProviderProfile[]>(
    DEFAULT_PROVIDER_PROFILES
  );
  const tasks = useTasks();

  useEffect(() => {
    let cancelled = false;

    fetchProviderProfiles()
      .then((profiles) => {
        if (!cancelled) {
          setProviderProfiles(profiles);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setProviderProfiles(DEFAULT_PROVIDER_PROFILES);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleCreateTask(input: NewTaskDraftInput) {
    if (!input.theme) {
      setOpen(false);
      return;
    }

    const nextTask = createTaskDraft({
      prompt: input.prompt,
      theme: input.theme,
      audience: "children",
      difficulty: input.difficulty,
      pageCount: input.pageCount,
      platforms: input.platforms.length > 0 ? input.platforms : undefined,
      styleKeywords: input.styleKeywords,
      generationMode: input.generationMode,
      providerProfileId: input.providerProfileId
    });
    const createdTask = await createTaskRecord(nextTask);
    setOpen(false);
    navigate(`/tasks/${createdTask.id}`);
  }

  async function handleSaveProviderProfile(profile: ProviderProfile) {
    const savedProfile = await updateProviderProfile(profile.id, profile);

    setProviderProfiles((current) => {
      const exists = current.some((item) => item.id === savedProfile.id);

      if (!exists) {
        return [...current, savedProfile];
      }

      return current.map((item) => (item.id === savedProfile.id ? savedProfile : item));
    });
  }

  return (
    <main className="page-shell page-shell--home">
      <section className="hero-panel" aria-label="创作台主区域">
        <div className="hero-copy">
          <p className="eyebrow">儿童涂色商品工作台</p>
          <h1>今天来做新的涂色商品包</h1>
          <p className="hero-description">
            像在工作台上整理一套准备上架的商品，把主题、平台、页数和风格一次排好。
          </p>
        </div>
        <NewTaskBox onOpen={() => setOpen(true)} onOpenSettings={() => setSettingsOpen(true)} />
      </section>
      <RecentTaskBoard tasks={tasks} />
      <NewTaskDrawer
        open={open}
        onClose={() => setOpen(false)}
        onSubmit={handleCreateTask}
        providerProfiles={providerProfiles}
      />
      <ProviderSettingsDrawer
        open={settingsOpen}
        profiles={providerProfiles}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveProviderProfile}
      />
    </main>
  );
}
