import { defineConfig } from "vite";
import solid from "@solidjs/vite-plugin";
import { cloudflare } from "@cloudflare/vite-plugin";
import { fileURLToPath, URL } from "node:url";
import { getBuildVersion } from "./build/version.ts";

export default defineConfig({
  define: { __HTTPBIN_GIT_VERSION__: JSON.stringify(getBuildVersion()) },
  plugins: [solid(), cloudflare({ viteEnvironment: { name: "worker" } })],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  environments: { worker: { build: { sourcemap: true } } },
});
