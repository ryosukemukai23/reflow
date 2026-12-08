import JSZip from "jszip";
import {
  CSS_EXTENSIONS,
  HTML_EXTENSIONS,
  MAX_ENTRIES,
  MAX_TEXT_BYTES,
  MAX_UNCOMPRESSED_BYTES,
  MAX_ZIP_BYTES,
} from "./constants";
import { convertCssFile } from "./convert-css";
import { convertHtmlFile, type ConvertFileResult } from "./convert-file";
import type { Change, ConvertOptions, ConvertResult, Warning, ZipErrorCode } from "./types";

export type ConvertZipResult = ConvertResult & { output: Uint8Array };

export type ConvertZipLimits = { maxUncompressedBytes?: number };

export function targetExists(target: string, files: ReadonlySet<string>): boolean {
  if (target === "") return files.has("index.html") || files.has("index.htm");
  if (target.endsWith("/")) return files.has(target + "index.html") || files.has(target + "index.htm");
  return files.has(target) || files.has(target + "/index.html") || files.has(target + "/index.htm");
}

export class ZipConvertError extends Error {
  readonly code: ZipErrorCode;

  constructor(code: ZipErrorCode) {
    super(code);
    this.name = "ZipConvertError";
    this.code = code;
  }
}

export function isUnsafePath(name: string): boolean {
  if (name === "" || name.startsWith("/") || name.includes("\\") || name.includes("\0")) return true;
  if (/^[a-zA-Z]:/.test(name)) return true;
  return name.split("/").some((seg) => seg === "..");
}

function kindOf(name: string): "html" | "css" | null {
  const lower = name.toLowerCase();
  if (HTML_EXTENSIONS.some((e) => lower.endsWith(e))) return "html";
  if (CSS_EXTENSIONS.some((e) => lower.endsWith(e))) return "css";
  return null;
}

function decodeUtf8(bytes: Uint8Array): string | null {
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return null;
  }
}

export async function convertZip(
  data: Uint8Array | ArrayBuffer,
  opts: ConvertOptions,
  limits: ConvertZipLimits = {},
): Promise<ConvertZipResult> {
  if (data.byteLength > MAX_ZIP_BYTES) throw new ZipConvertError("zipTooLarge");

  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(data);
  } catch {
    throw new ZipConvertError("invalidZip");
  }

  const entries = Object.values(zip.files).filter((e) => !e.dir);
  if (entries.length === 0) throw new ZipConvertError("emptyZip");
  if (entries.length > MAX_ENTRIES) throw new ZipConvertError("tooManyEntries");

  const limit = limits.maxUncompressedBytes ?? MAX_UNCOMPRESSED_BYTES;
  let declared = 0;
  for (const e of entries) {
    const size = (e as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize;
    if (typeof size === "number") declared += size;
  }
  if (declared > limit) throw new ZipConvertError("extractedTooLarge");

  const fileSet = new Set(entries.map((e) => e.name));
  const seenMissing = new Set<string>();
  let total = 0;

  const out = new JSZip();
  const changes: Change[] = [];
  const warnings: Warning[] = [];
  const counts = { html: 0, css: 0, inline: 0, total: 0 };

  for (const entry of entries) {
    const original =
      (entry as unknown as { unsafeOriginalName?: string }).unsafeOriginalName ?? entry.name;
    if (isUnsafePath(original)) {
      warnings.push({ code: "unsafeEntryPath", file: original });
      continue;
    }

    const bytes = await entry.async("uint8array");
    total += bytes.length;
    if (total > limit) throw new ZipConvertError("extractedTooLarge");
    let result: Uint8Array = bytes;
    const kind = kindOf(entry.name);

    if (kind) {
      if (bytes.length > MAX_TEXT_BYTES) {
        warnings.push({ code: "tooLargeText", file: entry.name });
      } else {
        const text = decodeUtf8(bytes);
        if (text === null) {
          warnings.push({ code: "nonUtf8", file: entry.name });
        } else {
          const onTarget = (target: string) => {
            if (targetExists(target, fileSet)) return;
            const key = entry.name + "\0" + target;
            if (seenMissing.has(key)) return;
            seenMissing.add(key);
            warnings.push({ code: "missingTarget", file: entry.name, detail: "/" + target });
          };
          const r: ConvertFileResult =
            kind === "html"
              ? convertHtmlFile(text, entry.name, opts, onTarget)
              : convertCssFile(text, entry.name, opts, onTarget);
          changes.push(...r.changes);
          warnings.push(...r.warnings);
          counts.html += r.counts.html;
          counts.css += r.counts.css;
          counts.inline += r.counts.inline;
          counts.total += r.counts.total;
          if (r.changes.length > 0) result = new TextEncoder().encode(r.text);
        }
      }
    }

    out.file(entry.name, result, { date: entry.date, binary: true });
  }

  const output = await out.generateAsync({ type: "uint8array", compression: "DEFLATE" });
  return { output, changes, warnings, counts };
}
