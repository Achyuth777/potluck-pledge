import { randomBytes, timingSafeEqual } from "node:crypto";
import {
  CreateTableCommand,
  DescribeTableCommand,
  DynamoDBClient,
} from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  TransactWriteCommand,
} from "@aws-sdk/lib-dynamodb";
import { ApiError, errorName, transactionFailure } from "./errors.js";
import type { Category, PublicEvent, PublicItem } from "./types.js";

type EventRow = {
  pk: string;
  sk: "META";
  entity: "event";
  eventId: string;
  name: string;
  date: string;
  hostName: string;
  adminToken: string;
  createdAt: string;
};

type ItemRow = {
  pk: string;
  sk: string;
  entity: "item";
  itemId: string;
  name: string;
  quantity: number;
  category: Category;
  claimedCount: number;
  createdAt: string;
};

type ClaimRow = {
  pk: string;
  sk: string;
  entity: "claim";
  claimId: string;
  itemId: string;
  guestName: string;
  releaseToken: string;
  createdAt: string;
};

export type LoadedEvent = {
  meta: EventRow;
  event: PublicEvent;
};

let rawClient: DynamoDBClient | undefined;
let docClient: DynamoDBDocumentClient | undefined;

function tableName(): string {
  return process.env.TABLE_NAME ?? "PotluckPledge";
}

function client(): DynamoDBDocumentClient {
  if (!docClient) {
    const endpoint = process.env.DYNAMODB_ENDPOINT;
    rawClient = new DynamoDBClient({
      region: process.env.AWS_REGION ?? "ap-south-1",
      endpoint: endpoint || undefined,
      maxAttempts: 2,
      credentials: endpoint
        ? {
            accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? "local",
            secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? "local",
          }
        : undefined,
    });
    docClient = DynamoDBDocumentClient.from(rawClient, {
      marshallOptions: { removeUndefinedValues: true },
    });
  }
  return docClient;
}

export function newId(bytes = 9): string {
  return randomBytes(bytes).toString("base64url");
}

export function secretsMatch(given: string, expected: string): boolean {
  const left = Buffer.from(given);
  const right = Buffer.from(expected);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

function eventPk(eventId: string): string {
  return `EVENT#${eventId}`;
}

function itemSk(itemId: string): string {
  return `ITEM#${itemId}`;
}

function claimSk(itemId: string, claimId: string): string {
  return `CLAIM#${itemId}#${claimId}`;
}

function raw(): DynamoDBClient {
  client();
  if (!rawClient) throw new Error("DynamoDB client was not created.");
  return rawClient;
}

export async function ensureTable(): Promise<void> {
  const db = raw();
  const name = tableName();
  try {
    await db.send(new DescribeTableCommand({ TableName: name }));
    return;
  } catch (err) {
    if (errorName(err) !== "ResourceNotFoundException") throw err;
  }
  try {
    await db.send(
      new CreateTableCommand({
        TableName: name,
        BillingMode: "PAY_PER_REQUEST",
        AttributeDefinitions: [
          { AttributeName: "pk", AttributeType: "S" },
          { AttributeName: "sk", AttributeType: "S" },
        ],
        KeySchema: [
          { AttributeName: "pk", KeyType: "HASH" },
          { AttributeName: "sk", KeyType: "RANGE" },
        ],
      }),
    );
  } catch (err) {
    if (errorName(err) === "ResourceInUseException") return;
    throw err;
  }
}

async function queryEventRows(eventId: string): Promise<Record<string, unknown>[]> {
  const rows: Record<string, unknown>[] = [];
  let startKey: Record<string, unknown> | undefined;
  do {
    const page = await client().send(
      new QueryCommand({
        TableName: tableName(),
        KeyConditionExpression: "pk = :pk",
        ExpressionAttributeValues: { ":pk": eventPk(eventId) },
        ExclusiveStartKey: startKey,
        ConsistentRead: true,
      }),
    );
    rows.push(...((page.Items ?? []) as Record<string, unknown>[]));
    startKey = page.LastEvaluatedKey as Record<string, unknown> | undefined;
  } while (startKey);
  return rows;
}

function asEvent(row: Record<string, unknown>): EventRow | undefined {
  if (row.entity !== "event") return undefined;
  return row as unknown as EventRow;
}

function asItem(row: Record<string, unknown>): ItemRow | undefined {
  if (row.entity !== "item") return undefined;
  return row as unknown as ItemRow;
}

function asClaim(row: Record<string, unknown>): ClaimRow | undefined {
  if (row.entity !== "claim") return undefined;
  return row as unknown as ClaimRow;
}

export async function loadEvent(eventId: string): Promise<LoadedEvent | undefined> {
  const rows = await queryEventRows(eventId);
  const meta = rows.map(asEvent).find((row): row is EventRow => Boolean(row));
  if (!meta) return undefined;
  const items = rows
    .map(asItem)
    .filter((row): row is ItemRow => Boolean(row))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const claims = rows.map(asClaim).filter((row): row is ClaimRow => Boolean(row));
  const publicItems: PublicItem[] = items.map((item) => ({
    id: item.itemId,
    name: item.name,
    quantity: item.quantity,
    category: item.category,
    claimedCount: item.claimedCount,
    claims: claims
      .filter((claim) => claim.itemId === item.itemId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((claim) => ({
        id: claim.claimId,
        guestName: claim.guestName,
        createdAt: claim.createdAt,
      })),
  }));
  return {
    meta,
    event: {
      id: meta.eventId,
      name: meta.name,
      date: meta.date,
      hostName: meta.hostName,
      items: publicItems,
    },
  };
}

export async function createEvent(input: {
  name: string;
  date: string;
  hostName: string;
}): Promise<{ event: PublicEvent; adminToken: string }> {
  const eventId = newId(6);
  const adminToken = newId(18);
  const createdAt = new Date().toISOString();
  await client().send(
    new PutCommand({
      TableName: tableName(),
      Item: {
        pk: eventPk(eventId),
        sk: "META",
        entity: "event",
        eventId,
        name: input.name,
        date: input.date,
        hostName: input.hostName,
        adminToken,
        createdAt,
      },
      ConditionExpression: "attribute_not_exists(pk)",
    }),
  );
  return {
    adminToken,
    event: {
      id: eventId,
      name: input.name,
      date: input.date,
      hostName: input.hostName,
      items: [],
    },
  };
}

export async function addItem(
  eventId: string,
  input: { name: string; quantity: number; category: Category },
): Promise<PublicItem> {
  const existing = await loadEvent(eventId);
  if (!existing) throw new ApiError(404, "NOT_FOUND", "No potluck with that link.");
  const itemId = newId(6);
  const createdAt = new Date().toISOString();
  const item: PublicItem = {
    id: itemId,
    name: input.name,
    quantity: input.quantity,
    category: input.category,
    claimedCount: 0,
    claims: [],
  };
  await client().send(
    new PutCommand({
      TableName: tableName(),
      Item: {
        pk: eventPk(eventId),
        sk: itemSk(itemId),
        entity: "item",
        itemId,
        name: input.name,
        quantity: input.quantity,
        category: input.category,
        claimedCount: 0,
        createdAt,
      },
      ConditionExpression: "attribute_not_exists(pk)",
    }),
  );
  return item;
}

async function getItem(eventId: string, itemId: string): Promise<ItemRow | undefined> {
  const result = await client().send(
    new GetCommand({
      TableName: tableName(),
      Key: { pk: eventPk(eventId), sk: itemSk(itemId) },
      ConsistentRead: true,
    }),
  );
  return result.Item ? asItem(result.Item as Record<string, unknown>) : undefined;
}

async function getClaim(
  eventId: string,
  itemId: string,
  claimId: string,
): Promise<ClaimRow | undefined> {
  const result = await client().send(
    new GetCommand({
      TableName: tableName(),
      Key: { pk: eventPk(eventId), sk: claimSk(itemId, claimId) },
      ConsistentRead: true,
    }),
  );
  return result.Item ? asClaim(result.Item as Record<string, unknown>) : undefined;
}

// The no-doubles rule. DynamoDB commits this transaction on its own, so two
// guests can both try to take the last spot and only one write succeeds.
// The condition is `claimedCount < quantity`. The loser gets a canceled
// transaction, which the handler turns into "already fully claimed".
export async function claimItem(
  eventId: string,
  itemId: string,
  guestName: string,
): Promise<{ id: string; guestName: string; createdAt: string; releaseToken: string }> {
  const claimId = newId(9);
  const releaseToken = newId(18);
  const createdAt = new Date().toISOString();
  try {
    await client().send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Update: {
              TableName: tableName(),
              Key: { pk: eventPk(eventId), sk: itemSk(itemId) },
              UpdateExpression: "SET claimedCount = claimedCount + :one",
              ConditionExpression: "attribute_exists(pk) AND claimedCount < quantity",
              ExpressionAttributeValues: { ":one": 1 },
            },
          },
          {
            Put: {
              TableName: tableName(),
              Item: {
                pk: eventPk(eventId),
                sk: claimSk(itemId, claimId),
                entity: "claim",
                claimId,
                itemId,
                guestName,
                releaseToken,
                createdAt,
              },
              ConditionExpression: "attribute_not_exists(pk)",
            },
          },
        ],
      }),
    );
  } catch (err) {
    const failure = transactionFailure(err);
    if (failure === "none") throw err;
    const item = await getItem(eventId, itemId);
    if (!item) throw new ApiError(404, "NOT_FOUND", "That item is not on this potluck.");
    if (item.claimedCount < item.quantity) {
      throw new ApiError(409, "CONFLICT", "Someone else updated this item. Try again.");
    }
    throw new ApiError(409, "ITEM_FULL", "This item is already fully claimed.");
  }
  return { id: claimId, guestName, createdAt, releaseToken };
}

export async function releaseClaim(
  eventId: string,
  itemId: string,
  claimId: string,
  releaseToken: string,
): Promise<void> {
  try {
    await client().send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Delete: {
              TableName: tableName(),
              Key: { pk: eventPk(eventId), sk: claimSk(itemId, claimId) },
              ConditionExpression: "attribute_exists(pk) AND releaseToken = :token",
              ExpressionAttributeValues: { ":token": releaseToken },
            },
          },
          {
            Update: {
              TableName: tableName(),
              Key: { pk: eventPk(eventId), sk: itemSk(itemId) },
              UpdateExpression: "SET claimedCount = claimedCount - :one",
              ConditionExpression: "attribute_exists(pk) AND claimedCount > :zero",
              ExpressionAttributeValues: { ":one": 1, ":zero": 0 },
            },
          },
        ],
      }),
    );
  } catch (err) {
    const failure = transactionFailure(err);
    if (failure === "none") throw err;
    if (failure === "conflict") {
      throw new ApiError(409, "CONFLICT", "Someone else updated this item. Try again.");
    }
    const claim = await getClaim(eventId, itemId, claimId);
    if (!claim) throw new ApiError(404, "NOT_FOUND", "That claim was already released.");
    throw new ApiError(403, "FORBIDDEN", "That release link does not match this claim.");
  }
}

// Delete the item only while claimedCount is still the value we just read.
// A claim that lands in between changes that count, the transaction cancels,
// and we try again with the new claim included. Otherwise the item row can
// disappear and leave the new claim behind.
export async function deleteItem(eventId: string, itemId: string): Promise<void> {
  const attempts = 4;
  for (let attempt = 0; attempt < attempts; attempt++) {
    const loaded = await loadEvent(eventId);
    if (!loaded) throw new ApiError(404, "NOT_FOUND", "No potluck with that link.");
    const item = loaded.event.items.find((candidate) => candidate.id === itemId);
    if (!item) throw new ApiError(404, "NOT_FOUND", "That item is not on this potluck.");
    try {
      await client().send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Delete: {
                TableName: tableName(),
                Key: { pk: eventPk(eventId), sk: itemSk(itemId) },
                ConditionExpression: "attribute_exists(pk) AND claimedCount = :claimed",
                ExpressionAttributeValues: { ":claimed": item.claimedCount },
              },
            },
            ...item.claims.map((claim) => ({
              Delete: {
                TableName: tableName(),
                Key: { pk: eventPk(eventId), sk: claimSk(itemId, claim.id) },
                ConditionExpression: "attribute_exists(pk)",
              },
            })),
          ],
        }),
      );
      return;
    } catch (err) {
      const failure = transactionFailure(err);
      if (failure === "none") throw err;
    }
  }
  throw new ApiError(409, "CONFLICT", "Someone else updated this item. Try again.");
}
