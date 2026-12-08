import JSZip from "jszip";
import type { PickedFile } from "@/lib/dropzone";

export type OutFormat = "original" | "jpeg" | "webp" | "png";
export interface Settings {
  maxWidth: number;
  maxHeight: number;
  quality: number; // 1-100
}
export interface ImageItem {
  id: string;
  file: File;
  path: string;
  isSvg: boolean;
  checked: boolean;
  format: OutFormat;
  thumbUrl: string;
}
export interface ConvertLog {
  path: string;
  before: number;
  after: number;
  note: "svg" | "kept-original" | "converted" | "error";
  error?: string;
}

const IMAGE_EXT = /\.(jpe?g|png|gif|webp|bmp)$/i;
const SVG_EXT = /\.svg$/i;
export const isSupported = (path: string) => IMAGE_EXT.test(path) || SVG_EXT.test(path);

export function createItems(files: PickedFile[], defaultFormat: OutFormat): ImageItem[] {
  return files
    .filter((f) => isSupported(f.path))
    .map((f, i) => {
      const isSvg = SVG_EXT.test(f.path);
      return {
        id: `f${i}`,
        file: f.file,
        path: f.path,
        isSvg,
        checked: true,
        format: isSvg ? "original" : defaultFormat,
        thumbUrl: URL.createObjectURL(f.file),
      };
    });
}

export function outputPath(path: string, format: OutFormat, isSvg: boolean): string {
  if (isSvg || format === "original") return path;
  return path.replace(/\.[^./]+$/, "") + "." + (format === "jpeg" ? "jpg" : format);
}

export function scaleSize(width: number, height: number, maxW: number, maxH: number) {
  const ratio = Math.min(maxW / width, maxH / height, 1);
  return {
    width: Math.round(width * ratio),
    height: Math.round(height * ratio),
    resized: ratio < 1,
  };
}

const MIME: Record<Exclude<OutFormat, "original">, string> = {
  jpeg: "image/jpeg",
  webp: "image/webp",
  png: "image/png",
};

async function resizeImage(file: File, s: Settings, format: OutFormat) {
  const bitmap = await createImageBitmap(file);
  const { width, height, resized } = scaleSize(
    bitmap.width,
    bitmap.height,
    s.maxWidth,
    s.maxHeight,
  );
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas-unsupported");
  if (format === "jpeg") {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const mime = format === "original" ? file.type || "image/png" : MIME[format];
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, mime, s.quality / 100));
  if (!blob) throw new Error("convert-failed");
  return { blob, resized };
}

/** 選択画像を変換してZIPにまとめる。進捗は onProgress で通知 */
export async function buildZip(
  items: ImageItem[],
  s: Settings,
  onProgress: (done: number, total: number, log: ConvertLog) => void,
) {
  const zip = new JSZip();
  let before = 0;
  let after = 0;
  for (const [i, item] of items.entries()) {
    const size = item.file.size;
    let log: ConvertLog;
    try {
      if (item.isSvg) {
        zip.file(item.path, item.file);
        log = { path: item.path, before: size, after: size, note: "svg" };
      } else {
        const explicit = item.format !== "original";
        const { blob, resized } = await resizeImage(item.file, s, item.format);
        const keep = !explicit && !resized && blob.size >= size;
        const path = keep ? item.path : outputPath(item.path, item.format, false);
        zip.file(path, keep ? item.file : blob);
        log = {
          path,
          before: size,
          after: keep ? size : blob.size,
          note: keep ? "kept-original" : "converted",
        };
      }
      before += log.before;
      after += log.after;
    } catch (e) {
      log = {
        path: item.path,
        before: size,
        after: size,
        note: "error",
        error: e instanceof Error ? e.message : String(e),
      };
    }
    onProgress(i + 1, items.length, log);
  }
  return { blob: await zip.generateAsync({ type: "blob" }), before, after };
}
