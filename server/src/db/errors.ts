/** Postgres error codes for constraint violations the routes turn into 4xx responses. */
const uniqueViolation = "23505";
const checkViolation = "23514";

/** The Postgres error behind `err`: Drizzle wraps driver errors and keeps the original on `cause`. */
const postgresError = (err: unknown): object | undefined => {
  if (typeof err !== "object" || err === null) return undefined;
  if ("code" in err) return err;
  return "cause" in err ? postgresError(err.cause) : undefined;
};

/** Whether `err` is a Postgres error with `code`, optionally on one named constraint. */
const isViolation = (err: unknown, code: string, constraint?: string) => {
  const pgError = postgresError(err);
  if (!pgError || !("code" in pgError) || pgError.code !== code) {
    return false;
  }
  return (
    constraint === undefined ||
    ("constraint" in pgError && pgError.constraint === constraint)
  );
};

/**
 * Whether `err` is a unique constraint violation, optionally on one named constraint
 * (e.g. "daily_checkins_user_date_unique"). Lets a route turn an expected clash into a 409
 * instead of a generic 500.
 */
export const isUniqueViolation = (err: unknown, constraint?: string) =>
  isViolation(err, uniqueViolation, constraint);

/**
 * Whether `err` is a CHECK constraint violation, optionally on one named constraint
 * (e.g. "injuries_dates_check"). Lets a route turn a rule the request broke into a 400.
 */
export const isCheckViolation = (err: unknown, constraint?: string) =>
  isViolation(err, checkViolation, constraint);
