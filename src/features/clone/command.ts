export interface CloneOptions {
  url: string;
  pages: number;
  delay: number;
  name: string;
}

export type CloneErrorKey =
  | "clone.errUrlScheme"
  | "clone.errUrlFormat"
  | "clone.errPages"
  | "clone.errDelay"
  | "clone.errName";

export function validateClone(o: CloneOptions): CloneErrorKey | null {
  try {
    if (!/^https?:$/.test(new URL(o.url).protocol)) return "clone.errUrlScheme";
  } catch {
    return "clone.errUrlFormat";
  }
  if (!(o.pages >= 1 && o.pages <= 20)) return "clone.errPages";
  if (!(o.delay >= 3 && o.delay <= 600)) return "clone.errDelay";
  if (!/^\w[\w-]{0,39}$/.test(o.name)) return "clone.errName";
  return null;
}

export function shellQuote(s: string): string {
  return "'" + s.replace(/'/g, "'\\''") + "'";
}

export function cloneCommand(o: CloneOptions): string {
  return `npm run clone -- ${shellQuote(o.url)} --pages ${o.pages} --delay ${o.delay} --out clone-out/${o.name}`;
}
