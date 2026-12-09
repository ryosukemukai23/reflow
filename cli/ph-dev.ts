import type { Plugin } from "vite";
import { handlePh } from "../src/features/dummy-image/handler";

// npm run dev で /api/ph/… を開けるようにする。本番は Vercel の関数（api/ph）が返す
export function phDev(): Plugin {
  return {
    name: "reflow-ph-dev",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url ?? "";
        if (!url.startsWith("/api/ph/") || (req.method !== "GET" && req.method !== "HEAD")) {
          next();
          return;
        }
        const r = handlePh(url);
        res.statusCode = r.status;
        res.setHeader("Content-Type", r.type);
        res.setHeader("Cache-Control", "no-store");
        res.end(req.method === "HEAD" ? undefined : r.body);
      });
    },
  };
}
