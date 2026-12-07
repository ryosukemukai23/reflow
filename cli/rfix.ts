#!/usr/bin/env -S npx tsx
// Reflow CLI: 実ブラウザ(Playwright)で検証し、CSSを生成・適用する。
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, type Page } from "playwright";
import {
  WIDTHS,
  applyFix,
  countIssues,
  type ScanResult,
  type WidthResult,
} from "../src/features/responsive-fix/core";
import { runFix } from "../src/features/responsive-fix/runner";

const HELP = `Usage: rfix <file.html|URL> [options]
  --widths 1440,1024,768,480,375   検証する画面幅
  --out <dir>                      出力先 (default: ./rfix-out)
  --write                          ローカルHTMLへ修正を書き込む (<file>.bak を作成)
  --rounds <n>                     再修正の最大回数 (default: 3)
  --screens                        幅ごとのbefore/afterスクリーンショットを保存
  --json                           標準出力にJSONのみ出力
Exit: 0=問題なし/修正完了  1=問題が残った  2=実行エラー`;

const args = process.argv.slice(2);
if (!args.length || args.includes("-h") || args.includes("--help")) {
  console.log(HELP);
  process.exit(args.length ? 0 : 2);
}
const opt = (k: string, d: string) => (args.includes(k) ? (args[args.indexOf(k) + 1] ?? d) : d);
const flag = (k: string) => args.includes(k);

const target = args[0] as string;
const widths = opt("--widths", WIDTHS.join(",")).split(",").map(Number).filter(Boolean);
const outDir = path.resolve(opt("--out", "rfix-out"));
const rounds = Number(opt("--rounds", "3"));
const asJson = flag("--json");
const isUrl = /^https?:\/\//i.test(target);
const file = isUrl ? "" : path.resolve(target);
const log = (...m: unknown[]) => {
  if (!asJson) console.log(...m);
};

if (!isUrl && !fs.existsSync(file)) {
  console.error(`not found: ${target}`);
  process.exit(2);
}
if (flag("--write") && isUrl) {
  console.error("--write はローカルHTMLのみ対応");
  process.exit(2);
}

const inspectSrc = fs.readFileSync(
  new URL("../src/features/responsive-fix/inspect.page.js", import.meta.url),
  "utf8",
);

async function setCss(page: Page, css: string) {
  await page.evaluate((c) => {
    let s = document.getElementById("rfix");
    if (!s) {
      s = document.createElement("style");
      s.id = "rfix";
      document.head.appendChild(s);
    }
    s.textContent = c;
  }, css);
}

async function scanPage(page: Page, ws: readonly number[]): Promise<ScanResult> {
  const res: ScanResult = {};
  for (const w of ws) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.waitForTimeout(150);
    res[w] = (await page.evaluate(
      ([src, width]) =>
        (new Function(`${src};return inspect;`)() as (d: Document, w: number) => unknown)(
          document,
          width as number,
        ),
      [inspectSrc, w] as const,
    )) as WidthResult;
  }
  return res;
}

const browser = await chromium.launch();
try {
  const page = await (await browser.newContext({ bypassCSP: true })).newPage();
  await page.goto(isUrl ? target : pathToFileURL(file).href, { waitUntil: "networkidle" });
  fs.mkdirSync(outDir, { recursive: true });

  const shots = async (tag: string) => {
    if (!flag("--screens")) return;
    for (const w of widths) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.screenshot({ path: path.join(outDir, `${tag}-${w}.png`), fullPage: true });
    }
  };

  const report = await runFix(
    async (css, fix) => {
      if (fix) await setCss(page, css);
      const r = await scanPage(page, widths);
      if (!fix) await shots("before");
      return r;
    },
    widths,
    rounds,
  );
  await shots("after");

  const summary = {
    target,
    widths: report.widths,
    issuesBefore: countIssues(report.before),
    issuesAfter: countIssues(report.after),
    viewportMetaMissing: report.viewportMissing,
    steps: report.steps,
    remaining: Object.fromEntries(
      report.widths.map((w) => [
        w,
        {
          horizontalScroll: report.after[w]?.horizontalScroll ?? false,
          overflowing: report.after[w]?.overflowing ?? [],
        },
      ]),
    ),
    files: { css: path.join(outDir, "fix.css"), report: path.join(outDir, "report.json") },
    written: null as string | null,
  };
  fs.writeFileSync(summary.files.css, report.css);
  if (flag("--write")) {
    fs.copyFileSync(file, `${file}.bak`);
    fs.writeFileSync(file, applyFix(fs.readFileSync(file, "utf8"), report.css, true));
    summary.written = file;
  }
  fs.writeFileSync(summary.files.report, JSON.stringify(summary, null, 2));

  if (asJson) console.log(JSON.stringify(summary, null, 2));
  else {
    log(
      `issues: ${summary.issuesBefore} -> ${summary.issuesAfter} (widths: ${summary.widths.join(", ")})`,
    );
    report.steps.forEach((s) => log(`  round ${s.round}: ${s.before} -> ${s.after}`));
    log(`css: ${summary.files.css}`);
    if (summary.written) log(`written: ${file} (backup: ${file}.bak)`);
  }
  process.exitCode = summary.issuesAfter === 0 ? 0 : 1;
} catch (e) {
  console.error(e instanceof Error ? e.message : String(e));
  process.exitCode = 2;
} finally {
  await browser.close();
}
