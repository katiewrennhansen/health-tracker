import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3001),
  /** Local dev database from `npm run db:start` unless set. */
  DATABASE_URL: z
    .string()
    .startsWith("postgres")
    .default("postgres://postgres@localhost:5433/health_tracker"),
  CLERK_PUBLISHABLE_KEY: z.string().startsWith("pk_"),
  CLERK_SECRET_KEY: z.string().startsWith("sk_"),
  /**
   * Clerk dashboard → Webhooks → your endpoint's signing secret. Clerk's `verifyWebhook` reads it to
   * check webhook signatures; without it, every webhook is rejected.
   */
  CLERK_WEBHOOK_SIGNING_SECRET: z.string().startsWith("whsec_").optional(),
  /** Comma-separated frontend origins whose Clerk tokens the API accepts. */
  CLIENT_ORIGINS: z
    .string()
    .default("http://localhost:5173")
    .transform((value) => value.split(",").map((origin) => origin.trim())),
  /** OpenAI API key for writing the advice. Server only: it must never reach the client. */
  OPENAI_API_KEY: z.string().startsWith("sk-"),
  /** The model that writes the advice. */
  OPENAI_MODEL: z.string().min(1).default("gpt-5.4-mini"),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  // Names the problem variables but never prints their values (they include secrets).
  console.error(
    `Invalid environment variables (see server/.env.example):\n${z.prettifyError(parsed.error)}`,
  );
  process.exit(1);
}

/**
 * On Vercel, this deployment's own addresses (its unique URL, its branch URL and the production
 * domain), which Vercel sets as system environment variables. The client is served from the same
 * deployment, so its Clerk tokens come from one of these; every preview has its own URL, so they
 * can't be listed in CLIENT_ORIGINS ahead of time.
 */
const vercelOrigins = [
  process.env.VERCEL_URL,
  process.env.VERCEL_BRANCH_URL,
  process.env.VERCEL_PROJECT_PRODUCTION_URL,
]
  .filter((host) => host !== undefined && host !== "")
  .map((host) => `https://${host}`);

/** Validated environment. Read settings from here, not from process.env. */
export const config = {
  ...parsed.data,
  CLIENT_ORIGINS: [...parsed.data.CLIENT_ORIGINS, ...vercelOrigins],
};
