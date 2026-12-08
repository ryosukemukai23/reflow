import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { loadRobots } from "./robots";
import {
  DEFAULT_PAGES,
  MAX_PAGES,
  MAX_SITEMAP_FILES,
  MIN_DELAY,
  applyBase,
  buildSitemap,
  compareSitemaps,
  findLinks,
  judgePage,
  normalizeUrl,
  parseRobotsSitemaps,
  parseSitemapXml,
  preCheck,
  type CompareResult,
  type ExcludeReason,
  type ExcludedEntry,
  type Fetched,
} from "../src/features/sitemap/rules";

const LABEL: Record<ExcludeReason, string> = {
  robots: "robots.txt で禁止",
  external: "別ホスト",
  query: "クエリ付き",
  "admin-path": "管理画面などのパス",
  "not-html": "HTML 以外",
  "http-error": "エラー",
  "redirect-external": "別ホストへのリダイレクト",
  noindex: "noindex",
  "canonical-other": "canonical が別URL",
  redirect: "リダイレクト元",
};

interface Options {
  url: string;
  pages: number;
  delay: number;
  base: string;
  out: string;
  json: boolean;
  compare: boolean;
}

function usage(): never {
  console.error(
    "使い方: npm run sitemap -- <URL> [--pages 50] [--delay 3] [--base https://example.com/] [--out sitemap-out] [--no-compare] [--json]",
  );
  process.exit(2);
}

function parseArgs(argv: string[]): Options {
  const o: Options = {
    url: "",
    pages: DEFAULT_PAGES,
    delay: MIN_DELAY,
    base: "",
    out: "sitemap-out",
    json: false,
    compare: true,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] ?? "";
    const next = (): string => {
      const v = argv[++i];
      if (v === undefined) usage();
      return v;
    };
    if (a === "--pages") o.pages = Number(next());
    else if (a === "--delay") o.delay = Number(next());
    else if (a === "--base") o.base = next();
    else if (a === "--out") o.out = next();
    else if (a === "--json") o.json = true;
    else if (a === "--no-compare") o.compare = false;
    else if (!a.startsWith("--") && !o.url) o.url = a;
    else usage();
  }
  return o;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function get(url: string): Promise<Fetched> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(url, { redirect: "follow", signal: ctrl.signal });
    const contentType = res.headers.get("content-type") ?? "";
    const isHtml = /text\/html|application\/xhtml\+xml/i.test(contentType);
    const html = isHtml ? (await res.text()).slice(0, 5000000) : "";
    if (!isHtml) await res.body?.cancel();
    return {
      url,
      finalUrl: res.url || url,
      status: res.status,
      contentType,
      robotsHeader: res.headers.get("x-robots-tag"),
      html,
    };
  } catch {
    return { url, finalUrl: url, status: 0, contentType: "", robotsHeader: null, html: "" };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchRaw(url: string): Promise<{ status: number; body: string }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(url, { redirect: "follow", signal: ctrl.signal });
    const buf = Buffer.from(await res.arrayBuffer());
    const data = buf.length > 1 && buf[0] === 0x1f && buf[1] === 0x8b ? gunzipSync(buf) : buf;
    return { status: res.status, body: data.toString("utf-8") };
  } catch {
    return { status: 0, body: "" };
  } finally {
    clearTimeout(timer);
  }
}

async function readExisting(
  origin: string,
  delay: number,
  quiet: boolean,
): Promise<{ files: string[]; urls: string[] }> {
  const files: string[] = [];
  const urls: string[] = [];
  const bodies = new Map<string, string>();
  const robots = await fetchRaw(origin + "/robots.txt");
  const queue = robots.status === 200 ? parseRobotsSitemaps(robots.body, origin) : [];
  if (queue.length === 0) {
    for (const path of ["/sitemap.xml", "/sitemap_index.xml", "/wp-sitemap.xml"]) {
      await sleep(delay * 1000);
      const r = await fetchRaw(origin + path);
      if (r.status === 200 && parseSitemapXml(r.body).kind !== "unknown") {
        queue.push(origin + path);
        bodies.set(origin + path, r.body);
        break;
      }
    }
  }
  const seen = new Set<string>();
  while (queue.length > 0 && files.length < MAX_SITEMAP_FILES) {
    const url = queue.shift();
    if (!url || seen.has(url)) continue;
    seen.add(url);
    let body = bodies.get(url);
    if (body === undefined) {
      await sleep(delay * 1000);
      const r = await fetchRaw(url);
      body = r.status === 200 ? r.body : "";
    }
    const parsed = parseSitemapXml(body);
    if (parsed.kind === "unknown") {
      if (!quiet) console.log("[sitemap] 読めません: " + url);
      continue;
    }
    files.push(url);
    if (!quiet) console.log("[sitemap] " + url + "（" + parsed.locs.length + " 件）");
    if (parsed.kind === "index") {
      const host = new URL(url).host;
      for (const loc of parsed.locs) {
        const u = normalizeUrl(loc);
        if (u && new URL(u).host === host) queue.push(u);
      }
    } else {
      urls.push(...parsed.locs);
    }
  }
  return { files, urls };
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  const start = normalizeUrl(o.url);
  if (!start) usage();
  if (!Number.isInteger(o.pages) || o.pages < 1 || o.pages > MAX_PAGES) {
    console.error("--pages は 1〜" + MAX_PAGES + " で指定してください");
    process.exit(2);
  }
  if (!Number.isFinite(o.delay) || o.delay < MIN_DELAY || o.delay > 600) {
    console.error("--delay は " + MIN_DELAY + "〜600 秒で指定してください");
    process.exit(2);
  }
  if (o.base && !normalizeUrl(o.base)) {
    console.error("--base は http(s) のURLで指定してください");
    process.exit(2);
  }

  const startUrl = new URL(start);
  const host = startUrl.host;
  const outHost = o.base ? new URL(o.base).host : host;
  const toOut = (u: string) => (o.base ? applyBase(u, o.base) : u);
  const toCrawl = (u: string) =>
    o.base && new URL(u).host === outHost ? applyBase(u, startUrl.origin) : u;

  const allowed = await loadRobots(new URL(startUrl.origin));
  if (!allowed(startUrl)) {
    console.error("robots.txt で禁止されているため中止しました: " + start);
    process.exit(2);
  }

  const existing = o.compare ? await readExisting(startUrl.origin, o.delay, o.json) : null;

  const queue: string[] = [start];
  const seeds: string[] = [];
  const seen = new Set<string>([start]);
  const linked = new Set<string>([start]);
  const decided = new Set<string>();
  const included: string[] = [];
  const excluded: ExcludedEntry[] = [];
  let external = 0;
  let fetched = 0;

  if (existing) {
    for (const raw of existing.urls) {
      const u = normalizeUrl(raw);
      if (u) seeds.push(toCrawl(u));
    }
  }

  const accept = (u: string, countExternal: boolean) => {
    if (seen.has(u)) return;
    seen.add(u);
    const pre = preCheck(u, host);
    if (pre === "external") {
      if (countExternal) external++;
      return;
    }
    if (pre) {
      excluded.push({ url: u, reason: pre });
      return;
    }
    if (!allowed(new URL(u))) {
      excluded.push({ url: u, reason: "robots" });
      return;
    }
    queue.push(u);
  };

  while (fetched < o.pages) {
    const url = queue.shift();
    if (!url) {
      const s = seeds.shift();
      if (s === undefined) break;
      accept(s, false);
      continue;
    }
    if (decided.has(url)) continue;
    if (fetched > 0) await sleep(o.delay * 1000);
    fetched++;
    if (!o.json) console.log("(" + fetched + "/" + o.pages + ") " + url);

    const f = await get(url);
    const j = judgePage(f, host);
    const redirected = j.url !== url && j.reason !== "redirect-external";
    if (redirected) excluded.push({ url, reason: "redirect", detail: j.url });
    decided.add(url);
    if (redirected && decided.has(j.url)) continue;
    decided.add(j.url);
    seen.add(j.url);

    if (j.reason) {
      const detail =
        j.reason === "http-error"
          ? f.status
            ? String(f.status)
            : "接続エラー"
          : j.reason === "canonical-other"
            ? j.canonical
            : j.reason === "redirect-external"
              ? f.finalUrl
              : undefined;
      excluded.push(
        detail ? { url: j.url, reason: j.reason, detail } : { url: j.url, reason: j.reason },
      );
    } else {
      included.push(j.url);
    }
    if (j.canonical) accept(j.canonical, true);
    if (f.html && j.reason !== "http-error" && j.reason !== "redirect-external") {
      for (const l of findLinks(f.html, j.url)) {
        linked.add(l);
        accept(l, true);
      }
    }
  }

  const remaining =
    queue.filter((u) => !decided.has(u)).length + seeds.filter((u) => !seen.has(u)).length;
  const urls = [...new Set(included.map(toOut))].sort();

  let compare: (CompareResult & { files: string[]; existing: number }) | null = null;
  if (existing && existing.files.length > 0) {
    const result = compareSitemaps({
      existing: existing.urls,
      included: included.map(toOut),
      excluded: excluded.map((e) => ({ ...e, url: toOut(e.url) })),
      linked: new Set([...linked].map(toOut)),
      host: outHost,
    });
    compare = { files: existing.files, existing: existing.urls.length, ...result };
  }

  const dir = join(o.out, host.replace(/[^\w.-]/g, "_"));
  const origin = o.base ? new URL(o.base).origin : startUrl.origin;
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "sitemap.xml"), buildSitemap(urls));
  writeFileSync(join(dir, "robots-line.txt"), "Sitemap: " + origin + "/sitemap.xml\n");
  const report = {
    target: start,
    base: o.base || null,
    pages: fetched,
    remaining,
    external,
    included: urls,
    excluded,
    compare,
  };
  writeFileSync(join(dir, "report.json"), JSON.stringify(report, null, 2) + "\n");

  if (o.json) {
    console.log(
      JSON.stringify({
        ...report,
        dir,
        xml: buildSitemap(urls),
        robotsLine: "Sitemap: " + origin + "/sitemap.xml",
      }),
    );
    return;
  }
  for (const e of excluded) {
    console.log("[除外] " + LABEL[e.reason] + "  " + e.url + (e.detail ? "  " + e.detail : ""));
  }
  console.log(
    "pages: " + fetched + ", 載せた: " + urls.length + ", 除外: " + excluded.length + ", 別ホストのリンク: " + external + ", 未巡回: " + remaining,
  );
  console.log("出力: " + join(dir, "sitemap.xml"));
  if (remaining > 0) console.log("ページ数の上限で止まりました。--pages を増やすと続きを巡回します。");

  if (!o.compare) return;
  console.log("");
  console.log("--- 既存 sitemap との比較 ---");
  if (!compare) {
    console.log(
      "既存の sitemap は見つかりませんでした（robots.txt の Sitemap 行、/sitemap.xml、/sitemap_index.xml、/wp-sitemap.xml）",
    );
    return;
  }
  console.log(
    "読んだ sitemap: " + compare.files.length + " ファイル、URL " + compare.existing + " 件、一致 " + compare.matched + " 件",
  );
  for (const e of compare.excluded) {
    console.log("[既存にあるが除外] " + LABEL[e.reason] + "  " + e.url + (e.detail ? "  " + e.detail : ""));
  }
  for (const u of compare.added) console.log("[既存に無い・追加候補] " + u);
  for (const u of compare.orphan) console.log("[リンクされていない] " + u);
  for (const u of compare.unchecked) console.log("[未確認（--pages の上限）] " + u);
  for (const u of compare.external) console.log("[別ホスト] " + u);
  if (compare.external.length > 0 && !o.base) {
    console.log("別ホストの URL があります。テスト環境を巡回している場合は --base で本番ドメインを指定してください。");
  }
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(2);
});
