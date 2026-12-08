import type { IndexMode } from "./types";

const INDEX_FILE = /(^|\/)index\.html?$/i;

export function applyIndexMode(target: string, mode: IndexMode): string {
  if (mode === "directory") return target.replace(INDEX_FILE, (_m, lead: string) => lead);
  if (target === "" || target.endsWith("/")) return target + "index.html";
  return target;
}
