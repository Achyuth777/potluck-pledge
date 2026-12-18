import { existsSync, readFileSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { applyEnvFile } from "./envFile.js";
import type { ApiEvent } from "./types.js";

// `npm run dev` reads backend/.env when it exists, then fills any gaps below.
// A key already exported in the shell wins over the file.
const envPath = new URL("../.env", import.meta.url);
if (existsSync(envPath)) {
  applyEnvFile(readFileSync(envPath, "utf8"), process.env);
}

process.env.AWS_REGION ??= "ap-south-1";
process.env.AWS_ACCESS_KEY_ID ??= "local";
process.env.AWS_SECRET_ACCESS_KEY ??= "local";
process.env.DYNAMODB_ENDPOINT ??= "http://127.0.0.1:8000";
process.env.TABLE_NAME ??= "PotluckPledge";

const port = Number(process.env.PORT ?? 3001);

function writeCors(res: ServerResponse): void {
  res.setHeader("access-control-allow-origin", "*");
  res.setHeader("access-control-allow-methods", "GET,POST,DELETE,OPTIONS");
  res.setHeader("access-control-allow-headers", "content-type,x-admin-token");
  res.setHeader("access-control-max-age", "600");
}

async function readBody(req: IncomingMessage, res: ServerResponse): Promise<string | undefined> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > 100_000) {
      writeCors(res);
      res.writeHead(413, { "content-type": "application/json" });
      res.end(JSON.stringify({ code: "BAD_REQUEST", message: "Request body is too large." }));
      return undefined;
    }
    chunks.push(buffer);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function toEvent(req: IncomingMessage, body: string): ApiEvent {
  const url = new URL(req.url ?? "/", "http://127.0.0.1");
  const headers: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) headers[key] = value.join(",");
    else headers[key] = value;
  }
  return {
    rawPath: url.pathname,
    headers,
    body: body || undefined,
    requestContext: { http: { method: req.method ?? "GET" } },
  };
}

const { ensureTable } = await import("./store.js");
const { handler } = await import("./handler.js");

try {
  await ensureTable();
} catch (err) {
  console.error("Could not reach DynamoDB Local at", process.env.DYNAMODB_ENDPOINT);
  console.error("Start it from the repo root with: docker compose up -d");
  console.error(err);
  process.exit(1);
}

createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    writeCors(res);
    res.writeHead(204);
    res.end();
    return;
  }
  const body = await readBody(req, res);
  if (body === undefined) return;
  const event = toEvent(req, body);
  const result = await handler(event);
  writeCors(res);
  const headers = { ...(result.headers ?? {}) };
  res.writeHead(result.statusCode, headers);
  res.end(result.body ?? "");
  console.log(`${event.requestContext.http.method} ${event.rawPath} -> ${result.statusCode}`);
}).listen(port, () => {
  console.log(`Potluck Pledge API on http://127.0.0.1:${port}`);
  console.log(`DynamoDB ${process.env.DYNAMODB_ENDPOINT} table ${process.env.TABLE_NAME}`);
});
