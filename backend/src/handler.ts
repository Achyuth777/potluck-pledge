import { ApiError } from "./errors.js";
import {
  addItem,
  claimItem,
  createEvent,
  deleteItem,
  loadEvent,
  releaseClaim,
  secretsMatch,
} from "./store.js";
import { CATEGORIES, type ApiEvent, type Category, type HttpResult } from "./types.js";

function json(statusCode: number, payload: unknown): HttpResult {
  return {
    statusCode,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  };
}

function header(event: ApiEvent, name: string): string | undefined {
  const headers = event.headers ?? {};
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === name && typeof value === "string" && value.length > 0) {
      return value;
    }
  }
  return undefined;
}

function rawBody(event: ApiEvent): string {
  if (!event.body) return "";
  if (event.isBase64Encoded) return Buffer.from(event.body, "base64").toString("utf8");
  return event.body;
}

function parseBody(event: ApiEvent): unknown {
  const text = rawBody(event);
  if (!text) return {};
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ApiError(400, "BAD_REQUEST", "The request body is not valid JSON.");
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ApiError(400, "BAD_REQUEST", "Expected a JSON object.");
  }
  return value as Record<string, unknown>;
}

function requiredText(value: unknown, label: string, max: number): string {
  if (typeof value !== "string") throw new ApiError(400, "BAD_REQUEST", `${label} is required.`);
  const trimmed = value.trim();
  if (!trimmed) throw new ApiError(400, "BAD_REQUEST", `${label} is required.`);
  if (trimmed.length > max) {
    throw new ApiError(400, "BAD_REQUEST", `${label} must be ${max} characters or fewer.`);
  }
  return trimmed;
}

function requiredDate(value: unknown): string {
  const raw = requiredText(value, "Date", 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    throw new ApiError(400, "BAD_REQUEST", "Date must look like 2026-12-31.");
  }
  const parsed = new Date(`${raw}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== raw) {
    throw new ApiError(400, "BAD_REQUEST", "That date is not a real calendar day.");
  }
  return raw;
}

function requiredQuantity(value: unknown): number {
  const number = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isInteger(number) || number < 1 || number > 50) {
    throw new ApiError(400, "BAD_REQUEST", "Quantity must be a whole number from 1 to 50.");
  }
  return number;
}

function requiredCategory(value: unknown): Category {
  if (typeof value !== "string" || !CATEGORIES.includes(value as Category)) {
    throw new ApiError(400, "BAD_REQUEST", "Category must be dish, snack, supply, or other.");
  }
  return value as Category;
}

// TODO(stretch): Amazon Cognito. Replace this shared secret with a user pool
// so only the signed-in host can change the list. Until then, the host link
// is the secret. Anyone who has it can edit.
// https://docs.aws.amazon.com/cognito/latest/developerguide/cognito-user-identity-pools.html
async function requireHost(eventId: string, event: ApiEvent): Promise<void> {
  const loaded = await loadEvent(eventId);
  if (!loaded) throw new ApiError(404, "NOT_FOUND", "No potluck with that link.");
  const token = header(event, "x-admin-token");
  if (!token || !secretsMatch(token, loaded.meta.adminToken)) {
    throw new ApiError(401, "UNAUTHORIZED", "This action needs the host link.");
  }
}

async function postEvent(event: ApiEvent): Promise<HttpResult> {
  const body = asRecord(parseBody(event));
  const created = await createEvent({
    name: requiredText(body.name, "Event name", 80),
    date: requiredDate(body.date),
    hostName: requiredText(body.hostName, "Host name", 40),
  });
  return json(201, created);
}

async function getEvent(eventId: string, event: ApiEvent): Promise<HttpResult> {
  const loaded = await loadEvent(eventId);
  if (!loaded) throw new ApiError(404, "NOT_FOUND", "No potluck with that link.");
  const token = header(event, "x-admin-token");
  if (!token) return json(200, loaded.event);
  return json(200, {
    ...loaded.event,
    isHost: secretsMatch(token, loaded.meta.adminToken),
  });
}

async function postItem(eventId: string, event: ApiEvent): Promise<HttpResult> {
  await requireHost(eventId, event);
  const body = asRecord(parseBody(event));
  const item = await addItem(eventId, {
    name: requiredText(body.name, "Item name", 80),
    quantity: requiredQuantity(body.quantity),
    category: requiredCategory(body.category),
  });
  return json(201, item);
}

async function removeItem(eventId: string, itemId: string, event: ApiEvent): Promise<HttpResult> {
  await requireHost(eventId, event);
  await deleteItem(eventId, itemId);
  return { statusCode: 204 };
}

function logClaim(eventId: string, itemId: string, result: "accepted" | "refused"): void {
  // Names and release tokens stay out of CloudWatch. The line is the result only.
  console.log(JSON.stringify({ evt: "claim", result, eventId, itemId }));
}

async function postClaim(eventId: string, itemId: string, event: ApiEvent): Promise<HttpResult> {
  const body = asRecord(parseBody(event));
  const guestName = requiredText(body.guestName, "Your name", 40);
  try {
    const claim = await claimItem(eventId, itemId, guestName);
    logClaim(eventId, itemId, "accepted");
    return json(201, { claim });
  } catch (err) {
    if (err instanceof ApiError && (err.statusCode === 409 || err.statusCode === 404)) {
      logClaim(eventId, itemId, "refused");
    }
    throw err;
  }
}

async function removeClaim(
  eventId: string,
  itemId: string,
  claimId: string,
  event: ApiEvent,
): Promise<HttpResult> {
  const body = asRecord(parseBody(event));
  const releaseToken = requiredText(body.releaseToken, "Release token", 80);
  await releaseClaim(eventId, itemId, claimId, releaseToken);
  return { statusCode: 204 };
}

export async function handler(event: ApiEvent): Promise<HttpResult> {
  const method = event.requestContext.http.method.toUpperCase();
  const path = event.rawPath.replace(/\/+$/, "") || "/";
  try {
    if (method === "GET" && path === "/health") return json(200, { ok: true });
    if (method === "POST" && path === "/events") return await postEvent(event);

    const one = path.match(/^\/events\/([A-Za-z0-9_-]+)$/);
    if (one && method === "GET") return await getEvent(one[1], event);

    const items = path.match(/^\/events\/([A-Za-z0-9_-]+)\/items$/);
    if (items && method === "POST") return await postItem(items[1], event);

    const oneItem = path.match(/^\/events\/([A-Za-z0-9_-]+)\/items\/([A-Za-z0-9_-]+)$/);
    if (oneItem && method === "DELETE") return await removeItem(oneItem[1], oneItem[2], event);

    const claims = path.match(/^\/events\/([A-Za-z0-9_-]+)\/items\/([A-Za-z0-9_-]+)\/claims$/);
    if (claims && method === "POST") return await postClaim(claims[1], claims[2], event);

    const oneClaim = path.match(
      /^\/events\/([A-Za-z0-9_-]+)\/items\/([A-Za-z0-9_-]+)\/claims\/([A-Za-z0-9_-]+)$/,
    );
    if (oneClaim && method === "DELETE") {
      return await removeClaim(oneClaim[1], oneClaim[2], oneClaim[3], event);
    }

    return json(404, { code: "NOT_FOUND", message: "That route does not exist." });
  } catch (err) {
    if (err instanceof ApiError) {
      return json(err.statusCode, { code: err.code, message: err.message });
    }
    console.error(err);
    return json(500, { code: "INTERNAL", message: "Something went wrong." });
  }
}

// TODO(stretch): EventBridge Scheduler + SNS. The day before event.date,
// notify the host about items that are still short. Do not add this until
// claim, release, and the host board all work.
// https://docs.aws.amazon.com/scheduler/latest/UserGuide/what-is-scheduler.html
// https://docs.aws.amazon.com/sns/latest/dg/sns-email-notifications.html
