export type Severity = "error" | "warn" | "info";

export type FindingCode =
  | "page-http-error"
  | "page-load-failed"
  | "resource-failed"
  | "broken-link"
  | "noindex"
  | "test-url"
  | "horizontal-scroll"
  | "robots-skipped";

export interface Finding {
  code: FindingCode;
  severity: Severity;
  url: string;
  detail?: string;
}

const TEST_HOST: RegExp[] = [
  /^localhost$/,
  /^\[::1\]$/,
  /^0\.0\.0\.0$/,
  /^127\.\d+\.\d+\.\d+$/,
  /^10\.\d+\.\d+\.\d+$/,
  /^192\.168\.\d+\.\d+$/,
  /^172\.(?:1[6-9]|2\d|3[01])\.\d+\.\d+$/,
  /\.(?:local|localhost|test|internal)$/,
  /^(?:test|staging|stg|dev|demo|preview|sandbox)[.-]/,
];

export function isTestHost(hostname: string, extraHosts: readonly string[] = []): boolean {
  const host = hostname.toLowerCase();
  if (extraHosts.some((h) => h.toLowerCase() === host)) return true;
  return TEST_HOST.some((re) => re.test(host));
}

export function findTestUrls(rawValues: readonly string[], extraHosts: readonly string[] = []): string[] {
  const found = new Set<string>();
  for (const raw of rawValues) {
    const value = raw.trim();
    const full = value.startsWith("//") ? "https:" + value : value;
    if (!/^https?:\/\//i.test(full)) continue;
    try {
      if (isTestHost(new URL(full).hostname, extraHosts)) found.add(value);
    } catch {
      continue;
    }
  }
  return [...found];
}

export function hasNoindex(metaContents: readonly string[], xRobotsTag: string | null): boolean {
  const re = /(?:^|[\s,:])(?:noindex|none)(?:$|[\s,])/i;
  return metaContents.some((c) => re.test(c)) || (xRobotsTag !== null && re.test(xRobotsTag));
}

export function hasHorizontalScroll(innerWidth: number, scrollWidth: number): boolean {
  return scrollWidth > innerWidth + 1;
}

export function resourceSeverity(resourceUrl: string, pageUrl: string): Severity {
  try {
    return new URL(resourceUrl).hostname === new URL(pageUrl).hostname ? "error" : "warn";
  } catch {
    return "warn";
  }
}

export function dedupe(findings: readonly Finding[]): Finding[] {
  const seen = new Set<string>();
  const out: Finding[] = [];
  for (const f of findings) {
    const key = [f.code, f.url, f.detail ?? ""].join("\u0000");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(f);
  }
  return out;
}

export function countBySeverity(findings: readonly Finding[]): Record<Severity, number> {
  const counts: Record<Severity, number> = { error: 0, warn: 0, info: 0 };
  for (const f of findings) counts[f.severity] += 1;
  return counts;
}

export function exitCode(findings: readonly Finding[]): 0 | 1 {
  return findings.some((f) => f.severity === "error") ? 1 : 0;
}
