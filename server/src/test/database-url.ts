/**
 * The database the server tests run against. It is dropped and recreated on every run, so it must
 * never be the dev database: defaults to `health_tracker_test` on the local Postgres from
 * `npm run db:start`, and `TEST_DATABASE_URL` overrides it (e.g. in CI).
 */
export const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ??
  "postgres://postgres@localhost:5433/health_tracker_test";
