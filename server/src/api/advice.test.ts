import { type IllnessInput, adviceSchema } from "@health-tracker/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { asUser } from "../test/api.ts";
import { newUserId } from "../test/new-user-id.ts";

vi.mock("@clerk/express", () => import("../test/clerk-mock.ts"));

const { create } = vi.hoisted(() => ({ create: vi.fn() }));
vi.mock("../llm/client.ts", () => ({ openai: { responses: { create } } }));

/** The fixed "today" for these tests. The server checks `date` against the clock, so it's faked. */
const today = "2026-03-10";

const fever: IllnessInput = {
  startDate: today,
  endDate: null,
  severity: "mild",
  symptoms: ["fever"],
};

const llmText = {
  headline: "Written by the model",
  summary: "Nothing you've logged is holding you back.",
  suggestedSession: "45 min tempo run, effort 7 out of 10",
};

/** A completed Responses API reply carrying `text` as its JSON output. */
const reply = (text: object) => ({
  status: "completed",
  output_text: JSON.stringify(text),
});

const getAdvice = async (userId: string) => {
  const res = await asUser(userId).get(`/api/advice?date=${today}`);
  return adviceSchema.parse(res.body);
};

beforeEach(() => {
  // Only Date is faked, so the database driver's timers keep working. Noon local time keeps
  // `today` the same calendar day in every time zone the tests might run in.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${today}T12:00:00`));
  create.mockReset();
  create.mockResolvedValue(reply(llmText));
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("GET /api/advice", () => {
  it("returns today's advice in the shared Advice shape, worded by the model", async () => {
    const res = await asUser(newUserId()).get(`/api/advice?date=${today}`);

    expect(res.status).toBe(200);
    const advice = adviceSchema.parse(res.body);
    expect(advice.date).toBe(today);
    expect(advice).toMatchObject(llmText);
  });

  it("returns 400 without a date", async () => {
    const res = await asUser(newUserId()).get("/api/advice");

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: "Invalid date" });
  });

  it("returns 400 for a date that isn't around today", async () => {
    const res = await asUser(newUserId()).get("/api/advice?date=2026-03-01");

    expect(res.status).toBe(400);
  });

  it("compares last night's sleep with the user's average across all their check-ins", async () => {
    const userId = newUserId();
    const ratings = { mood: 3, energy: 3, soreness: 2, stress: 2 };
    await asUser(userId)
      .post("/api/check-ins")
      .send({ ...ratings, date: "2026-02-01", sleepMinutes: 360 });
    await asUser(userId)
      .post("/api/check-ins")
      .send({ ...ratings, date: today, sleepMinutes: 480 });

    const sleep = (await getAdvice(userId)).factors.find(
      (factor) => factor.key === "sleep",
    );

    // (6 h + 8 h) / 2 check-ins = 7 h, the same as the summary's averageSleep.
    expect(sleep?.detail).toBe("8.0 h · usual 7.0 h");
  });

  it("says rest without asking the model when the user has an ongoing fever", async () => {
    const userId = newUserId();
    await asUser(userId).post("/api/illnesses").send(fever);

    expect((await getAdvice(userId)).readiness).toBe("rest");
    expect(create).not.toHaveBeenCalled();
  });

  it("ignores other users' data", async () => {
    const userId = newUserId();
    const before = await getAdvice(userId);

    // Another user's fever would force rest if it leaked into this user's advice.
    await asUser(newUserId()).post("/api/illnesses").send(fever);
    const after = await getAdvice(userId);

    expect(after.readiness).not.toBe("rest");
    expect(after).toEqual(before);
  });

  describe("saved advice", () => {
    it("reuses the saved wording for a second request the same day, with no LLM call", async () => {
      const userId = newUserId();

      const first = await getAdvice(userId);
      const second = await getAdvice(userId);

      expect(create).toHaveBeenCalledTimes(1);
      expect(second).toEqual(first);
    });

    it("saves advice per user", async () => {
      await getAdvice(newUserId());
      await getAdvice(newUserId());

      expect(create).toHaveBeenCalledTimes(2);
    });

    // One entry of each kind that changes today's signals.
    it.each([
      [
        "a workout",
        "/api/activities",
        { date: today, type: "run", durationMinutes: 45, effort: 7 },
      ],
      [
        "a check-in",
        "/api/check-ins",
        {
          date: today,
          sleepMinutes: 300,
          mood: 3,
          energy: 2,
          soreness: 4,
          stress: 3,
        },
      ],
      // Last night's drinks limit today's readiness.
      ["drinks", "/api/alcohol", { date: "2026-03-09", drinks: 5 }],
      [
        "an illness",
        "/api/illnesses",
        {
          startDate: today,
          endDate: null,
          severity: "mild",
          symptoms: ["sore_throat"],
        },
      ],
      [
        "an injury",
        "/api/injuries",
        { startDate: today, endDate: null, bodyArea: "knee", severity: 6 },
      ],
      [
        "a trip to altitude",
        "/api/travel",
        {
          startDate: today,
          endDate: null,
          destination: "Leadville",
          altitudeM: 3100,
          timeZoneShift: null,
          notes: null,
        },
      ],
    ])("writes new wording after logging %s", async (_kind, path, entry) => {
      const userId = newUserId();
      await getAdvice(userId);
      create.mockResolvedValue(
        reply({ ...llmText, headline: "Keep it steady" }),
      );

      const logged = await asUser(userId).post(path).send(entry);
      expect(logged.status).toBe(201);
      const after = await getAdvice(userId);

      expect(create).toHaveBeenCalledTimes(2);
      expect(after.headline).toBe("Keep it steady");
    });

    it("writes new wording after an entry is edited or deleted", async () => {
      const userId = newUserId();
      const logged = await asUser(userId)
        .post("/api/alcohol")
        .send({ date: "2026-03-09", drinks: 5 });
      const { id } = z.object({ id: z.string() }).parse(logged.body);
      await getAdvice(userId);

      await asUser(userId).patch(`/api/alcohol/${id}`).send({ drinks: 8 });
      await getAdvice(userId);
      expect(create).toHaveBeenCalledTimes(2);

      await asUser(userId).delete(`/api/alcohol/${id}`);
      await getAdvice(userId);
      expect(create).toHaveBeenCalledTimes(3);
    });

    it("returns the rules-only advice when the LLM call fails", async () => {
      create.mockRejectedValue(new Error("Connection error"));

      const res = await asUser(newUserId()).get(`/api/advice?date=${today}`);

      expect(res.status).toBe(200);
      expect(adviceSchema.parse(res.body).headline).toBe("Good to go");
    });

    it("reuses rules-only wording for 15 minutes after a failure, then tries the LLM again", async () => {
      const userId = newUserId();
      create.mockRejectedValueOnce(new Error("Connection error"));
      await getAdvice(userId);

      vi.setSystemTime(new Date(`${today}T12:14:00`));
      expect((await getAdvice(userId)).headline).toBe("Good to go");
      expect(create).toHaveBeenCalledTimes(1);

      vi.setSystemTime(new Date(`${today}T12:16:00`));
      expect((await getAdvice(userId)).headline).toBe(llmText.headline);
      expect(create).toHaveBeenCalledTimes(2);
    });
  });
});
