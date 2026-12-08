import { describe, expect, it } from "vitest";
import { newUserId } from "../test/new-user-id.ts";
import { getSavedAdvice, saveAdvice } from "./advice.ts";

/** "Today" for every test below. */
const today = "2026-03-31";

describe("saved advice", () => {
  const wording = {
    signalsHash: "abc",
    source: "llm",
    headline: "Good to go",
    summary: "Nothing is holding you back.",
    suggestedSession: "45 min run, effort 7 out of 10",
  } as const;

  it("returns null when nothing is saved for the day", async () => {
    expect(await getSavedAdvice(newUserId(), today)).toBeNull();
  });

  it("saves one row per user per day, replacing earlier wording for that day", async () => {
    const userId = newUserId();
    await saveAdvice(userId, today, wording);
    await saveAdvice(userId, today, {
      ...wording,
      signalsHash: "def",
      source: "rules",
    });

    expect(await getSavedAdvice(userId, today)).toEqual({
      ...wording,
      signalsHash: "def",
      source: "rules",
      updatedAt: expect.any(Date) as Date,
    });
    expect(await getSavedAdvice(userId, "2026-03-30")).toBeNull();
  });

  it("never returns another user's advice", async () => {
    await saveAdvice(newUserId(), today, wording);

    expect(await getSavedAdvice(newUserId(), today)).toBeNull();
  });
});
