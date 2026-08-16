import { defineConfig } from "vitest/config";

// Tests d'intégration contre un Supabase local (le vrai Postgres + triggers).
// Séparés des tests unitaires : plus lents, nécessitent `supabase start`.
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/integration/**/*.test.ts"],
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
