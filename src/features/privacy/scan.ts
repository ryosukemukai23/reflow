export type Kind =
  | "privateKey"
  | "jwt"
  | "secret"
  | "email"
  | "card"
  | "phone"
  | "postal"
  | "ip";

export const KINDS: Kind[] = [
  "privateKey",
  "jwt",
  "secret",
  "email",
  "card",
  "phone",
  "postal",
  "ip",
];

export interface Finding {
  kind: Kind;
  start: number;
  end: number;
  value: string;
}

export interface MaskEntry {
  token: string;
  value: string;
  kind: Kind;
}

interface Rule {
  kind: Kind;
  re: RegExp;
  ok?: (value: string) => boolean;
}

const LABEL: Record<Kind, string> = {
  privateKey: "PRIVATE_KEY",
  jwt: "JWT",
  secret: "SECRET",
  email: "EMAIL",
  card: "CARD",
  phone: "PHONE",
  postal: "POSTAL",
  ip: "IP",
};

const FILE_EXT = new Set(["png", "jpg", "jpeg", "gif", "webp", "svg", "avif", "css", "js", "ts"]);

function okEmail(value: string): boolean {
  const tld = value.slice(value.lastIndexOf(".") + 1).toLowerCase();
  return !FILE_EXT.has(tld);
}

function okPhone(value: string): boolean {
  const digits = value.replace(/\D/g, "").length;
  return digits >= 10 && digits <= 12;
}

function luhn(digits: string): boolean {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = digits.charCodeAt(i) - 48;
    if (double) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    double = !double;
  }
  return sum % 10 === 0;
}

function okCard(value: string): boolean {
  const digits = value.replace(/[ -]/g, "");
  if (digits.length < 13 || digits.length > 19) return false;
  if (!/^(?:4|5[1-5]|2[2-7]|3[0-8]|6)/.test(digits)) return false;
  return luhn(digits);
}

function okIp(value: string): boolean {
  return !value.startsWith("127.") && value !== "0.0.0.0";
}

const RULES: Rule[] = [
  {
    kind: "privateKey",
    re: /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
  },
  { kind: "jwt", re: /eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g },
  { kind: "secret", re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g },
  { kind: "secret", re: /\bgh[pousr]_[A-Za-z0-9]{36,}\b/g },
  { kind: "secret", re: /\bgithub_pat_[A-Za-z0-9_]{22,}\b/g },
  { kind: "secret", re: /\b[sr]k_(?:live|test)_[A-Za-z0-9]{16,}\b/g },
  { kind: "secret", re: /\bxox[abprs]-[A-Za-z0-9-]{10,}/g },
  { kind: "secret", re: /\bAIza[0-9A-Za-z_-]{35}/g },
  { kind: "secret", re: /\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{20,}/g },
  {
    kind: "secret",
    re: /(?<=(?:api[_-]?key|secret|token|password|passwd|pwd)["']?\s*[:=]\s*["'])[^"'\s]{8,}(?=["'])/gi,
  },
  {
    kind: "email",
    re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g,
    ok: okEmail,
  },
  { kind: "card", re: /(?<![\d-])\d(?:[ -]?\d){12,18}(?![\d-])/g, ok: okCard },
  { kind: "phone", re: /(?<![\d-])0[5789]0-?\d{4}-?\d{4}(?![\d-])/g, ok: okPhone },
  { kind: "phone", re: /(?<![\d-])0\d{1,4}-\d{1,4}-\d{4}(?![\d-])/g, ok: okPhone },
  { kind: "phone", re: /(?<![\d-])0(?:120|800)-?\d{3}-?\d{3}(?![\d-])/g, ok: okPhone },
  { kind: "phone", re: /(?<![\w-])\+81[- ]?\d{1,4}[- ]?\d{1,4}[- ]?\d{4}(?![\d-])/g, ok: okPhone },
  { kind: "postal", re: /(?<![\d-])(?:〒\s?)?\d{3}-\d{4}(?![\d-])/g },
  {
    kind: "ip",
    re: /(?<![\d.])(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)(?![\d.])/g,
    ok: okIp,
  },
];

export function scan(text: string): Finding[] {
  const accepted: Finding[] = [];
  for (const rule of RULES) {
    for (const m of text.matchAll(rule.re)) {
      const value = m[0];
      const start = m.index ?? 0;
      const end = start + value.length;
      if (rule.ok && !rule.ok(value)) continue;
      if (accepted.some((f) => start < f.end && end > f.start)) continue;
      accepted.push({ kind: rule.kind, start, end, value });
    }
  }
  return accepted.sort((a, b) => a.start - b.start);
}

export function mask(
  text: string,
  findings: Finding[],
): { output: string; entries: MaskEntry[] } {
  const sorted = [...findings].sort((a, b) => a.start - b.start);
  const byValue = new Map<string, MaskEntry>();
  const counts = new Map<Kind, number>();
  let output = "";
  let pos = 0;
  for (const f of sorted) {
    if (f.start < pos) continue;
    const key = f.kind + "\u0000" + f.value;
    let entry = byValue.get(key);
    if (!entry) {
      const n = (counts.get(f.kind) ?? 0) + 1;
      counts.set(f.kind, n);
      entry = { token: "[" + LABEL[f.kind] + "_" + n + "]", value: f.value, kind: f.kind };
      byValue.set(key, entry);
    }
    output += text.slice(pos, f.start) + entry.token;
    pos = f.end;
  }
  output += text.slice(pos);
  return { output, entries: [...byValue.values()] };
}

export function restore(text: string, entries: MaskEntry[]): string {
  let out = text;
  for (const e of entries) out = out.split(e.token).join(e.value);
  return out;
}

export function preview(f: Finding): string {
  if (f.kind === "email" || f.kind === "phone" || f.kind === "postal" || f.kind === "ip") {
    return f.value;
  }
  return f.value.slice(0, 4) + "…";
}
