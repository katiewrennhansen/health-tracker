/** Postgres error code for a unique constraint violation. */
const uniqueViolation = "23505";

/** The Postgres error behind `err`: Drizzle wraps driver errors and keeps the original on `cause`. */
const postgresError = (err: unknown): object | undefined => {
  if (typeof err !== "object" || err === null) return undefined;
  if ("code" in err) return err;
  return "cause" in err ? postgresError(err.cause) : undefined;
};

/**
 * Whether `err` is a unique constraint violation, optionally on one named constraint
 * (e.g. "daily_checkins_user_date_unique"). Lets a route turn an expected clash into a 409
 * instead of a generic 500.
 */
export const isUniqueViolation = (err: unknown, constraint?: string) => {
  const pgError = postgresError(err);
  if (!pgError || !("code" in pgError) || pgError.code !== uniqueViolation) {
    return false;
  }
  return (
    constraint === undefined ||
    ("constraint" in pgError && pgError.constraint === constraint)
  );
};
