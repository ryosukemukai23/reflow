export async function loadRobots(origin: URL): Promise<(target: URL) => boolean> {
  const disallow: string[] = [];
  try {
    const res = await fetch(new URL("/robots.txt", origin));
    if (res.ok) {
      let applies = false;
      for (const raw of (await res.text()).split(/\r?\n/)) {
        const m = (raw.split("#")[0] ?? "").trim().match(/^([a-z-]+)\s*:\s*(.*)$/i);
        if (!m) continue;
        const key = (m[1] ?? "").toLowerCase();
        const value = (m[2] ?? "").trim();
        if (key === "user-agent") applies = value === "*";
        else if (applies && key === "disallow" && value) disallow.push(value);
      }
    }
  } catch {
    // 取得できないときは許可扱い（clone と同じ）
  }
  return (target) => !disallow.some((d) => target.pathname.startsWith(d));
}
