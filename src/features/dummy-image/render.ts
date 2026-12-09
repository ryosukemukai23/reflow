import JSZip from "jszip";
import { fileName, labelOf, normalizeColor, type ImageSpec } from "./spec";

const FONT = '"Hiragino Sans", "Noto Sans JP", "Yu Gothic", sans-serif';

// canvas に、背景と中央の文字を描く。文字は幅に収まる大きさに合わせる
export function draw(canvas: HTMLCanvasElement, spec: ImageSpec): void {
  const w = spec.width;
  const h = spec.height;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = normalizeColor(spec.bg) ?? "#cccccc";
  ctx.fillRect(0, 0, w, h);

  const text = labelOf(spec);
  ctx.font = `100px ${FONT}`;
  const measured = ctx.measureText(text).width || 1;
  const size = Math.max(4, Math.min(h * 0.5, (w * 0.84 * 100) / measured));
  ctx.font = `${size}px ${FONT}`;
  ctx.fillStyle = normalizeColor(spec.fg) ?? "#333333";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, w / 2, h / 2);
}

export async function renderBlob(spec: ImageSpec): Promise<Blob> {
  const canvas = document.createElement("canvas");
  draw(canvas, spec);
  const mime = spec.format === "jpg" ? "image/jpeg" : "image/png";
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, mime, 0.92));
  if (!blob) throw new Error("toBlob failed");
  return blob;
}

export async function renderZip(specs: readonly ImageSpec[]): Promise<Blob> {
  const zip = new JSZip();
  for (const spec of specs) {
    zip.file(fileName(spec), await renderBlob(spec));
  }
  return zip.generateAsync({ type: "blob" });
}
