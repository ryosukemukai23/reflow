import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { reflowBridge } from "./cli/bridge";

export default defineConfig({
  base: "./",
  plugins: [react(), reflowBridge()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: {
    watch: { ignored: ["**/clone-out/**", "**/sitemap-out/**", "**/rfix-out/**"] },
  },
  test: { environment: "node", include: ["src/**/*.test.{ts,tsx}"] },
});
