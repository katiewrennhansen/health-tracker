import { afterAll } from "vitest";
import { db } from "../db/client.ts";

// Each test file gets its own copy of the pool; close it so the worker can exit cleanly.
afterAll(async () => {
  await db.$client.end();
});
