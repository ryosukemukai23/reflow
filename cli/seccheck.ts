import {
  countBySeverity,
  exitCode,
  exposureFindings,
  headerFindings,
  htmlFindings,
  maskUrl,
  sanitizeFindings,
  groupSecFindings,
  type SecFinding,
} from "../src/features/seccheck/rules";
import { requestSafe } from "../src/features/seccheck/request";
import { loadSafeRobots } from "../src/features/seccheck/robots";

const SENSITIVE_PATHS = [
  "/.git/HEAD",
  "/.env",
  "/wp-config.php.bak",
  "/debug.log",
  "/phpinfo.php",
] as const;

interface CliOptions {
  target: string;
  confirm: boolean;
  json: boolean;
}

interface ScanResult {
  target: string;
  scannedAt: string;
  findings: SecFinding[];
  summary: ReturnType<typeof countBySeverity>;
  exitCode: 0 | 1;
}

function printHelp(): void {
  console.log(`
reflow seccheck

Usage:
  npm run seccheck -- <URL> --confirm
  npm run seccheck -- <URL> --confirm --json

Options:
  --confirm   ネットワーク通信を実行することへの明示的な確認
  --json      JSON形式で結果を出力する
  --help      ヘルプを表示する

Examples:
  npm run seccheck -- https://example.com --confirm
  npm run seccheck -- https://example.com --confirm --json
`);
}

function parseArgs(args: string[]): CliOptions | null {
  let target = "";
  let confirm = false;
  let json = false;

  for (const arg of args) {
    if (arg === "--help" || arg === "-h") {
      printHelp();
      return null;
    }

    if (arg === "--confirm") {
      confirm = true;
      continue;
    }

    if (arg === "--json") {
      json = true;
      continue;
    }

    if (arg.startsWith("-")) {
      throw new Error(`不明なオプションです: ${arg}`);
    }

    if (target) {
      throw new Error("URLは1つだけ指定してください。");
    }

    target = arg;
  }

  if (!target) {
    throw new Error("検査対象のURLを指定してください。");
  }

  return { target, confirm, json };
}

function printFindings(result: ScanResult): void {
  console.log(`対象URL: ${result.target}`);
  console.log(`検査日時: ${result.scannedAt}`);
  console.log("");

  console.log("===== 検査結果 =====");

  if (result.findings.length === 0) {
    console.log("検出された問題はありません。");
  } else {
    for (const finding of result.findings) {
      const detail = finding.detail ? ` (${finding.detail})` : "";
      const times = finding.count && finding.count > 1 ? ` ×${finding.count}` : "";

      console.log(
        `[${finding.severity.toUpperCase()}] ${finding.code}${detail}${times}`,
      );
      console.log(`  URL: ${finding.url}`);
    }
  }

  console.log("");
  console.log("===== 集計 =====");
  console.log(`ERROR: ${result.summary.error}`);
  console.log(`WARN : ${result.summary.warn}`);
  console.log(`INFO : ${result.summary.info}`);
  console.log(`まとめ後: ${result.findings.length} 件（同じ指摘は ×N で表示）`);
}

function printJson(result: ScanResult): void {
  console.log(JSON.stringify(result, null, 2));
}

async function scan(target: string): Promise<ScanResult> {
  const initialUrl = new URL(target);
  const findings: SecFinding[] = [];

  // robots.txtもrequestSafeを通じて取得する。
  const canVisit = await loadSafeRobots(initialUrl);

  // 指定されたページがrobots.txtで拒否されている場合は取得しない。
  if (canVisit(initialUrl)) {
    const response = await requestSafe(initialUrl);

    const normalizedHeaders = Object.fromEntries(
      Object.entries(response.headers).map(([key, value]) => [
        key,
        Array.isArray(value) ? value.join(", ") : value,
      ]),
    );

    findings.push(...headerFindings(response.url, normalizedHeaders));

    findings.push(...htmlFindings(response.url, response.body));
  } else {
    // 対象ページが robots.txt で禁止されている場合は、検査していないことを結果に残す。
    findings.push({
      code: "robots-skipped",
      severity: "info",
      url: initialUrl.href,
      detail: initialUrl.pathname,
    });
  }

  // 機密情報が露出しやすい既知のパスを確認する。
  // robots.txtで拒否されたパスにはアクセスしない。
  for (const path of SENSITIVE_PATHS) {
    const probeUrl = new URL(path, initialUrl.origin);

    if (!canVisit(probeUrl)) {
      findings.push({
        code: "robots-skipped",
        severity: "info",
        url: probeUrl.href,
        detail: probeUrl.pathname,
      });
      continue;
    }

    const response = await requestSafe(probeUrl);

    findings.push(
      ...exposureFindings(
        response.url,
        probeUrl.pathname,
        response.status,
        response.body,
      ),
    );
  }

  // 出力前に URL のクエリ・フラグメントなどを除く。
  const safeFindings = sanitizeFindings(findings);
  const summary = countBySeverity(safeFindings);

  return {
    target: maskUrl(initialUrl.href),
    scannedAt: new Date().toISOString(),
    findings: groupSecFindings(safeFindings),
    summary,
    exitCode: exitCode(safeFindings),
  };
}

async function main(): Promise<void> {
  let options: CliOptions | null = null;

  try {
    options = parseArgs(process.argv.slice(2));

    if (!options) return;

    // URL検証はネットワーク通信より前に実行する。
    const { validateHttpUrl } = await import(
      "../src/features/seccheck/request"
    );

    const validatedUrl = validateHttpUrl(options.target);

    if (!options.confirm) {
      throw new Error(
        "ネットワーク通信を開始するには --confirm を指定してください。",
      );
    }

    const result = await scan(validatedUrl.href);

    if (options.json) {
      printJson(result);
    } else {
      printFindings(result);
    }

    process.exitCode = result.exitCode;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "予期しないエラーが発生しました。";

    if (options?.json) {
      console.log(
        JSON.stringify(
          {
            error: message,
            exitCode: 2,
          },
          null,
          2,
        ),
      );
    } else {
      console.error(`seccheck error: ${message}`);
    }

    process.exitCode = 2;
  }
}

void main();
