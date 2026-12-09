export type DecodeResult =
  | { ok: true; text: string }
  | { ok: false; error: "invalid" | "notText" };

function bytesToBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x2000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x2000));
  }
  return btoa(bin);
}

export function encodeBase64(text: string, urlSafe = false): string {
  const b64 = bytesToBase64(new TextEncoder().encode(text));
  if (!urlSafe) return b64;
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeBase64(input: string): DecodeResult {
  const cleaned = input.replace(/\s+/g, "");
  if (cleaned === "") return { ok: true, text: "" };
  if (!/^[A-Za-z0-9+/_-]+={0,2}$/.test(cleaned)) return { ok: false, error: "invalid" };

  const body = cleaned.replace(/=+$/, "").replace(/-/g, "+").replace(/_/g, "/");
  if (body.length % 4 === 1) return { ok: false, error: "invalid" };
  const padded = body + "=".repeat((4 - (body.length % 4)) % 4);

  let bin: string;
  try {
    bin = atob(padded);
  } catch {
    return { ok: false, error: "invalid" };
  }
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  try {
    return { ok: true, text: new TextDecoder("utf-8", { fatal: true }).decode(bytes) };
  } catch {
    return { ok: false, error: "notText" };
  }
}
