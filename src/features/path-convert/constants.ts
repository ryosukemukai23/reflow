export const HTML_URL_ATTRS = ["href", "src", "poster", "action"] as const;

export const SRCSET_ATTR = "srcset";

export const META_URL_KEYS = ["og:image"] as const;

export const SKIP_SCHEMES = ["mailto:", "tel:", "data:", "javascript:"] as const;

export const HTML_EXTENSIONS = [".html", ".htm"] as const;

export const CSS_EXTENSIONS = [".css"] as const;

export const MAX_ZIP_BYTES = 100 * 1024 * 1024;

export const MAX_ENTRIES = 5000;

export const MAX_TEXT_BYTES = 5 * 1024 * 1024;
