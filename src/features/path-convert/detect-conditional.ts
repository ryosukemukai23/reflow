const COMMENT = /<!--\[if[^\]]*\]>[\s\S]*?-->/gi;
const REF_LIKE = /\s(?:href|src|srcset|poster|action)\s*=|url\(/i;

export function hasConditionalRefs(html: string): boolean {
  return (html.match(COMMENT) ?? []).some((c) => REF_LIKE.test(c));
}
