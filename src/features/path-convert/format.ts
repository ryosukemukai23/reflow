import type { OutputFormat } from "./types";

export type FormatOptions = {
  format: OutputFormat;
  origin: string;
  basePath: string;
};

export function normalizeBasePath(basePath: string): string {
  const segs = basePath.split("/").filter(Boolean);
  return segs.length === 0 ? "/" : "/" + segs.join("/") + "/";
}

export function formatPath(target: string, fromFile: string, opts: FormatOptions): string {
  if (opts.format === "relative") return toRelative(target, fromFile);
  const rooted = normalizeBasePath(opts.basePath) + target;
  if (opts.format === "rootRelative") return rooted;
  return opts.origin.replace(/\/+$/, "") + rooted;
}

function toRelative(target: string, fromFile: string): string {
  const fromDir = fromFile.split("/").filter(Boolean).slice(0, -1);
  const segs = target.split("/").filter(Boolean);
  const isDir = target === "" || target.endsWith("/");
  const file = isDir ? "" : (segs.pop() as string);
  let common = 0;
  while (common < fromDir.length && common < segs.length && fromDir[common] === segs[common]) common++;
  const ups = fromDir.length - common;
  const rest = segs.slice(common).map((s) => s + "/").join("");
  const out = "../".repeat(ups) + rest + file;
  return out === "" ? "./" : out;
}
