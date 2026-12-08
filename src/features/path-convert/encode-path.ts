const ALWAYS = /[\s?#%"'<>\\]/;

export type EncodeStyle = "raw" | "percent";

export function detectStyle(path: string): EncodeStyle {
  return /%[0-9a-f]{2}/i.test(path) ? "percent" : "raw";
}

export function encodePath(path: string, style: EncodeStyle): string {
  let out = "";
  for (const ch of path) {
    if (ALWAYS.test(ch) || (style === "percent" && ch.charCodeAt(0) > 127)) out += encodeChar(ch);
    else out += ch;
  }
  return out;
}

function encodeChar(ch: string): string {
  if (ch.charCodeAt(0) < 128) return "%" + ch.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0");
  try {
    return encodeURIComponent(ch);
  } catch {
    return ch;
  }
}
