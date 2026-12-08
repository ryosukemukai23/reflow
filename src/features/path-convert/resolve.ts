import type { RefClass } from "./classify";
import { normalizeBasePath } from "./format";

export type ResolveInput = {
  path: string;
  refClass: Exclude<RefClass, "skip" | "external">;
  fromFile: string;
  basePath: string;
};

export function resolveTarget(input: ResolveInput): string | null {
  const { path, refClass, fromFile } = input;
  if (path === "") return null;
  if (refClass === "relative") return join(dirOf(fromFile), path);
  const sitePath = refClass === "ownAbsolute" ? urlPath(path) : path;
  if (sitePath === null) return null;
  return fromSitePath(sitePath, normalizeBasePath(input.basePath));
}

function dirOf(file: string): string[] {
  return file.split("/").filter(Boolean).slice(0, -1);
}

function urlPath(url: string): string | null {
  try {
    return new URL(url.startsWith("//") ? "https:" + url : url).pathname;
  } catch {
    return null;
  }
}

function fromSitePath(sitePath: string, base: string): string | null {
  if (base === "/") return join([], sitePath);
  if (sitePath === base.slice(0, -1)) return "";
  if (!sitePath.startsWith(base)) return null;
  return join([], sitePath.slice(base.length));
}

function decode(seg: string): string | null {
  try {
    const d = decodeURIComponent(seg);
    return d === "." || d === ".." || d.includes("/") ? null : d;
  } catch {
    return null;
  }
}

function join(baseSegs: string[], rel: string): string | null {
  const segs = [...baseSegs];
  const parts = rel.split("/");
  for (const p of parts) {
    if (p === "" || p === ".") continue;
    if (p === "..") {
      if (segs.length === 0) return null;
      segs.pop();
      continue;
    }
    const d = decode(p);
    if (d === null) return null;
    segs.push(d);
  }
  const last = parts[parts.length - 1];
  const isDir = last === "" || last === "." || last === "..";
  const body = segs.join("/");
  if (body === "") return "";
  return isDir ? body + "/" : body;
}
