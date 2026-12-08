import { META_URL_KEYS } from "./constants";
import type { Attr, Tag } from "./scan-html";

const KEYS: readonly string[] = META_URL_KEYS;

export function metaUrlAttr(tag: Tag): Attr | null {
  if (tag.name !== "meta") return null;
  const isUrlMeta = tag.attrs.some(
    (a) => (a.name === "property" || a.name === "name") && KEYS.includes(a.value.trim().toLowerCase()),
  );
  if (!isUrlMeta) return null;
  return tag.attrs.find((a) => a.name === "content") ?? null;
}
