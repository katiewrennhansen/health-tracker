import { and, eq } from "drizzle-orm";
import { db } from "./client.ts";
import { dailyAdvice } from "./schema.ts";

/*
 * Today's advice wording, saved per user per day so the LLM is asked once for each set of signals.
 */

/** The stored wording for a day's advice, and what it was written from. */
export type SavedAdvice = Pick<
  typeof dailyAdvice.$inferSelect,
  "signalsHash" | "source" | "headline" | "summary" | "suggestedSession"
>;

/** The user's saved advice wording for `date`, with when it was written, or null if there is none. */
export const getSavedAdvice = async (userId: string, date: string) => {
  const [row] = await db
    .select({
      signalsHash: dailyAdvice.signalsHash,
      source: dailyAdvice.source,
      headline: dailyAdvice.headline,
      summary: dailyAdvice.summary,
      suggestedSession: dailyAdvice.suggestedSession,
      updatedAt: dailyAdvice.updatedAt,
    })
    .from(dailyAdvice)
    .where(and(eq(dailyAdvice.userId, userId), eq(dailyAdvice.date, date)));

  return row ?? null;
};

/**
 * Saves the user's advice wording for `date`, replacing any earlier wording for that day. One
 * atomic upsert on the (user, date) unique constraint, so two requests at once can't add a second
 * row.
 */
export const saveAdvice = async (
  userId: string,
  date: string,
  advice: SavedAdvice,
) => {
  // `updatedAt` from the server's clock, the one the route compares it with, on insert and on the
  // conflict path (where `$onUpdate` doesn't run).
  const updatedAt = new Date();
  await db
    .insert(dailyAdvice)
    .values({ userId, date, ...advice, updatedAt })
    .onConflictDoUpdate({
      target: [dailyAdvice.userId, dailyAdvice.date],
      set: { ...advice, updatedAt },
    });
};
