import { illnesses } from "./schema.ts";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "./client.ts";
import type { IllnessInput, IllnessPatch } from "@health-tracker/shared";

const generateIllnessSelect = (i: typeof illnesses) => ({
  id: i.id,
  startDate: i.startDate,
  endDate: i.endDate,
  severity: i.severity,
  symptoms: i.symptoms,
  createdAt: i.createdAt,
  updatedAt: i.updatedAt,
});

const notDeleted = isNull(illnesses.deletedAt);

export const getIllnesses = (userId: string) => {
  return db
    .select(generateIllnessSelect(illnesses))
    .from(illnesses)
    .where(and(eq(illnesses.userId, userId), notDeleted))
    .orderBy(desc(illnesses.startDate));
};

export const createIllness = async (
  userId: string,
  illnessData: IllnessInput,
) => {
  const [row] = await db
    .insert(illnesses)
    .values({ userId, ...illnessData })
    .returning(generateIllnessSelect(illnesses));

  return row;
};

/** Updates only the fields in `patch`. Returns null if the user has no illness with that ID. */
export const updateIllness = async (
  userId: string,
  id: string,
  patch: IllnessPatch,
) => {
  const [row] = await db
    .update(illnesses)
    .set(patch)
    .where(and(eq(illnesses.userId, userId), eq(illnesses.id, id), notDeleted))
    .returning(generateIllnessSelect(illnesses));

  return row ?? null;
};

/** Deletes one of the user's illnesses. Returns false if the user has no illness with that ID. */
export const deleteIllness = async (
  userId: string,
  id: string,
): Promise<boolean> => {
  const result = await db
    .update(illnesses)
    .set({ deletedAt: new Date() })
    .where(and(eq(illnesses.userId, userId), eq(illnesses.id, id), notDeleted));
  return (result.rowCount ?? 0) > 0;
};
