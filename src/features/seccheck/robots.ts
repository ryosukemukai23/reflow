import { requestSafe, type SafeRequestOptions } from "./request";

export type SafeRequester = (
  input: string | URL,
  options?: SafeRequestOptions,
) => ReturnType<typeof requestSafe>;

export class RobotsUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RobotsUnavailableError";
  }
}

interface RobotsRule {
  allow: boolean;
  pattern: string;
  re: RegExp;
}

function toRegExp(pattern: string): RegExp {
  const anchored = pattern.endsWith("$");
  const body = anchored ? pattern.slice(0, -1) : pattern;
  const source = body
    .split("*")
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");

  return new RegExp("^" + source + (anchored ? "$" : ""));
}

/**
 * robots.txt を解析し、User-agent: * のルールで判定する関数を返す。
 * RFC 9309 に合わせ、一致したルールのうち最も長いパターンを採用する。
 * 長さが同じ場合は Allow を優先する。* と末尾の $ に対応する。
 */
export function parseRobots(content: string): (target: URL) => boolean {
  const rules: RobotsRule[] = [];
  let agents: string[] = [];
  let hasDirective = false;

  for (const raw of content.split(/\r?\n/)) {
    const line = (raw.split("#")[0] ?? "").trim();
    if (!line) continue;

    const separator = line.indexOf(":");
    if (separator < 0) continue;

    const key = line.slice(0, separator).trim().toLowerCase();
    const value = line.slice(separator + 1).trim();

    if (key === "user-agent") {
      if (hasDirective) {
        agents = [];
        hasDirective = false;
      }

      agents.push(value.toLowerCase());
      continue;
    }

    if (key === "disallow" || key === "allow") {
      hasDirective = true;

      if (!agents.includes("*")) continue;
      if (!value) continue;

      rules.push({ allow: key === "allow", pattern: value, re: toRegExp(value) });
    }
  }

  return (target: URL) => {
    if (target.pathname === "/robots.txt") return true;

    const path = target.pathname + target.search;
    let best: RobotsRule | null = null;

    for (const rule of rules) {
      if (!rule.re.test(path)) continue;

      if (
        !best ||
        rule.pattern.length > best.pattern.length ||
        (rule.pattern.length === best.pattern.length && rule.allow && !best.allow)
      ) {
        best = rule;
      }
    }

    return best ? best.allow : true;
  };
}

/**
 * robots.txt を安全なHTTP通信で取得する。
 * 2xx はルールを適用し、4xx は許可扱いにする（RFC 9309）。
 * 5xx・3xx・通信エラーは安全側に倒し、RobotsUnavailableError を投げて検査を中止させる。
 */
export async function loadSafeRobots(
  origin: URL,
  requester: SafeRequester = requestSafe,
): Promise<(target: URL) => boolean> {
  const robotsUrl = new URL("/robots.txt", origin.origin);
  let response: Awaited<ReturnType<SafeRequester>>;

  try {
    response = await requester(robotsUrl);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new RobotsUnavailableError(
      "robots.txt を取得できないため検査を中止しました（" + reason + "）",
    );
  }

  if (response.status >= 200 && response.status < 300) {
    return parseRobots(response.body);
  }

  if (response.status >= 400 && response.status < 500) {
    return () => true;
  }

  throw new RobotsUnavailableError(
    "robots.txt を取得できないため検査を中止しました（HTTP " + response.status + "）",
  );
}
