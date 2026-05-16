import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { DEFAULT_PROVIDER_PROFILES } from "../../src/types/task.ts";
import type {
  ProviderProfileRecord,
  ProviderProfileRepository
} from "../types.ts";

function getProviderProfileFilePath(baseDir: string) {
  return join(baseDir, "_config", "provider-profiles.json");
}

async function ensureProfileDir(baseDir: string) {
  await mkdir(dirname(getProviderProfileFilePath(baseDir)), {
    recursive: true
  });
}

function createDefaultProfiles(): ProviderProfileRecord[] {
  return DEFAULT_PROVIDER_PROFILES.map((profile) => ({ ...profile }));
}

async function readProfiles(baseDir: string) {
  try {
    const raw = await readFile(getProviderProfileFilePath(baseDir), "utf8");
    const parsed = JSON.parse(raw) as ProviderProfileRecord[];

    if (!Array.isArray(parsed)) {
      return createDefaultProfiles();
    }

    const defaults = createDefaultProfiles();
    const profiles = defaults.map((profile) => {
      const saved = parsed.find((item) => item.id === profile.id);
      return saved ? { ...saved } : profile;
    });

    return profiles;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return createDefaultProfiles();
    }

    throw error;
  }
}

async function writeProfiles(baseDir: string, profiles: ProviderProfileRecord[]) {
  await ensureProfileDir(baseDir);
  await writeFile(
    getProviderProfileFilePath(baseDir),
    JSON.stringify(profiles, null, 2),
    "utf8"
  );
}

export function createProviderProfileRepository(
  baseDir: string
): ProviderProfileRepository {
  return {
    async list() {
      return readProfiles(baseDir);
    },
    async save(profile) {
      const profiles = await readProfiles(baseDir);
      const nextProfiles = profiles.some((item) => item.id === profile.id)
        ? profiles.map((item) => (item.id === profile.id ? { ...profile } : item))
        : [...profiles, { ...profile }];

      await writeProfiles(baseDir, nextProfiles);
    }
  };
}
