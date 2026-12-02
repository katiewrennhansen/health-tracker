import { randomUUID } from "node:crypto";

/**
 * A fresh Clerk-style user ID. Every query is scoped to the user, so giving each test its own user
 * keeps tests independent (and safe to run in parallel) without clearing tables between them.
 */
export const newUserId = () => `user_test_${randomUUID()}`;
