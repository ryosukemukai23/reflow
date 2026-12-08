import { spawn } from "node:child_process";
import type { IncomingMessage, ServerResponse } from "node:http";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import JSZip from "jszip";
import type { Plugin } from "vite";

interface RunBody {
  cmd?: string;
  url?: string;
  pages?: number;
  delay?: number;
  name?: string;
  links?: number;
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
  if (b.cmd !== "clone" && b.cmd !== "check") return null;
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
  if (b.cmd === "check") {
    const links = Math.floor(Number(b.links ?? 30));
    if (!Number.isFinite(links) || links < 0 || links > 100) return null;
    return [
      "tsx",
      "cli/check.ts",
      url,
      "--pages",
      String(pages),
      "--delay",
      String(delay),
      "--links",
      String(links),
      "--json",
    ];
  }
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
        const u = new URL(req.url ?? "/", "http://localhost");
        if (req.method === "GET" && u.pathname === "/zip") {
          if (running) return text(res, 409, "実行中です");
          const name = u.searchParams.get("name") ?? "";
          if (!NAME_RE.test(name)) return text(res, 400, "不正な名前です");
          void sendZip(res, name);
          return;
        }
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
            if (args[1] === "cli/clone.ts") {
              res.write("$ npm run clone -- " + args.slice(2).join(" ") + "\n");
            }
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

const NAME_RE = /^\w[\w-]{0,39}$/;
const MAX_ZIP_BYTES = 300_000_000;

async function addDir(zip: JSZip, dir: string, prefix: string, total: { bytes: number }): Promise<void> {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    const rel = prefix ? prefix + "/" + e.name : e.name;
    if (e.isDirectory()) {
      await addDir(zip, full, rel, total);
    } else if (e.isFile()) {
      const data = await readFile(full);
      total.bytes += data.length;
      if (total.bytes > MAX_ZIP_BYTES) throw new Error("too large");
      zip.file(rel, data);
    }
  }
}

async function sendZip(res: ServerResponse, name: string): Promise<void> {
  const dir = path.join(process.cwd(), "clone-out", name);
  try {
    if (!(await stat(dir)).isDirectory()) return text(res, 404, "not found");
  } catch {
    return text(res, 404, "not found");
  }
  try {
    const zip = new JSZip();
    await addDir(zip, dir, "", { bytes: 0 });
    const buf = await zip.generateAsync({ type: "nodebuffer" });
    res.writeHead(200, {
      "content-type": "application/zip",
      "cache-control": "no-store",
      "content-length": String(buf.length),
    });
    res.end(buf);
  } catch (e) {
    text(res, (e as Error).message === "too large" ? 413 : 500, "zip failed");
  }
}
