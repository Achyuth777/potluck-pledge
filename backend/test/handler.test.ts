import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { beforeAll, describe, expect, it, vi } from "vitest";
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

function rawBody(
  method: string,
  path: string,
  body: string,
): Parameters<typeof handler>[0] {
  return {
    rawPath: path,
    body,
    headers: {},
    requestContext: { http: { method } },
  };
}

function read<T>(result: HttpResult): T {
  return JSON.parse(result.body ?? "{}") as T;
}

beforeAll(async () => {
  const endpoint = process.env.DYNAMODB_ENDPOINT ?? "";
  if (!endpoint || endpoint.includes("amazonaws.com")) {
    throw new Error("Refusing to run handler tests against real AWS. Use DynamoDB Local.");
  }
  await ensureTable();
});

describe("handler edge cases", () => {
  it("rejects a body that is not JSON", async () => {
    const result = await handler(rawBody("POST", "/events", "{"));
    expect(result.statusCode).toBe(400);
    expect(read<{ code: string }>(result).code).toBe("BAD_REQUEST");
  });

  it("rejects a quantity of 0 or 51", async () => {
    const created = read<Created>(
      await handler(request("POST", "/events", { name: "Lohri", date: "2026-01-13", hostName: "Achyuth" })),
    );
    for (const quantity of [0, 51]) {
      const result = await handler(
        request(
          "POST",
          `/events/${created.event.id}/items`,
          { name: "Cake", quantity, category: "dish" },
          created.adminToken,
        ),
      );
      expect(result.statusCode).toBe(400);
      expect(read<{ message: string }>(result).message).toBe(
        "Quantity must be a whole number from 1 to 50.",
      );
    }
  });

  it("returns 404 for an unknown route", async () => {
    const result = await handler(request("GET", "/no-such-route"));
    expect(result.statusCode).toBe(404);
    expect(read<{ message: string }>(result).message).toBe("That route does not exist.");
  });

  it("deletes an item and the claims on it", async () => {
    const created = read<Created>(
      await handler(
        request("POST", "/events", { name: "Pongal", date: "2026-01-14", hostName: "Achyuth" }),
      ),
    );
    const item = read<PublicItem>(
      await handler(
        request(
          "POST",
          `/events/${created.event.id}/items`,
          { name: "Cake", quantity: 1, category: "dish" },
          created.adminToken,
        ),
      ),
    );
    const path = `/events/${created.event.id}/items/${item.id}/claims`;
    const taken = read<ClaimBody>(await handler(request("POST", path, { guestName: "Priya" })));

    const removed = await handler(
      request("DELETE", `/events/${created.event.id}/items/${item.id}`, undefined, created.adminToken),
    );
    expect(removed.statusCode).toBe(204);

    const view = read<PublicEvent>(await handler(request("GET", `/events/${created.event.id}`)));
    expect(view.items).toEqual([]);

    const again = await handler(
      request("DELETE", `${path}/${taken.claim.id}`, { releaseToken: taken.claim.releaseToken }),
    );
    expect(again.statusCode).toBe(404);

    const rows = await eventRows(created.event.id);
    expect(rows.some((row) => row.entity === "item" || row.entity === "claim")).toBe(false);
  });

  it("returns 404 when the same claim is released twice", async () => {
    const created = read<Created>(
      await handler(
        request("POST", "/events", { name: "Christmas", date: "2026-12-25", hostName: "Achyuth" }),
      ),
    );
    const item = read<PublicItem>(
      await handler(
        request(
          "POST",
          `/events/${created.event.id}/items`,
          { name: "Cake", quantity: 1, category: "dish" },
          created.adminToken,
        ),
      ),
    );
    const path = `/events/${created.event.id}/items/${item.id}/claims`;
    const taken = read<ClaimBody>(await handler(request("POST", path, { guestName: "Priya" })));
    const releasePath = `${path}/${taken.claim.id}`;

    const first = await handler(
      request("DELETE", releasePath, { releaseToken: taken.claim.releaseToken }),
    );
    expect(first.statusCode).toBe(204);

    const second = await handler(
      request("DELETE", releasePath, { releaseToken: taken.claim.releaseToken }),
    );
    expect(second.statusCode).toBe(404);
    expect(read<{ code: string }>(second).code).toBe("NOT_FOUND");
  });

  it("logs one claim line with no guest name and no token", async () => {
    const lines: string[] = [];
    const spy = vi.spyOn(console, "log").mockImplementation((message?: unknown) => {
      if (typeof message === "string") lines.push(message);
    });
    try {
      const created = read<Created>(
        await handler(
          request("POST", "/events", { name: "New Year", date: "2026-12-31", hostName: "Achyuth" }),
        ),
      );
      const item = read<PublicItem>(
        await handler(
          request(
            "POST",
            `/events/${created.event.id}/items`,
            { name: "Cake", quantity: 1, category: "dish" },
            created.adminToken,
          ),
        ),
      );
      const path = `/events/${created.event.id}/items/${item.id}/claims`;
      const taken = read<ClaimBody>(await handler(request("POST", path, { guestName: "Priya" })));
      const refused = await handler(request("POST", path, { guestName: "Rahul" }));
      expect(refused.statusCode).toBe(409);

      const parsed = lines
        .filter((line) => line.includes('"evt":"claim"'))
        .map((line) => JSON.parse(line) as { evt: string; result: string; eventId: string; itemId: string });
      expect(parsed).toEqual([
        { evt: "claim", result: "accepted", eventId: created.event.id, itemId: item.id },
        { evt: "claim", result: "refused", eventId: created.event.id, itemId: item.id },
      ]);
      const dumped = lines.join("\n");
      expect(dumped).not.toContain("Priya");
      expect(dumped).not.toContain("Rahul");
      expect(dumped).not.toContain(taken.claim.releaseToken);
    } finally {
      spy.mockRestore();
    }
  });
});

async function eventRows(eventId: string): Promise<Record<string, unknown>[]> {
  const doc = DynamoDBDocumentClient.from(
    new DynamoDBClient({
      region: "ap-south-1",
      endpoint: process.env.DYNAMODB_ENDPOINT,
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
