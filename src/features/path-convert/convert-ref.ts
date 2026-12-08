import { classify } from "./classify";
import { detectStyle, encodePath } from "./encode-path";
import { formatPath } from "./format";
import { applyIndexMode } from "./index-mode";
import { splitSuffix } from "./keep-suffix";
import { resolveTarget } from "./resolve";
import type { ConvertOptions } from "./types";

type ConvertRefOptions = {
  forceAbsolute?: boolean;
  onTarget?: (target: string) => void;
};

export function convertRef(
  value: string,
  fromFile: string,
  opts: ConvertOptions,
  refOptions: ConvertRefOptions = {},
): string | null {
  const v = value.trim();

  if (refOptions.forceAbsolute && !opts.origin.trim()) {
    return null;
  }

  const refClass = classify(v, opts.ownHosts);

  if (refClass === "skip" || refClass === "external") return null;

  const { path, suffix } = splitSuffix(v);

  const resolved = resolveTarget({
    path,
    refClass,
    fromFile,
    basePath: opts.basePath,
  });

  if (resolved === null) return null;

  refOptions.onTarget?.(resolved);

  const target = applyIndexMode(resolved, opts.indexMode);

  const convertOptions = refOptions.forceAbsolute
    ? { ...opts, format: "absolute" as const }
    : opts;

  const formatted = formatPath(target, fromFile, convertOptions);

  const out =
    encodeFormatted(formatted, convertOptions, detectStyle(path)) + suffix;

  if (sameRef(out, v)) return null;

  const lead = value.slice(0, value.indexOf(v));

  return lead + out + value.slice(lead.length + v.length);
}

function encodeFormatted(
  formatted: string,
  opts: ConvertOptions,
  style: "raw" | "percent",
): string {
  if (opts.format !== "absolute") return encodePath(formatted, style);

  const origin = opts.origin.replace(/\/+$/, "");

  return origin + encodePath(formatted.slice(origin.length), style);
}

function sameRef(a: string, b: string): boolean {
  const upper = (s: string) =>
    s.replace(/%[0-9a-f]{2}/gi, (m) => m.toUpperCase());

  return upper(a) === upper(b);
}
