import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import { fileURLToPath, URL } from "node:url";
import { getBuildVersion } from "./build/version.ts";

export default defineConfig({
  define: { __HTTPBIN_GIT_VERSION__: JSON.stringify(getBuildVersion()) },
  plugins: [svelte(), tailwindcss(), cloudflare({ viteEnvironment: { name: "worker" } })],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  environments: { worker: { build: { sourcemap: true } } },
});
