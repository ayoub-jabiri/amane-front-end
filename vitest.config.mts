import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    react(),
    // Mirrors the `*.geojson` JSON rule in next.config.ts.
    {
      name: "geojson",
      transform: (code, id) =>
        id.endsWith(".geojson")
          ? { code: `export default ${code}`, map: null }
          : undefined,
    },
  ],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
