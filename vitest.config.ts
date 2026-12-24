import { defineConfig } from "vitest/config";
import solid from "@solidjs/vite-plugin";
import { fileURLToPath, URL } from "node:url";
export default defineConfig({
  plugins: [solid()],
  resolve: {
    conditions: ["browser"],
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: { environment: "happy-dom", include: ["tests/**/*.browser.ts", "tests/**/*.browser.tsx"] },
});
