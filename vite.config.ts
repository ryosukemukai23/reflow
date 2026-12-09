import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { reflowBridge } from "./cli/bridge";
import { phDev } from "./cli/ph-dev";

export default defineConfig({
  base: "./",
  plugins: [react(), reflowBridge(), phDev()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: {
    watch: { ignored: ["**/clone-out/**", "**/sitemap-out/**", "**/rfix-out/**"] },
  },
  test: { environment: "node", include: ["src/**/*.test.{ts,tsx}"] },
});
