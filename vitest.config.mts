import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // server-only throws outside a React Server environment; tests run in plain Node.
      "server-only": fileURLToPath(new URL("./tests/server-only-stub.ts", import.meta.url)),
    },
  },
  test: {
    include: ["tests/**/*.test.ts"],
    // Set here rather than read from the machine, so every run behaves the same.
    // Empty values keep the tests on the in-process demo path, never a real database.
    env: {
      RATE_LIMIT_SALT: "test-only-rate-limit-salt-0123456789",
      TRUSTED_IP_HEADER: "",
      TRUSTED_PROXY_HOPS: "",
      VERCEL: "",
      LOCAL_DEMO: "",
      RESET_SIGNING_KEY: "",
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "",
      SUPABASE_SECRET_KEY: "",
      AI_API_KEY: "",
    },
  },
});
