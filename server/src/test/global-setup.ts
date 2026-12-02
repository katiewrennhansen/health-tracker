import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";
import { testDatabaseUrl } from "./database-url.ts";

const migrationsFolder = fileURLToPath(
  new URL("../../drizzle", import.meta.url),
);

/**
 * Runs once before all server tests: drops and recreates the test database, then applies every
 * migration in `server/drizzle/`, so each run starts from an empty, up-to-date schema.
 */
export const setup = async () => {
  const testUrl = new URL(testDatabaseUrl);
  const databaseName = decodeURIComponent(testUrl.pathname.slice(1));
  // Guard against ever dropping the dev (or any real) database.
  if (!databaseName.endsWith("_test")) {
    throw new Error(
      `Refusing to reset "${databaseName}": the test database name must end in "_test".`,
    );
  }

  // CREATE/DROP DATABASE can't run while connected to that database, so use the default one.
  const adminUrl = new URL(testUrl);
  adminUrl.pathname = "/postgres";
  const admin = new Client({ connectionString: adminUrl.toString() });
  try {
    await admin.connect();
  } catch (err) {
    throw new Error(
      `Can't reach Postgres for the server tests. Run \`npm run db:start\` (or set TEST_DATABASE_URL).`,
      { cause: err },
    );
  }
  try {
    const name = admin.escapeIdentifier(databaseName);
    await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
    await admin.query(`CREATE DATABASE ${name}`);
  } finally {
    await admin.end();
  }

  const client = new Client({ connectionString: testDatabaseUrl });
  await client.connect();
  try {
    await migrate(drizzle(client), { migrationsFolder });
  } finally {
    await client.end();
  }
};
