import { findTestUrls, type Severity } from "@/features/check/rules";

export type SecCode =
  | "csp-missing"
  | "hsts-missing"
  | "nosniff-missing"
  | "referrer-policy-missing"
  | "permissions-policy-missing"
  | "frame-protection-missing"
  | "target-blank-noopener"
  | "external-script-no-sri"
  | "console-log"
  | "test-url"
  | "sensitive-file-exposed"
  | "robots-skipped";

export interface SecFinding {
  code: SecCode;
  severity: Severity;
  url: string;
  detail?: string;
  count?: number;
}

export function dedupeSecFindings(findings: readonly SecFinding[]): SecFinding[] {
  const seen = new Set<string>();
  const result: SecFinding[] = [];

  for (const finding of findings) {
    const key = [
      finding.code,
      finding.url,
      finding.detail ?? "",
    ].join("\u0000");

    if (seen.has(key)) continue;

    seen.add(key);
    result.push(finding);
  }

  return result;
}

export function countBySeverity(
  findings: readonly SecFinding[],
): Record<Severity, number> {
  const counts: Record<Severity, number> = {
    error: 0,
    warn: 0,
    info: 0,
  };

  for (const finding of findings) {
    counts[finding.severity] += 1;
  }

  return counts;
}

export function exitCode(findings: readonly SecFinding[]): 0 | 1 {
  return findings.some((finding) => finding.severity === "error") ? 1 : 0;
}

type HeaderValues = Readonly<
  Record<string, string | null | undefined>
>;

function getHeader(headers: HeaderValues, name: string): string {
  const target = name.toLowerCase();

  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === target) {
      return value?.trim() ?? "";
    }
  }

  return "";
}

export function headerFindings(
  url: string,
  headers: HeaderValues,
): SecFinding[] {
  const findings: SecFinding[] = [];
  const isHttps = url.toLowerCase().startsWith("https://");

  if (!getHeader(headers, "content-security-policy")) {
    findings.push({
      code: "csp-missing",
      severity: "warn",
      url,
      detail: "Content-Security-Policy",
    });
  }

  if (isHttps && !getHeader(headers, "strict-transport-security")) {
    findings.push({
      code: "hsts-missing",
      severity: "warn",
      url,
      detail: "Strict-Transport-Security",
    });
  }

  const nosniff = getHeader(headers, "x-content-type-options");

  if (nosniff.toLowerCase() !== "nosniff") {
    findings.push({
      code: "nosniff-missing",
      severity: "warn",
      url,
      detail: "X-Content-Type-Options",
    });
  }

  if (!getHeader(headers, "referrer-policy")) {
    findings.push({
      code: "referrer-policy-missing",
      severity: "warn",
      url,
      detail: "Referrer-Policy",
    });
  }

  if (!getHeader(headers, "permissions-policy")) {
    findings.push({
      code: "permissions-policy-missing",
      severity: "info",
      url,
      detail: "Permissions-Policy",
    });
  }

  const frameOptions = getHeader(headers, "x-frame-options");
  const csp = getHeader(headers, "content-security-policy");

  if (
    !frameOptions &&
    !/(?:^|;)\s*frame-ancestors\s+/i.test(csp)
  ) {
    findings.push({
      code: "frame-protection-missing",
      severity: "warn",
      url,
      detail: "X-Frame-Options / CSP frame-ancestors",
    });
  }

  return findings;
}

function getAttribute(tag: string, name: string): string | null {
  const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(
    `\\b${escapedName}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`,
    "i",
  );

  const match = tag.match(pattern);

  if (!match) return null;

  return match[1] ?? match[2] ?? match[3] ?? "";
}

export function htmlFindings(
  url: string,
  html: string,
): SecFinding[] {
  const findings: SecFinding[] = [];

  const anchorTags = html.match(/<a\b[^>]*>/gi) ?? [];

  for (const tag of anchorTags) {
    const target = getAttribute(tag, "target");

    if (target?.toLowerCase() !== "_blank") continue;

    const rel = getAttribute(tag, "rel") ?? "";
    const relValues = rel.toLowerCase().split(/\s+/);

    if (
      !relValues.includes("noopener") &&
      !relValues.includes("noreferrer")
    ) {
      findings.push({
        code: "target-blank-noopener",
        severity: "warn",
        url,
        detail: describeHref(tag, url),
      });
    }
  }

  const scriptTags = html.match(/<script\b[^>]*>/gi) ?? [];

  for (const tag of scriptTags) {
    const src = getAttribute(tag, "src");

    if (!src) continue;

    try {
      const scriptUrl = new URL(src, url);
      const pageUrl = new URL(url);

      if (scriptUrl.origin === pageUrl.origin) continue;

      if (!getAttribute(tag, "integrity")) {
        findings.push({
          code: "external-script-no-sri",
          severity: "warn",
          url,
          detail: scriptUrl.origin,
        });
      }
    } catch {
      continue;
    }
  }

  if (/\bconsole\s*\.\s*log\s*\(/i.test(html)) {
    findings.push({
      code: "console-log",
      severity: "info",
      url,
      detail: "console.log",
    });
  }

  const urls = html.match(/https?:\/\/[^\s"'<>]+/gi) ?? [];
  const testUrls = findTestUrls(urls);

  for (const testUrl of testUrls) {
    findings.push({
      code: "test-url",
      severity: "warn",
      url,
      detail: maskUrl(testUrl),
    });
  }

  return findings;
}

export function isSensitiveExposure(
  path: string,
  status: number,
  content: string,
): boolean {
  if (status !== 200 || !content.trim()) return false;

  const normalizedPath = path.split("?")[0]?.toLowerCase() ?? "";
  const body = content.slice(0, 500_000);

  if (normalizedPath.endsWith("/.git/head")) {
    return /^ref:\s+refs\/(?:heads|remotes|tags)\//im.test(body) ||
      /^[a-f0-9]{40}\s*$/im.test(body.trim());
  }

  if (
    normalizedPath.endsWith("/.env") ||
    normalizedPath === "/.env"
  ) {
    return /(?:^|\n)\s*[A-Z][A-Z0-9_]*\s*=\s*.+/m.test(body);
  }

  if (normalizedPath.endsWith("/wp-config.php.bak")) {
    return (
      /define\s*\(\s*['"]DB_(?:NAME|USER|PASSWORD|HOST)['"]/i.test(body) &&
      /(?:DB_NAME|DB_USER|DB_PASSWORD)/i.test(body)
    );
  }

  if (normalizedPath.endsWith("/debug.log")) {
    return (
      /(?:PHP\s+(?:Fatal error|Warning|Notice|Parse error)|WordPress database error)/i.test(
        body,
      )
    );
  }

  if (normalizedPath.endsWith("/phpinfo.php")) {
    return (
      /phpinfo\s*\(\s*\)/i.test(body) ||
      /PHP Version\s+\d+(?:\.\d+){1,2}/i.test(body)
    );
  }

  return false;
}

export function exposureFindings(
  url: string,
  path: string,
  status: number,
  content: string,
): SecFinding[] {
  if (!isSensitiveExposure(path, status, content)) {
    return [];
  }

  return [
    {
      code: "sensitive-file-exposed",
      severity: "error",
      url,
      detail: path,
    },
  ];
}

/**
 * 結果に出す URL から、クエリ・フラグメント・ユーザー名・パスワードを除く。
 * URL にトークンなどが含まれていても、結果やログに残さないため。
 */
export function maskUrl(value: string): string {
  try {
    const parsed = new URL(value);
    parsed.search = "";
    parsed.hash = "";
    parsed.username = "";
    parsed.password = "";
    return parsed.href;
  } catch {
    return value.split(/[?#]/)[0] ?? "";
  }
}

function describeHref(tag: string, pageUrl: string): string {
  const href = getAttribute(tag, "href");
  if (!href) return "(no href)";

  try {
    return maskUrl(new URL(href, pageUrl).href);
  } catch {
    return "(invalid href)";
  }
}

/**
 * 出力前に、各指摘の URL と URL 形式の detail を maskUrl で整える。
 */
export function sanitizeFindings(findings: readonly SecFinding[]): SecFinding[] {
  return findings.map((finding) => {
    const safe: SecFinding = { ...finding, url: maskUrl(finding.url) };

    if (finding.detail && /^https?:\/\//i.test(finding.detail)) {
      safe.detail = maskUrl(finding.detail);
    }

    return safe;
  });
}

/**
 * 同じ (code, url, detail) の指摘を1件にまとめ、2件以上のものには count を付ける。
 * 集計（countBySeverity）はまとめる前の指摘で行うこと。
 */
export function groupSecFindings(findings: readonly SecFinding[]): SecFinding[] {
  const groups = new Map<string, SecFinding>();

  for (const finding of findings) {
    const key = [finding.code, finding.url, finding.detail ?? ""].join("\u0000");
    const existing = groups.get(key);

    if (existing) {
      existing.count = (existing.count ?? 1) + 1;
    } else {
      groups.set(key, { ...finding });
    }
  }

  return [...groups.values()];
}
