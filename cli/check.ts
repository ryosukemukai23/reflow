import { chromium } from "playwright";
import {
  countBySeverity,
  dedupe,
  exitCode,
  findTestUrls,
  hasHorizontalScroll,
  duplicateMeta,
  hasNoindex,
  metaFindings,
  resourceSeverity,
  type Finding,
  type FindingCode,
  type PageMeta,
} from "../src/features/check/rules";
import { loadRobots } from "./robots";

const args = process.argv.slice(2);
const flag = (name: string, def: string): string => {
  const i = args.indexOf("--" + name);
  return i >= 0 ? (args[i + 1] ?? def) : def;
};
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const INFO_SRC = `(() => {
  var attr = function (sel, name) {
    return Array.prototype.map.call(document.querySelectorAll(sel), function (e) {
      return e.getAttribute(name) || "";
    });
  };
  var robots = Array.prototype.map.call(
    document.querySelectorAll('meta[name="robots" i], meta[name="googlebot" i]'),
    function (m) { return m.getAttribute("content") || ""; }
  );
  var raw = [].concat(
    attr("a[href]", "href"),
    attr("img[src]", "src"),
    attr("script[src]", "src"),
    attr("link[href]", "href"),
    attr("source[src]", "src"),
    attr("form[action]", "action"),
    attr('meta[property="og:image"]', "content")
  );
  var links = Array.prototype.map.call(document.querySelectorAll("a[href]"), function (a) {
    return a.href.split("#")[0] || "";
  });
  return { robots: robots, raw: raw, links: links };
})()`;

const WIDTH_SRC = `(() => {
  var iw = window.innerWidth;
  var sw = document.documentElement.scrollWidth;
  var wide = Array.prototype.filter
    .call(document.body.querySelectorAll("*"), function (e) {
      return e.getBoundingClientRect().right > iw + 1;
    })
    .slice(0, 5)
    .map(function (e) {
      var cls = (e.getAttribute("class") || "").split(/\\s+/)[0] || "";
      return e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (cls ? "." + cls : "");
    });
  return { iw: iw, sw: sw, wide: wide };
})()`;

const META_SRC = `(() => {
  var q = function (sel, attr) {
    var e = document.querySelector(sel);
    return e ? (e.getAttribute(attr) || "") : "";
  };
  var imgs = Array.prototype.filter.call(document.querySelectorAll("img"), function (i) {
    return !i.hasAttribute("alt");
  });
  return {
    title: document.title || "",
    description: q('meta[name="description" i]', "content"),
    ogTitle: q('meta[property="og:title"]', "content"),
    ogDescription: q('meta[property="og:description"]', "content"),
    ogImage: q('meta[property="og:image"]', "content"),
    imgWithoutAlt: imgs.length
  };
})()`;

const LABEL: Record<FindingCode, string> = {
  "page-http-error": "ページがエラー",
  "page-load-failed": "ページを読み込めない",
  "resource-failed": "読み込み失敗",
  "broken-link": "リンク切れ",
  noindex: "noindex が残っている",
  "test-url": "テストURLが残っている",
  "horizontal-scroll": "横スクロール",
  "meta-missing": "メタ情報が無い",
  "meta-duplicate": "メタ情報が重複",
  "img-alt-missing": "alt が無い画像",
  "robots-skipped": "robots.txt により対象外",
};

async function main(): Promise<void> {
  const target = args.find((a) => /^https?:\/\//.test(a));
  if (!target) {
    console.error(
      "使い方: npm run sitecheck -- <URL> [--pages 5] [--delay 5] [--links 30] [--widths 375,768,1280] [--test-host a.example.com,b.example.com] [--json]",
    );
    process.exit(2);
  }
  const start = new URL(target);
  const maxPages = Math.min(20, Math.max(1, Number(flag("pages", "5")) || 5));
  const delay = Math.max(3, Number(flag("delay", "5")) || 5);
  const maxLinks = Math.min(100, Math.max(0, Number(flag("links", "30")) || 0));
  const widths = flag("widths", "375,768,1280")
    .split(",")
    .map(Number)
    .filter((n) => n >= 200 && n <= 3000)
    .slice(0, 5);
  const testHosts = flag("test-host", "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const asJson = args.includes("--json");
  const note = (m: string) => {
    if (!asJson) console.error(m);
  };

  const allowed = await loadRobots(start);
  if (!allowed(start)) {
    console.error("robots.txt で禁止されているため中止しました: " + start.href);
    process.exit(2);
  }

  const browser = await chromium.launch();
  const findings: Finding[] = [];
  const add = (f: Finding) => findings.push(f);
  const visited = new Set<string>();
  const metas: { url: string; meta: PageMeta }[] = [];
  let linksChecked = 0;

  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    let current = "";

    page.on("response", (res) => {
      const url = res.url();
      if (res.status() < 400 || !/^https?:/.test(url)) return;
      if (res.request().isNavigationRequest() && res.frame() === page.mainFrame()) return;
      add({
        code: "resource-failed",
        severity: resourceSeverity(url, current),
        url: current,
        detail: url + " " + res.status(),
      });
    });
    page.on("requestfailed", (req) => {
      const reason = req.failure()?.errorText ?? "failed";
      if (/ERR_ABORTED/.test(reason) || !/^https?:/.test(req.url())) return;
      add({
        code: "resource-failed",
        severity: resourceSeverity(req.url(), current),
        url: current,
        detail: req.url() + " " + reason,
      });
    });

    const queue: string[] = [start.href];
    const linkFrom = new Map<string, string>();

    while (queue.length && visited.size < maxPages) {
      const url = queue.shift() as string;
      if (visited.has(url)) continue;
      visited.add(url);
      if (visited.size > 1) await sleep(delay * 1000);
      note("(" + visited.size + "/" + maxPages + ") " + url);
      current = url;

      if (!allowed(new URL(url))) {
        add({ code: "robots-skipped", severity: "info", url });
        continue;
      }

      try {
        const res = await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
        const status = res?.status() ?? 0;
        if (status >= 400) {
          add({ code: "page-http-error", severity: "error", url, detail: String(status) });
        }

        const info = (await page.evaluate(INFO_SRC)) as {
          robots: string[];
          raw: string[];
          links: string[];
        };

        const xRobots = res?.headers()["x-robots-tag"] ?? null;
        if (hasNoindex(info.robots, xRobots)) {
          add({
            code: "noindex",
            severity: "error",
            url,
            detail: xRobots && hasNoindex([], xRobots) ? "X-Robots-Tag: " + xRobots : info.robots.join(" | "),
          });
        }
        if (status > 0 && status < 400) {
          const meta = (await page.evaluate(META_SRC)) as PageMeta;
          metas.push({ url, meta });
          for (const f of metaFindings(url, meta)) add(f);
        }
        for (const u of findTestUrls(info.raw, testHosts).slice(0, 20)) {
          add({ code: "test-url", severity: "warn", url, detail: u });
        }

        for (const w of widths) {
          await page.setViewportSize({ width: w, height: 900 });
          await page.waitForTimeout(150);
          const m = (await page.evaluate(WIDTH_SRC)) as { iw: number; sw: number; wide: string[] };
          if (hasHorizontalScroll(m.iw, m.sw)) {
            add({
              code: "horizontal-scroll",
              severity: "warn",
              url,
              detail: w + "px scrollWidth=" + m.sw + " " + m.wide.join(", "),
            });
          }
        }

        for (const l of info.links) {
          try {
            const u = new URL(l);
            if (!/^https?:$/.test(u.protocol) || u.host !== start.host) continue;
            if (!linkFrom.has(l)) linkFrom.set(l, url);
            if (!visited.has(l) && !queue.includes(l)) queue.push(l);
          } catch {
            continue;
          }
        }
      } catch (e) {
        add({ code: "page-load-failed", severity: "error", url, detail: (e as Error).message });
      }
    }

    const rest = [...linkFrom].filter(([l]) => !visited.has(l)).slice(0, maxLinks);
    for (const [link, from] of rest) {
      await sleep(delay * 1000);
      if (!allowed(new URL(link))) continue;
      note("link " + link);
      linksChecked += 1;
      let status = 0;
      let failure = "";
      for (let attempt = 0; attempt < 2 && status === 0; attempt++) {
        if (attempt > 0) await sleep(delay * 1000);
        try {
          const res = await context.request.get(link, { failOnStatusCode: false, timeout: 30000 });
          status = res.status();
          failure = "";
        } catch (e) {
          failure = ((e as Error).message.split("\n")[0] ?? "").trim();
        }
      }
      if (status >= 400) {
        add({ code: "broken-link", severity: "error", url: from, detail: link + " " + status });
      } else if (status === 0) {
        add({ code: "broken-link", severity: "warn", url: from, detail: link + " " + failure });
      }
    }
  } finally {
    await browser.close();
  }

  for (const f of duplicateMeta(metas)) findings.push(f);
  const list = dedupe(findings);
  const counts = countBySeverity(list);
  if (asJson) {
    console.log(
      JSON.stringify({ target, pages: visited.size, linksChecked, counts, findings: list }, null, 2),
    );
  } else {
    for (const f of list) {
      console.log("[" + f.severity + "] " + LABEL[f.code] + "  " + f.url + (f.detail ? "  " + f.detail : ""));
    }
    console.log(
      "pages: " + visited.size + ", links: " + linksChecked + ", error: " + counts.error + ", warn: " + counts.warn + ", info: " + counts.info,
    );
  }
  process.exitCode = exitCode(list);
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
