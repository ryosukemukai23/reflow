export type Attr = {
  name: string;
  value: string;
  start: number;
  end: number;
  quoted: boolean;
};

export type Tag = {
  name: string;
  start: number;
  end: number;
  attrs: Attr[];
};

export type RawBlock = {
  name: string;
  start: number;
  end: number;
};

export type HtmlScan = {
  tags: Tag[];
  blocks: RawBlock[];
};

const RAW_TEXT = new Set(["script", "style", "textarea", "title"]);
const WS = /\s/;

export function scanHtml(html: string): HtmlScan {
  const tags: Tag[] = [];
  const blocks: RawBlock[] = [];
  let i = 0;
  while (i < html.length) {
    const lt = html.indexOf("<", i);
    if (lt === -1) break;
    i = lt;
    if (html.startsWith("<!--", i)) {
      const close = html.indexOf("-->", i + 4);
      i = close === -1 ? html.length : close + 3;
      continue;
    }
    const next = html.charAt(i + 1);
    if (next === "!" || next === "?" || next === "/") {
      const close = html.indexOf(">", i + 2);
      i = close === -1 ? html.length : close + 1;
      continue;
    }
    if (!/[a-z]/i.test(next)) {
      i++;
      continue;
    }
    const tag = readTag(html, i);
    if (!tag) break;
    tags.push(tag);
    i = tag.end;
    if (RAW_TEXT.has(tag.name)) {
      const closeAt = findRawClose(html, tag.name, i);
      blocks.push({ name: tag.name, start: i, end: closeAt });
      i = closeAt;
    }
  }
  return { tags, blocks };
}

function findRawClose(html: string, name: string, from: number): number {
  const re = new RegExp("</" + name + "(?=[\\s/>])", "gi");
  re.lastIndex = from;
  const m = re.exec(html);
  return m ? m.index : html.length;
}

function readTag(html: string, start: number): Tag | null {
  let j = start + 1;
  while (j < html.length && !/[\s/>]/.test(html.charAt(j))) j++;
  const name = html.slice(start + 1, j).toLowerCase();
  const attrs: Attr[] = [];
  while (j < html.length) {
    while (j < html.length && (WS.test(html.charAt(j)) || html.charAt(j) === "/")) j++;
    if (j >= html.length) return null;
    if (html.charAt(j) === ">") return { name, start, end: j + 1, attrs };
    const nameStart = j;
    j++;
    while (j < html.length && !/[\s=/>]/.test(html.charAt(j))) j++;
    const attrName = html.slice(nameStart, j).toLowerCase();
    let k = j;
    while (k < html.length && WS.test(html.charAt(k))) k++;
    if (html.charAt(k) !== "=") {
      attrs.push({ name: attrName, value: "", start: j, end: j, quoted: false });
      continue;
    }
    k++;
    while (k < html.length && WS.test(html.charAt(k))) k++;
    const q = html.charAt(k);
    if (q === '"' || q === "'") {
      const close = html.indexOf(q, k + 1);
      if (close === -1) return null;
      attrs.push({ name: attrName, value: html.slice(k + 1, close), start: k + 1, end: close, quoted: true });
      j = close + 1;
    } else {
      let e = k;
      while (e < html.length && !/[\s>]/.test(html.charAt(e))) e++;
      attrs.push({ name: attrName, value: html.slice(k, e), start: k, end: e, quoted: false });
      j = e;
    }
  }
  return null;
}
