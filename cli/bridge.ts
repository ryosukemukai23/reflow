import { spawn } from "node:child_process";
import type { IncomingMessage, ServerResponse } from "node:http";
import path from "node:path";
import type { Plugin } from "vite";

interface RunBody {
  cmd?: string;
  url?: string;
  pages?: number;
  delay?: number;
  name?: string;
}

function trusted(req: IncomingMessage): boolean {
  const host = req.headers.host ?? "";
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)) return false;
  const origin = req.headers.origin;
  if (origin) {
    try {
      if (new URL(origin).host !== host) return false;
    } catch {
      return false;
    }
  }
  return req.headers["x-reflow"] === "1";
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => {
      size += c.length;
      if (size > 10_000) {
        reject(new Error("too large"));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function buildArgs(b: RunBody): string[] | null {
  if (b.cmd !== "clone") return null;
  const url = String(b.url ?? "");
  try {
    if (!/^https?:$/.test(new URL(url).protocol)) return null;
  } catch {
    return null;
  }
  const pages = Math.floor(Number(b.pages ?? 1));
  const delay = Number(b.delay ?? 5);
  if (!Number.isFinite(pages) || pages < 1 || pages > 20) return null;
  if (!Number.isFinite(delay) || delay < 3 || delay > 600) return null;
  const name = /^\w[\w-]{0,39}$/.test(String(b.name ?? "")) ? String(b.name) : "site";
  return [
    "tsx",
    "cli/clone.ts",
    url,
    "--pages",
    String(pages),
    "--delay",
    String(delay),
    "--out",
    path.join("clone-out", name),
  ];
}

function text(res: ServerResponse, status: number, body: string): void {
  res.writeHead(status, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
  res.end(body);
}

/** dev サーバー専用。許可したコマンド(clone)だけをローカルで実行し、出力をストリームする */
export function reflowBridge(): Plugin {
  let running = false;
  return {
    name: "reflow-bridge",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/__reflow", (req, res) => {
        if (!trusted(req)) return text(res, 403, "forbidden");
        if (req.method === "GET" && req.url === "/ping") return text(res, 200, "reflow-bridge");
        if (req.method !== "POST" || req.url !== "/run") return text(res, 404, "not found");
        if (running) return text(res, 409, "別の実行が進行中です");
        readBody(req)
          .then((raw) => {
            const args = buildArgs(JSON.parse(raw) as RunBody);
            if (!args) return text(res, 400, "不正なパラメータです");
            running = true;
            res.writeHead(200, {
              "content-type": "text/plain; charset=utf-8",
              "cache-control": "no-store",
            });
            res.write("$ npm run clone -- " + args.slice(2).join(" ") + "\n");
            const child = spawn("npx", args, { cwd: process.cwd(), shell: false });
            child.stdout.on("data", (d: Buffer) => res.write(d));
            child.stderr.on("data", (d: Buffer) => res.write(d));
            child.on("error", (e) => {
              running = false;
              res.end("\n[error] " + e.message + "\n");
            });
            child.on("close", (code) => {
              running = false;
              res.end("\n[exit " + String(code) + "]\n");
            });
            res.on("close", () => child.kill());
          })
          .catch(() => text(res, 400, "不正なリクエストです"));
      });
    },
  };
}
