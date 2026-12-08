import { parseRobots } from "../src/features/seccheck/robots";

export async function loadRobots(origin: URL): Promise<(target: URL) => boolean> {
  try {
    const res = await fetch(new URL("/robots.txt", origin));
    if (res.ok) return parseRobots(await res.text());
  } catch {
    // 取得できないときは許可扱い（check・sitemap・clone の従来どおり）
  }
  return () => true;
}
