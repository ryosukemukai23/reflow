export type ImageFormat = "png" | "jpg";

export interface ImageSpec {
  width: number;
  height: number;
  bg: string;
  fg: string;
  label: string;
  format: ImageFormat;
}

export const MIN_SIZE = 1;
export const MAX_SIZE = 4000;
export const MAX_SIZES = 30;

export const PRESETS: readonly { id: string; width: number; height: number }[] = [
  { id: "ogp", width: 1200, height: 630 },
  { id: "banner", width: 728, height: 90 },
  { id: "hero", width: 1920, height: 800 },
  { id: "square", width: 400, height: 400 },
  { id: "card", width: 600, height: 400 },
  { id: "thumb", width: 150, height: 150 },
  { id: "favicon", width: 32, height: 32 },
];

export const DEFAULT_SPEC: ImageSpec = {
  width: 600,
  height: 400,
  bg: "#cccccc",
  fg: "#333333",
  label: "",
  format: "png",
};

export function clampSize(n: number): number {
  if (!Number.isFinite(n)) return MIN_SIZE;
  return Math.min(MAX_SIZE, Math.max(MIN_SIZE, Math.trunc(n)));
}

// #rgb と #rrggbb を、小文字の #rrggbb にそろえる。読めなければ null
export function normalizeColor(input: string): string | null {
  const m = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(input.trim());
  if (!m) return null;
  let hex = (m[1] ?? "").toLowerCase();
  if (hex.length === 3) hex = [...hex].map((c) => c + c).join("");
  return "#" + hex;
}

// 背景色の上で読みやすい文字色(黒か白)を選ぶ
export function readableText(bg: string): string {
  const hex = normalizeColor(bg);
  if (!hex) return "#000000";
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#000000" : "#ffffff";
}

export function labelOf(spec: Pick<ImageSpec, "width" | "height" | "label">): string {
  const custom = spec.label.trim();
  return custom !== "" ? custom : `${spec.width}×${spec.height}`;
}

export function fileName(spec: Pick<ImageSpec, "width" | "height" | "format">): string {
  return `dummy-${spec.width}x${spec.height}.${spec.format}`;
}

export function imgTag(spec: ImageSpec, dir: string): string {
  const base = dir.trim().replace(/\/+$/, "");
  const src = base === "" ? fileName(spec) : `${base}/${fileName(spec)}`;
  return `<img src="${src}" width="${spec.width}" height="${spec.height}" alt="">`;
}

// "600x400, 300x200" のような入力を、サイズの一覧にする。同じサイズは1つにまとめる
export function parseSizes(input: string): {
  sizes: { width: number; height: number }[];
  invalid: string[];
} {
  const sizes: { width: number; height: number }[] = [];
  const invalid: string[] = [];
  const seen = new Set<string>();
  for (const raw of input.split(/[\s,、;]+/)) {
    const part = raw.trim();
    if (part === "") continue;
    const m = /^(\d{1,5})\s*[x×*]\s*(\d{1,5})$/i.exec(part);
    const w = m ? Number(m[1]) : 0;
    const h = m ? Number(m[2]) : 0;
    if (!m || w < MIN_SIZE || h < MIN_SIZE || w > MAX_SIZE || h > MAX_SIZE) {
      invalid.push(part);
      continue;
    }
    const key = `${w}x${h}`;
    if (seen.has(key)) continue;
    seen.add(key);
    sizes.push({ width: w, height: h });
  }
  return { sizes, invalid };
}
