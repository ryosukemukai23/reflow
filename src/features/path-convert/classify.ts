export type RefClass = "skip" | "external" | "ownAbsolute" | "rootRelative" | "relative";

const SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const TEMPLATE = /<\?|\?>|\{\{|\{%|\$\{/;

export function classify(value: string, ownHosts: readonly string[]): RefClass {
  const v = value.trim();
  if (v === "" || v.startsWith("#") || TEMPLATE.test(v)) return "skip";
  const scheme = SCHEME.exec(v);
  if (scheme) {
    const s = scheme[0].toLowerCase();
    if (s !== "http:" && s !== "https:") return "skip";
    return byHost(v, ownHosts);
  }
  if (v.startsWith("//")) return byHost("https:" + v, ownHosts);
  if (v.startsWith("/")) return "rootRelative";
  return "relative";
}

function byHost(url: string, ownHosts: readonly string[]): RefClass {
  try {
    const host = new URL(url).host;
    return ownHosts.includes(host) ? "ownAbsolute" : "external";
  } catch {
    return "skip";
  }
}
