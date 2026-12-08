import { chromium } from "playwright";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { rewriteCssUrls, rewriteHtmlExtras } from "../src/features/clone/rewrite";

const args = process.argv.slice(2);
const flag = (name: string, def: string): string => {
  const i = args.indexOf("--" + name);
  return i >= 0 ? (args[i + 1] ?? def) : def;
};
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const KIND: Record<string, string> = {
  stylesheet: "css",
  script: "js",
  image: "img",
  font: "font",
  media: "media",
};

interface Asset {
  url: string;
  local: string;
  body: Buffer | null;
}

async function allowedByRobots(target: URL): Promise<boolean> {
  try {
    const res = await fetch(new URL("/robots.txt", target));
    if (!res.ok) return true;
    let applies = false;
    const disallow: string[] = [];
    for (const raw of (await res.text()).split(/\r?\n/)) {
      const m = raw.split("#")[0].trim().match(/^([a-z-]+)\s*:\s*(.*)$/i);
      if (!m) continue;
      const key = m[1].toLowerCase();
      if (key === "user-agent") applies = m[2].trim() === "*";
      else if (applies && key === "disallow" && m[2].trim()) disallow.push(m[2].trim());
    }
    return !disallow.some((d) => target.pathname.startsWith(d));
  } catch {
    return true;
  }
}

async function main(): Promise<void> {
  const target = args.find((a) => /^https?:\/\//.test(a));
  if (!target) {
    console.error("使い方: npm run clone -- <URL> [--out clone-out] [--pages 1] [--delay 5]");
    process.exit(2);
  }
  const start = new URL(target);
  const out = flag("out", "clone-out");
  const maxPages = Math.min(20, Math.max(1, Number(flag("pages", "1"))));
  const delay = Math.max(3, Number(flag("delay", "5")));

  if (!(await allowedByRobots(start))) {
    console.error("robots.txt で禁止されているため中止しました: " + start.href);
    process.exit(1);
  }

  const browser = await chromium.launch();
  const page = await browser.newPage();
  const assets = new Map<string, Asset>();
  const usedLocal = new Set<string>();
  const pending: Promise<void>[] = [];

  page.on("response", (res) => {
    const kind = KIND[res.request().resourceType()];
    const url = res.url();
    if (!kind || res.status() >= 400 || !/^https?:/.test(url) || assets.has(url)) return;
    const name = (path.posix.basename(new URL(url).pathname) || "index").replace(/[^\w.-]/g, "_");
    let local = `assets/${kind}/${name}`;
    if (usedLocal.has(local)) {
      local = `assets/${kind}/${createHash("sha1").update(url).digest("hex").slice(0, 6)}_${name}`;
    }
    usedLocal.add(local);
    const asset: Asset = { url, local, body: null };
    assets.set(url, asset);
    pending.push(
      res
        .body()
        .then((body) => {
          asset.body = body;
        })
        .catch(() => undefined),
    );
  });

  const lookup = (value: string, base: string): string | undefined => {
    try {
      const abs = new URL(value, base);
      abs.hash = "";
      return assets.get(abs.href)?.local;
    } catch {
      return undefined;
    }
  };
  const rel = (from: string, to: string) => path.posix.relative(path.posix.dirname(from), to);

  const visited = new Set<string>();
  const queue: string[] = [start.href];
  const pages: { name: string; html: string; base: string }[] = [];

  while (queue.length && visited.size < maxPages) {
    const url = queue.shift() as string;
    if (visited.has(url)) continue;
    visited.add(url);
    if (visited.size > 1) await sleep(delay * 1000);
    console.error(`(${visited.size}/${maxPages}) ${url}`);
    try {
      await page.goto(url, { waitUntil: "networkidle", timeout: 90000 });
      await page.evaluate(async () => {
        for (let y = 0; y < Math.min(document.body.scrollHeight, 5000); y += 400) {
          window.scrollBy(0, 400);
          await new Promise((r) => setTimeout(r, 400));
        }
      });
      await Promise.all(pending);
      pages.push({
        name: pages.length === 0 ? "index.html" : `page_${pages.length + 1}.html`,
        html: await page.content(),
        base: page.url(),
      });
      const links = await page.$$eval("a[href]", (as) =>
        as.map((a) => (a as HTMLAnchorElement).href.split("#")[0]),
      );
      for (const l of links) {
        try {
          if (new URL(l).host === start.host && !visited.has(l) && !queue.includes(l)) queue.push(l);
        } catch {
          continue;
        }
      }
    } catch (e) {
      console.error("failed:", url, (e as Error).message);
    }
  }
  await browser.close();

  const write = async (file: string, data: string | Buffer) => {
    const full = path.join(out, file);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, data);
  };

  const pageByUrl = new Map(pages.map((pg) => [pg.base.split('#')[0], pg.name]));
  for (const p of pages) {
    const replaced = p.html.replace(
      /\b(src|href|poster)=(["'])(.*?)\2/gi,
      (m, attr: string, q: string, v: string) => {
        const local = lookup(v, p.base);
        if (local) return attr + '=' + q + rel(p.name, local) + q;
        return fixRef(attr, q, v, p.base, m, pageByUrl);
      },
    );
    const html = rewriteHtmlExtras(
      replaced,
      (v) => lookup(v, p.base),
      (local) => rel(p.name, local),
    );
    await write(p.name, html);
  }

  let saved = 0;
  for (const a of assets.values()) {
    if (!a.body) continue;
    if (a.local.startsWith("assets/css/")) {
      const css = rewriteCssUrls(
        a.body.toString("utf8"),
        (v) => lookup(v, a.url),
        (local) => rel(a.local, local),
      );
      await write(a.local, css);
    } else {
      await write(a.local, a.body);
    }
    saved++;
  }

  console.log(JSON.stringify({ out, pages: pages.length, assets: saved }));
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});

function fixRef(attr: string, q: string, v: string, base: string, orig: string, pages: Map<string, string>): string {
  if (v.startsWith("#")) return orig;
  try {
    const abs = new URL(v, base);
    const hash = abs.hash;
    abs.hash = "";
    const page = attr.toLowerCase() === "href" ? pages.get(abs.href) : undefined;
    if (page) return attr + "=" + q + page + hash + q;
    if (/^https?:$/.test(abs.protocol)) return attr + "=" + q + abs.href + hash + q;
  } catch {
    return orig;
  }
  return orig;
}
