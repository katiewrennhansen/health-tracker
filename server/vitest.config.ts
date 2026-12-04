import { defineConfig } from "vitest/config";
import { testDatabaseUrl } from "./src/test/database-url.ts";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    globalSetup: ["./src/test/global-setup.ts"],
    setupFiles: ["./src/test/setup.ts"],
    env: {
      // `config.ts` validates these on import; the tests talk only to the test database.
      DATABASE_URL: testDatabaseUrl,
      CLERK_PUBLISHABLE_KEY: "pk_test_unused",
      CLERK_SECRET_KEY: "sk_test_unused",
      // The tests mock the OpenAI client; this only satisfies config validation.
      OPENAI_API_KEY: "sk-test-unused",
      // A made-up secret; the webhook tests sign their requests with it.
      CLERK_WEBHOOK_SIGNING_SECRET: `whsec_${Buffer.from("test-webhook-signing-secret").toString("base64")}`,
    },
  },
});
