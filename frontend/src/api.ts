import { ApiError, errorMessage } from "./errors";
import { createMockApi } from "./mockApi";
import type { Category, ClaimResult, CreatedEvent, Item, PotluckEvent } from "./types";

export { ApiError, errorMessage };

export type PotluckApi = {
  createEvent(input: { name: string; date: string; hostName: string }): Promise<CreatedEvent>;
  getEvent(eventId: string, adminToken?: string): Promise<PotluckEvent>;
  addItem(
    eventId: string,
    adminToken: string,
    input: { name: string; quantity: number; category: Category },
  ): Promise<Item>;
  deleteItem(eventId: string, adminToken: string, itemId: string): Promise<void>;
  claimItem(eventId: string, itemId: string, guestName: string): Promise<ClaimResult>;
  releaseClaim(eventId: string, itemId: string, claimId: string, releaseToken: string): Promise<void>;
};

export function apiMode(): "mock" | "http" {
  return import.meta.env.VITE_API_MODE === "http" ? "http" : "mock";
}

export function apiModeLabel(): string {
  if (apiMode() === "http") {
    return `API: ${import.meta.env.VITE_API_URL ?? "http"}`;
  }
  return "API: mock (saved in this browser)";
}

let singleton: PotluckApi | undefined;

export function getApi(): PotluckApi {
  if (!singleton) singleton = apiMode() === "http" ? createHttpApi(apiBase()) : createMockApi();
  return singleton;
}

function apiBase(): string {
  const base = import.meta.env.VITE_API_URL;
  if (!base) throw new ApiError(0, "CONFIG", "Set VITE_API_URL in frontend/.env.local when VITE_API_MODE=http.");
  return base.replace(/\/$/, "");
}

function createHttpApi(base: string): PotluckApi {
  return {
    createEvent: (input) =>
      request<CreatedEvent>(base, "/events", { method: "POST", body: input }),
    getEvent: (eventId, adminToken) =>
      request<PotluckEvent>(base, `/events/${eventId}`, { method: "GET", adminToken }),
    addItem: (eventId, adminToken, input) =>
      request<Item>(base, `/events/${eventId}/items`, { method: "POST", adminToken, body: input }),
    deleteItem: (eventId, adminToken, itemId) =>
      request<void>(base, `/events/${eventId}/items/${itemId}`, { method: "DELETE", adminToken }),
    claimItem: (eventId, itemId, guestName) =>
      request<ClaimResult>(base, `/events/${eventId}/items/${itemId}/claims`, {
        method: "POST",
        body: { guestName },
      }),
    releaseClaim: (eventId, itemId, claimId, releaseToken) =>
      request<void>(base, `/events/${eventId}/items/${itemId}/claims/${claimId}`, {
        method: "DELETE",
        body: { releaseToken },
      }),
  };
}

async function request<T>(
  base: string,
  path: string,
  init: { method: string; adminToken?: string; body?: unknown },
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${base}${path}`, {
      method: init.method,
      headers: {
        ...(init.body !== undefined ? { "content-type": "application/json" } : {}),
        ...(init.adminToken ? { "x-admin-token": init.adminToken } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
  } catch (err) {
    throw new ApiError(0, "NETWORK", errorMessage(err));
  }
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  const data: unknown = text ? JSON.parse(text) : undefined;
  if (!response.ok) {
    const record =
      data && typeof data === "object" ? (data as { code?: string; message?: string }) : {};
    throw new ApiError(
      response.status,
      record.code ?? "ERROR",
      record.message ?? response.statusText,
    );
  }
  return data as T;
}
