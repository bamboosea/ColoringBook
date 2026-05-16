import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { createRouter } from "./router.ts";

export function startServer(port = 8787, host = "127.0.0.1") {
  const server = createServer(createRouter());

  server.listen(port, host, () => {
    console.log(`ColoringPage server listening on http://${host}:${port}`);
  });

  return server;
}

const currentFilePath = fileURLToPath(import.meta.url);

function resolvePort() {
  const rawPort = process.env.PORT;

  if (!rawPort) {
    return 8787;
  }

  const port = Number(rawPort);

  return Number.isInteger(port) && port > 0 ? port : 8787;
}

if (process.argv[1] === currentFilePath) {
  startServer(resolvePort());
}
