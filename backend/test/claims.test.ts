import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { describe, expect, it, beforeAll } from "vitest";
import { handler } from "../src/handler.js";
import { ensureTable } from "../src/store.js";
import type { HttpResult, PublicEvent, PublicItem } from "../src/types.js";

type Created = { event: PublicEvent; adminToken: string };
type ClaimBody = {
  claim: { id: string; guestName: string; createdAt: string; releaseToken: string };
};

function request(
  method: string,
  path: string,
  body?: unknown,
  adminToken?: string,
): Parameters<typeof handler>[0] {
  return {
    rawPath: path,
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: adminToken ? { "x-admin-token": adminToken } : {},
    requestContext: { http: { method } },
  };
}

function read<T>(result: HttpResult): T {
  return JSON.parse(result.body ?? "{}") as T;
}

async function createPotluck(): Promise<Created> {
  const result = await handler(
    request("POST", "/events", {
      name: "New Year potluck",
      date: "2026-12-31",
      hostName: "Achyuth",
    }),
  );
  expect(result.statusCode).toBe(201);
  return read<Created>(result);
}

async function addCake(eventId: string, adminToken: string, quantity: number): Promise<PublicItem> {
  const result = await handler(
    request(
      "POST",
      `/events/${eventId}/items`,
      { name: "Cake", quantity, category: "dish" },
      adminToken,
    ),
  );
  expect(result.statusCode).toBe(201);
  return read<PublicItem>(result);
}

beforeAll(async () => {
  const endpoint = process.env.DYNAMODB_ENDPOINT ?? "";
  if (!endpoint || endpoint.includes("amazonaws.com")) {
    throw new Error("Refusing to run claim tests against real AWS. Use DynamoDB Local.");
  }
  try {
    await ensureTable();
  } catch (err) {
    throw new Error(
      `Could not reach DynamoDB at ${endpoint}. From the repo root run: docker compose up -d\n${String(err)}`,
    );
  }
});

describe("potluck claims", () => {
  it("creates an event and does not leak the admin token or release tokens", async () => {
    const created = await createPotluck();
    const plates = await handler(
      request(
        "POST",
        `/events/${created.event.id}/items`,
        { name: "Paper plates", quantity: 2, category: "supply" },
        created.adminToken,
      ),
    );
    expect(plates.statusCode).toBe(201);
    const item = read<PublicItem>(plates);

    const first = await handler(
      request("POST", `/events/${created.event.id}/items/${item.id}/claims`, { guestName: "Priya" }),
    );
    const second = await handler(
      request("POST", `/events/${created.event.id}/items/${item.id}/claims`, { guestName: "Rahul" }),
    );
    expect(first.statusCode).toBe(201);
    expect(second.statusCode).toBe(201);

    const view = await handler(request("GET", `/events/${created.event.id}`));
    expect(view.statusCode).toBe(200);
    const event = read<PublicEvent>(view);
    const dumped = JSON.stringify(event);
    expect(dumped).not.toContain(created.adminToken);
    expect(dumped).not.toContain(read<ClaimBody>(first).claim.releaseToken);
    expect(event.items[0]?.claimedCount).toBe(2);
    expect(event.items[0]?.claims.map((claim) => claim.guestName)).toEqual(["Priya", "Rahul"]);

    const asHost = await handler(
      request("GET", `/events/${created.event.id}`, undefined, created.adminToken),
    );
    expect(read<{ isHost: boolean }>(asHost).isHost).toBe(true);
  });

  it("refuses a claim when the item is already full", async () => {
    const created = await createPotluck();
    const cake = await addCake(created.event.id, created.adminToken, 1);
    const path = `/events/${created.event.id}/items/${cake.id}/claims`;

    const taken = await handler(request("POST", path, { guestName: "Priya" }));
    expect(taken.statusCode).toBe(201);

    const refused = await handler(request("POST", path, { guestName: "Rahul" }));
    expect(refused.statusCode).toBe(409);
    expect(read<{ code: string }>(refused).code).toBe("ITEM_FULL");

    const view = read<PublicEvent>(await handler(request("GET", `/events/${created.event.id}`)));
    expect(view.items[0]?.claimedCount).toBe(1);
    expect(view.items[0]?.claims).toHaveLength(1);
  });

  it("accepts only one of two claims that arrive together for the last slot", async () => {
    const created = await createPotluck();
    const cake = await addCake(created.event.id, created.adminToken, 1);
    const path = `/events/${created.event.id}/items/${cake.id}/claims`;

    const [priya, rahul] = await Promise.all([
      handler(request("POST", path, { guestName: "Priya" })),
      handler(request("POST", path, { guestName: "Rahul" })),
    ]);

    const statuses = [priya.statusCode, rahul.statusCode].sort();
    expect(statuses).toEqual([201, 409]);
    const refused = [priya, rahul].find((result) => result.statusCode === 409);
    expect(read<{ code: string }>(refused ?? priya).code).toBe("ITEM_FULL");

    const view = read<PublicEvent>(await handler(request("GET", `/events/${created.event.id}`)));
    expect(view.items[0]?.claimedCount).toBe(1);
    expect(view.items[0]?.claims).toHaveLength(1);
    expect(["Priya", "Rahul"]).toContain(view.items[0]?.claims[0]?.guestName);
  });

  it("frees a slot when the guest releases their claim", async () => {
    const created = await createPotluck();
    const cake = await addCake(created.event.id, created.adminToken, 1);
    const path = `/events/${created.event.id}/items/${cake.id}/claims`;
    const taken = read<ClaimBody>(await handler(request("POST", path, { guestName: "Priya" })));

    const released = await handler(
      request("DELETE", `${path}/${taken.claim.id}`, { releaseToken: taken.claim.releaseToken }),
    );
    expect(released.statusCode).toBe(204);

    const next = await handler(request("POST", path, { guestName: "Rahul" }));
    expect(next.statusCode).toBe(201);
    const view = read<PublicEvent>(await handler(request("GET", `/events/${created.event.id}`)));
    expect(view.items[0]?.claims.map((claim) => claim.guestName)).toEqual(["Rahul"]);
  });

  it("does not release a claim when the token is wrong", async () => {
    const created = await createPotluck();
    const cake = await addCake(created.event.id, created.adminToken, 1);
    const path = `/events/${created.event.id}/items/${cake.id}/claims`;
    const taken = read<ClaimBody>(await handler(request("POST", path, { guestName: "Priya" })));

    const released = await handler(
      request("DELETE", `${path}/${taken.claim.id}`, { releaseToken: "not-the-token" }),
    );
    expect(released.statusCode).toBe(403);

    const view = read<PublicEvent>(await handler(request("GET", `/events/${created.event.id}`)));
    expect(view.items[0]?.claimedCount).toBe(1);
    expect(view.items[0]?.claims[0]?.guestName).toBe("Priya");
  });

  it("lets only the host add an item", async () => {
    const created = await createPotluck();
    const missing = await handler(
      request("POST", `/events/${created.event.id}/items`, {
        name: "Chairs",
        quantity: 4,
        category: "supply",
      }),
    );
    expect(missing.statusCode).toBe(401);

    const wrong = await handler(
      request(
        "POST",
        `/events/${created.event.id}/items`,
        { name: "Chairs", quantity: 4, category: "supply" },
        "wrong-token",
      ),
    );
    expect(wrong.statusCode).toBe(401);

    const badDate = await handler(
      request("POST", "/events", { name: "Lohri", date: "2026-13-40", hostName: "Achyuth" }),
    );
    expect(badDate.statusCode).toBe(400);
  });

  it("returns 201 or 409, never 500, when many claims race for the last slot", async () => {
    const created = await createPotluck();
    const cake = await addCake(created.event.id, created.adminToken, 1);
    const path = `/events/${created.event.id}/items/${cake.id}/claims`;
    const results = await Promise.all(
      Array.from({ length: 8 }, (_, index) =>
        handler(request("POST", path, { guestName: `Guest ${index}` })),
      ),
    );

    expect(results.map((result) => result.statusCode).sort()).toEqual([201, 409, 409, 409, 409, 409, 409, 409]);
    for (const result of results) {
      if (result.statusCode === 409) {
        expect(["ITEM_FULL", "CONFLICT"]).toContain(read<{ code: string }>(result).code);
      }
    }

    const view = read<PublicEvent>(await handler(request("GET", `/events/${created.event.id}`)));
    expect(view.items[0]?.claimedCount).toBe(1);
    expect(view.items[0]?.claims).toHaveLength(1);
  });

  it("does not leave a claim behind when delete races a new claim", async () => {
    for (let round = 0; round < 5; round++) {
      const created = await createPotluck();
      const cake = await addCake(created.event.id, created.adminToken, 3);
      const claimPath = `/events/${created.event.id}/items/${cake.id}/claims`;
      const deletePath = `/events/${created.event.id}/items/${cake.id}`;
      const results = await Promise.all([
        handler(request("POST", claimPath, { guestName: "Priya" })),
        handler(request("POST", claimPath, { guestName: "Rahul" })),
        handler(request("DELETE", deletePath, undefined, created.adminToken)),
      ]);

      for (const result of results) expect(result.statusCode).not.toBe(500);
      const rows = await eventRows(created.event.id);
      const items = rows.filter((row) => row.entity === "item");
      const claims = rows.filter((row) => row.entity === "claim");
      if (items.length === 0) {
        expect(claims).toEqual([]);
      } else {
        expect(items).toHaveLength(1);
        expect(claims).toHaveLength(Number(items[0]?.claimedCount ?? 0));
      }
    }
  });
});

async function eventRows(eventId: string): Promise<Record<string, unknown>[]> {
  const endpoint = process.env.DYNAMODB_ENDPOINT ?? "http://127.0.0.1:8000";
  const doc = DynamoDBDocumentClient.from(
    new DynamoDBClient({
      region: "ap-south-1",
      endpoint,
      credentials: { accessKeyId: "local", secretAccessKey: "local" },
    }),
  );
  const page = await doc.send(
    new QueryCommand({
      TableName: process.env.TABLE_NAME ?? "PotluckPledgeTest",
      KeyConditionExpression: "pk = :pk",
      ExpressionAttributeValues: { ":pk": `EVENT#${eventId}` },
      ConsistentRead: true,
    }),
  );
  return (page.Items ?? []) as Record<string, unknown>[];
}
