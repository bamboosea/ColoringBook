// @vitest-environment node

import { createServer } from "node:http";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, expect, test } from "vitest";
import { createRouter } from "../router";
import type { ProviderProfileRecord } from "../types";

const tempDirs: string[] = [];

async function createTempTaskDir() {
  const tempDir = await mkdtemp(path.join(os.tmpdir(), "coloring-page-provider-route-"));
  tempDirs.push(tempDir);
  return tempDir;
}

async function withServer<T>(
  taskBaseDir: string,
  run: (baseUrl: string) => Promise<T>
) {
  const server = createServer(createRouter(taskBaseDir));

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve());
  });

  const address = server.address();

  if (!address || typeof address === "string") {
    throw new Error("Failed to resolve test server address");
  }

  try {
    return await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });
  }
}

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((tempDir) => rm(tempDir, { recursive: true, force: true }))
  );
});

test("GET /api/provider-profiles 返回默认与自定义档案", async () => {
  await withServer(await createTempTaskDir(), async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/provider-profiles`);
    const profiles = (await response.json()) as ProviderProfileRecord[];

    expect(response.status).toBe(200);
    expect(profiles.map((profile) => profile.id)).toEqual(["default", "custom"]);
  });
});

test("PUT /api/provider-profiles/:id 保存供应商档案", async () => {
  await withServer(await createTempTaskDir(), async (baseUrl) => {
    const payload: ProviderProfileRecord = {
      id: "custom",
      label: "自定义档案",
      providerType: "custom",
      model: "my-custom-model",
      baseUrl: "https://custom.example.com/v1",
      apiKey: "secret-key"
    };

    const response = await fetch(`${baseUrl}/api/provider-profiles/custom`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });
    const profile = (await response.json()) as ProviderProfileRecord;

    expect(response.status).toBe(200);
    expect(profile.model).toBe("my-custom-model");

    const nextResponse = await fetch(`${baseUrl}/api/provider-profiles`);
    const profiles = (await nextResponse.json()) as ProviderProfileRecord[];

    expect(profiles.find((item) => item.id === "custom")?.baseUrl).toBe(
      "https://custom.example.com/v1"
    );
  });
});

test("PUT /api/provider-profiles/:id 会拒绝非法接口地址", async () => {
  await withServer(await createTempTaskDir(), async (baseUrl) => {
    const payload: ProviderProfileRecord = {
      id: "custom",
      label: "自定义档案",
      providerType: "custom",
      model: "my-custom-model",
      baseUrl: "not-a-url",
      apiKey: "secret-key"
    };

    const response = await fetch(`${baseUrl}/api/provider-profiles/custom`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });
    const body = (await response.json()) as { error: string };

    expect(response.status).toBe(400);
    expect(body.error).toContain("接口地址");
  });
});
