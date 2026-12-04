import { createHmac, randomUUID } from "node:crypto";
import type { UserInput } from "@health-tracker/shared";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createActivity, getActivities } from "../db/activities.ts";
import { getUser, saveUser } from "../db/users.ts";
import { app } from "../test/api.ts";
import { newUserId } from "../test/new-user-id.ts";

// Only the session parts of Clerk are replaced; webhook signatures are checked for real.
vi.mock("@clerk/express", () => import("../test/clerk-mock.ts"));

const profile: UserInput = {
  age: 34,
  heightCm: null,
  weightKg: null,
  city: null,
  state: null,
  country: null,
};

/**
 * Signs a body the way Clerk (via Svix) does: HMAC-SHA256 of `id.timestamp.body`, keyed with the
 * base64 part of the `whsec_` secret the tests' environment sets.
 */
const sign = (
  body: string,
  secret = process.env.CLERK_WEBHOOK_SIGNING_SECRET,
) => {
  const id = `msg_${randomUUID()}`;
  const timestamp = String(Math.floor(Date.now() / 1000));
  const key = Buffer.from((secret ?? "").replace(/^whsec_/, ""), "base64");
  const signature = createHmac("sha256", key)
    .update(`${id}.${timestamp}.${body}`)
    .digest("base64");
  return {
    "svix-id": id,
    "svix-timestamp": timestamp,
    "svix-signature": `v1,${signature}`,
  };
};

/** Sends a Clerk event to the webhook, signed unless other headers are given. */
const sendEvent = (
  event: { type: string; data: Record<string, unknown> },
  headers?: Record<string, string>,
) => {
  const body = JSON.stringify({ object: "event", ...event });
  return request(app)
    .post("/api/webhooks/clerk")
    .set("Content-Type", "application/json")
    .set(headers ?? sign(body))
    .send(body);
};

const userDeleted = (userId: string) => ({
  type: "user.deleted",
  data: { id: userId, object: "user", deleted: true },
});

/** A user with a profile and a logged workout. */
const userWithData = async () => {
  const userId = newUserId();
  await saveUser(userId, profile);
  await createActivity(userId, {
    date: "2026-03-10",
    type: "run",
    durationMinutes: 30,
    effort: 5,
  });
  return userId;
};

describe("POST /api/webhooks/clerk", () => {
  it("deletes all the user's data on user.deleted, without a session", async () => {
    const userId = await userWithData();

    const res = await sendEvent(userDeleted(userId));

    expect(res.status).toBe(200);
    expect(await getUser(userId)).toBeNull();
    expect(await getActivities(userId)).toEqual([]);
  });

  it("handles the same event twice without error (Clerk delivers at least once)", async () => {
    const userId = await userWithData();

    await sendEvent(userDeleted(userId));
    const again = await sendEvent(userDeleted(userId));

    expect(again.status).toBe(200);
  });

  it("acknowledges other events and changes nothing", async () => {
    const userId = await userWithData();

    const res = await sendEvent({
      type: "user.updated",
      data: { id: userId, object: "user", first_name: "New" },
    });

    expect(res.status).toBe(200);
    expect(await getUser(userId)).not.toBeNull();
  });

  it.each([
    ["no signature", {}],
    [
      "a signature made with another secret",
      sign(
        JSON.stringify({ object: "event", ...userDeleted("user_x") }),
        `whsec_${Buffer.from("someone-elses-secret").toString("base64")}`,
      ),
    ],
  ])(
    "rejects a request with %s and deletes nothing",
    async (_case, headers) => {
      const userId = await userWithData();

      const res = await sendEvent(userDeleted(userId), headers);

      expect(res.status).toBe(400);
      expect(await getUser(userId)).not.toBeNull();
      expect(await getActivities(userId)).toHaveLength(1);
    },
  );

  it("rejects a body changed after it was signed", async () => {
    const userId = await userWithData();
    const signedFor = sign(
      JSON.stringify({ object: "event", ...userDeleted("user_someone_else") }),
    );

    const res = await sendEvent(userDeleted(userId), signedFor);

    expect(res.status).toBe(400);
    expect(await getUser(userId)).not.toBeNull();
  });
});
