import type { PotluckApi } from "./api";
import { ApiError } from "./errors";
import type { Category } from "./types";
import type { ClaimResult, CreatedEvent, Item, PotluckEvent } from "./types";

// Same rules as the Lambda, kept in the browser so frontend work needs no AWS
// account. The real no-doubles guarantee is the DynamoDB condition in
// backend/src/store.ts. This mock checks the count before it writes, and it
// does not await between the check and the write.

const STORAGE_KEY = "potluck-pledge:mock-db";

type StoredClaim = {
  id: string;
  guestName: string;
  createdAt: string;
  releaseToken: string;
};

type StoredItem = {
  id: string;
  name: string;
  quantity: number;
  category: Category;
  createdAt: string;
  claims: StoredClaim[];
};

type StoredEvent = {
  id: string;
  name: string;
  date: string;
  hostName: string;
  adminToken: string;
  createdAt: string;
  items: StoredItem[];
};

type Db = { events: Record<string, StoredEvent> };

function loadDb(): Db {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return { events: {} };
  try {
    const parsed = JSON.parse(raw) as Db;
    if (!parsed || typeof parsed !== "object" || !parsed.events) return { events: {} };
    return parsed;
  } catch {
    return { events: {} };
  }
}

function saveDb(db: Db): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function newId(bytes = 9): string {
  const buffer = new Uint8Array(bytes);
  crypto.getRandomValues(buffer);
  let binary = "";
  for (const byte of buffer) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function toItem(item: StoredItem): Item {
  return {
    id: item.id,
    name: item.name,
    quantity: item.quantity,
    category: item.category,
    claimedCount: item.claims.length,
    claims: item.claims.map((claim) => ({
      id: claim.id,
      guestName: claim.guestName,
      createdAt: claim.createdAt,
    })),
  };
}

function toEvent(event: StoredEvent, adminToken?: string): PotluckEvent {
  const view: PotluckEvent = {
    id: event.id,
    name: event.name,
    date: event.date,
    hostName: event.hostName,
    items: event.items.map(toItem),
  };
  if (adminToken !== undefined) view.isHost = adminToken === event.adminToken;
  return view;
}

function requireEvent(db: Db, eventId: string): StoredEvent {
  const event = db.events[eventId];
  if (!event) throw new ApiError(404, "NOT_FOUND", "No potluck with that link.");
  return event;
}

function requireHost(event: StoredEvent, adminToken: string): void {
  if (adminToken !== event.adminToken) {
    throw new ApiError(401, "UNAUTHORIZED", "This action needs the host link.");
  }
}

export function createMockApi(): PotluckApi {
  return {
    async createEvent(input): Promise<CreatedEvent> {
      const db = loadDb();
      const event: StoredEvent = {
        id: newId(6),
        name: input.name.trim(),
        date: input.date,
        hostName: input.hostName.trim(),
        adminToken: newId(18),
        createdAt: new Date().toISOString(),
        items: [],
      };
      db.events[event.id] = event;
      saveDb(db);
      return { event: toEvent(event), adminToken: event.adminToken };
    },

    async getEvent(eventId, adminToken): Promise<PotluckEvent> {
      const event = requireEvent(loadDb(), eventId);
      return toEvent(event, adminToken);
    },

    async addItem(eventId, adminToken, input): Promise<Item> {
      const db = loadDb();
      const event = requireEvent(db, eventId);
      requireHost(event, adminToken);
      const item: StoredItem = {
        id: newId(6),
        name: input.name.trim(),
        quantity: input.quantity,
        category: input.category,
        createdAt: new Date().toISOString(),
        claims: [],
      };
      event.items.push(item);
      saveDb(db);
      return toItem(item);
    },

    async deleteItem(eventId, adminToken, itemId): Promise<void> {
      const db = loadDb();
      const event = requireEvent(db, eventId);
      requireHost(event, adminToken);
      const before = event.items.length;
      event.items = event.items.filter((item) => item.id !== itemId);
      if (event.items.length === before) {
        throw new ApiError(404, "NOT_FOUND", "That item is not on this potluck.");
      }
      saveDb(db);
    },

    async claimItem(eventId, itemId, guestName): Promise<ClaimResult> {
      const db = loadDb();
      const event = requireEvent(db, eventId);
      const item = event.items.find((candidate) => candidate.id === itemId);
      if (!item) throw new ApiError(404, "NOT_FOUND", "That item is not on this potluck.");
      if (item.claims.length >= item.quantity) {
        throw new ApiError(409, "ITEM_FULL", "This item is already fully claimed.");
      }
      const claim = {
        id: newId(9),
        guestName: guestName.trim(),
        createdAt: new Date().toISOString(),
        releaseToken: newId(18),
      };
      item.claims.push(claim);
      saveDb(db);
      return { claim };
    },

    async releaseClaim(eventId, itemId, claimId, releaseToken): Promise<void> {
      const db = loadDb();
      const event = requireEvent(db, eventId);
      const item = event.items.find((candidate) => candidate.id === itemId);
      if (!item) throw new ApiError(404, "NOT_FOUND", "That item is not on this potluck.");
      const claim = item.claims.find((candidate) => candidate.id === claimId);
      if (!claim) throw new ApiError(404, "NOT_FOUND", "That claim was already released.");
      if (claim.releaseToken !== releaseToken) {
        throw new ApiError(403, "FORBIDDEN", "That release link does not match this claim.");
      }
      item.claims = item.claims.filter((candidate) => candidate.id !== claimId);
      saveDb(db);
    },
  };
}
