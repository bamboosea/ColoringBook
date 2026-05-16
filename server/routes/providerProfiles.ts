import type { IncomingMessage, ServerResponse } from "node:http";
import type {
  ProviderProfileRecord,
  ProviderProfileRepository
} from "../types.ts";

function sendJson(response: ServerResponse, statusCode: number, body: unknown) {
  response.statusCode = statusCode;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.end(JSON.stringify(body));
}

async function readJson<T>(request: IncomingMessage): Promise<T> {
  const chunks: Uint8Array[] = [];

  for await (const chunk of request) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }

  const raw = Buffer.concat(chunks).toString("utf8");
  return JSON.parse(raw) as T;
}

function isProviderProfileRecord(value: unknown): value is ProviderProfileRecord {
  return value !== null && typeof value === "object" && "id" in value;
}

function validateProviderProfile(profile: ProviderProfileRecord) {
  if (!profile.label.trim()) {
    return "供应商档案名称不能为空";
  }

  if (!profile.model.trim()) {
    return "模型名称不能为空";
  }

  try {
    const parsed = new URL(profile.baseUrl);

    if (!/^https?:$/.test(parsed.protocol)) {
      return "接口地址必须使用 http 或 https";
    }
  } catch {
    return "接口地址格式不正确";
  }

  return null;
}

export function createProviderProfilesRoute(repo: ProviderProfileRepository) {
  return async function handleProviderProfilesRoute(
    request: IncomingMessage,
    response: ServerResponse
  ) {
    const url = new URL(request.url ?? "/", "http://127.0.0.1");
    const profileIdMatch = url.pathname.match(/^\/api\/provider-profiles\/([^/]+)$/);

    if (url.pathname === "/api/provider-profiles") {
      if (request.method === "GET") {
        sendJson(response, 200, await repo.list());
        return true;
      }

      sendJson(response, 405, { error: "Method Not Allowed" });
      return true;
    }

    if (profileIdMatch) {
      const profileId = decodeURIComponent(profileIdMatch[1]);

      if (request.method === "PUT") {
        const profile = await readJson<ProviderProfileRecord>(request);

        if (!isProviderProfileRecord(profile) || profile.id !== profileId) {
          sendJson(response, 400, { error: "Invalid provider profile payload" });
          return true;
        }

        const validationError = validateProviderProfile(profile);

        if (validationError) {
          sendJson(response, 400, { error: validationError });
          return true;
        }

        await repo.save(profile);
        sendJson(response, 200, profile);
        return true;
      }

      sendJson(response, 405, { error: "Method Not Allowed" });
      return true;
    }

    return false;
  };
}
