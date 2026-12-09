import { MAX_SIZE, MIN_SIZE, normalizeColor, readableText } from "./spec.js";

export const MAX_TEXT = 40;
export const MIN_FONT = 4;
export const MAX_FONT = 1000;

export interface PhSpec {
  width: number;
  height: number;
  bg: string;
  fg: string;
  fontSize: number | null;
  text: string;
}

export type PhError = "path" | "format" | "size" | "color" | "fontSize";
export type PhResult = { ok: true; spec: PhSpec } | { ok: false; error: PhError };

const fail = (error: PhError): PhResult => ({ ok: false, error });

function isControl(ch: string): boolean {
  const code = ch.codePointAt(0) ?? 0;
  return code < 0x20 || code === 0x7f;
}

export function cleanText(input: string): string {
  const noControl = [...input].map((ch) => (isControl(ch) ? " " : ch)).join("").trim();
  return [...noControl].slice(0, MAX_TEXT).join("");
}

// /ph/ より後ろの区切りを読む。色や文字サイズの数で、意味が決まる
//   {幅}x{高さ}.svg
//   {文字色}/{幅}x{高さ}.svg
//   {背景色}/{文字色}/{幅}x{高さ}.svg
//   {文字サイズ}/{背景色}/{文字色}/{幅}x{高さ}.svg
export function parsePh(segments: readonly string[], text: string | null): PhResult {
  const last = segments[segments.length - 1] ?? "";
  const m = /^(\d{1,5})x(\d{1,5})\.([A-Za-z]+)$/.exec(last);
  if (!m) return fail("path");
  if ((m[3] ?? "").toLowerCase() !== "svg") return fail("format");

  const width = Number(m[1]);
  const height = Number(m[2]);
  if (width < MIN_SIZE || width > MAX_SIZE || height < MIN_SIZE || height > MAX_SIZE) {
    return fail("size");
  }

  const head = segments.slice(0, -1);
  if (head.length > 3) return fail("path");

  let fontSize: number | null = null;
  let bgRaw: string | undefined;
  let fgRaw: string | undefined;
  if (head.length === 1) {
    fgRaw = head[0];
  } else if (head.length === 2) {
    bgRaw = head[0];
    fgRaw = head[1];
  } else if (head.length === 3) {
    const sizeRaw = head[0] ?? "";
    if (!/^\d{1,4}$/.test(sizeRaw)) return fail("fontSize");
    fontSize = Number(sizeRaw);
    if (fontSize < MIN_FONT || fontSize > MAX_FONT) return fail("fontSize");
    bgRaw = head[1];
    fgRaw = head[2];
  }

  const bg = bgRaw === undefined ? "#cccccc" : normalizeColor(bgRaw);
  if (bg === null) return fail("color");
  const fg = fgRaw === undefined ? readableText(bg) : normalizeColor(fgRaw);
  if (fg === null) return fail("color");

  return { ok: true, spec: { width, height, bg, fg, fontSize, text: cleanText(text ?? "") } };
}

// 画面と関数で同じ URL の形を使う。# は付けない
export function buildPhPath(spec: PhSpec): string {
  const head = [
    ...(spec.fontSize === null ? [] : [String(spec.fontSize)]),
    spec.bg.replace("#", ""),
    spec.fg.replace("#", ""),
  ];
  const file = `${spec.width}x${spec.height}.svg`;
  const query = spec.text === "" ? "" : `?text=${encodeURIComponent(spec.text)}`;
  return `/api/ph/${head.join("/")}/${file}${query}`;
}

const escapeXml = (s: string): string =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// 全角の文字は幅1、半角は幅0.58として、文字の長さをおおまかに数える
function emWidth(text: string): number {
  let em = 0;
  for (const ch of text) em += (ch.codePointAt(0) ?? 0) > 0x2e7f ? 1 : 0.58;
  return Math.max(em, 0.1);
}

export function buildSvg(spec: PhSpec): string {
  const { width: w, height: h } = spec;
  const label = spec.text !== "" ? spec.text : `${w}×${h}`;
  const fit = Math.min(h * 0.5, (w * 0.84) / emWidth(label));
  const size = spec.fontSize ?? Math.max(MIN_FONT, fit);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
    `<rect width="100%" height="100%" fill="${spec.bg}"/>` +
    `<text x="50%" y="50%" fill="${spec.fg}" font-size="${size.toFixed(2)}" ` +
    `font-family="'Hiragino Sans','Noto Sans JP','Yu Gothic',sans-serif" ` +
    `text-anchor="middle" dominant-baseline="central">${escapeXml(label)}</text></svg>`
  );
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

// 貼られた URL(絶対でも、パスだけでもよい)から /ph/ 以降を読む
export function parsePhUrl(input: string): PhResult {
  const trimmed = input.trim().split("#")[0] ?? "";
  const idx = trimmed.indexOf("/ph/");
  if (idx === -1) return fail("path");
  const rest = trimmed.slice(idx + 4);
  const q = rest.indexOf("?");
  const pathPart = q === -1 ? rest : rest.slice(0, q);
  const query = q === -1 ? "" : rest.slice(q + 1);
  const segments = pathPart.split("/").map(safeDecode);
  return parsePh(segments, new URLSearchParams(query).get("text"));
}

// 画面のプレビュー用。ネットを使わず、CSP の img-src data: で表示できる
export function svgDataUrl(spec: PhSpec): string {
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(buildSvg(spec));
}
