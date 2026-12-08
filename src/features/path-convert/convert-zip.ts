import JSZip from "jszip";
import {
  CSS_EXTENSIONS,
  HTML_EXTENSIONS,
  MAX_ENTRIES,
  MAX_TEXT_BYTES,
  MAX_ZIP_BYTES,
} from "./constants";
import { convertCssFile } from "./convert-css";
import { convertHtmlFile, type ConvertFileResult } from "./convert-file";
import type { Change, ConvertOptions, ConvertResult, Warning, ZipErrorCode } from "./types";

export type ConvertZipResult = ConvertResult & { output: Uint8Array };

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
          const r: ConvertFileResult =
            kind === "html"
              ? convertHtmlFile(text, entry.name, opts)
              : convertCssFile(text, entry.name, opts);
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
