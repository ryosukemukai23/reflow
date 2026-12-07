export interface PackFile {
  path: string;
  text?: string;
  dataUrl?: string;
}

export interface PackResult {
  html: string;
  inlined: number;
  warnings: string[];
}

const EXTERNAL = /^([a-z][a-z0-9+.-]*:|\/\/)/i;

export function dirname(path: string): string {
  return path.split("/").slice(0, -1).join("/");
}

/** 参照パスをプロジェクトルートからの相対パスに解決する。外部URL・data:・空は null */
export function resolvePath(fromDir: string, ref: string): string | null {
  const clean = ref.trim().split("#")[0].split("?")[0];
  if (!clean || EXTERNAL.test(clean)) return null;
  const joined = clean.startsWith("/") ? clean : fromDir + "/" + clean;
  const out: string[] = [];
  for (const raw of joined.split("/")) {
    if (!raw || raw === ".") continue;
    if (raw === "..") {
      out.pop();
      continue;
    }
    try {
      out.push(decodeURIComponent(raw));
    } catch {
      out.push(raw);
    }
  }
  return out.join("/");
}

function getAttr(tag: string, name: string): string | null {
  const m = tag.match(new RegExp("\\b" + name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)')", "i"));
  return m ? (m[1] ?? m[2] ?? "") : null;
}

function findFile(files: Map<string, PackFile>, fromDir: string, ref: string): PackFile | null | undefined {
  const p = resolvePath(fromDir, ref);
  if (p === null) return null;
  return files.get(p);
}

function inlineCss(css: string, dir: string, files: Map<string, PackFile>, warnings: string[]): string {
  return css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (whole, _q: string, ref: string) => {
    const f = findFile(files, dir, ref);
    if (f === null) return whole;
    if (!f || !f.dataUrl) {
      warnings.push("CSS内のファイルが見つかりません: " + ref);
      return whole;
    }
    return 'url("' + f.dataUrl + '")';
  });
}

/** HTML内の CSS / JS / 画像を、渡されたファイルで単一HTMLに埋め込む */
export function inlineHtml(html: string, fileList: PackFile[], baseDir = ""): PackResult {
  const files = new Map(fileList.map((f) => [f.path, f]));
  const warnings: string[] = [];
  let inlined = 0;

  let out = html.replace(/<link\b[^>]*>/gi, (tag) => {
    if (!/rel\s*=\s*["']?[^"'>]*stylesheet/i.test(tag)) return tag;
    const href = getAttr(tag, "href");
    if (!href) return tag;
    const f = findFile(files, baseDir, href);
    if (f === null) {
      warnings.push("外部CSSはそのまま残しました: " + href);
      return tag;
    }
    if (!f || f.text === undefined) {
      warnings.push("CSSが見つかりません: " + href);
      return tag;
    }
    inlined++;
    const css = inlineCss(f.text, dirname(f.path), files, warnings);
    return "<style>\n" + css.replace(/<\/style/gi, "<\\/style") + "\n</style>";
  });

  out = out.replace(/<script\b([^>]*)>\s*<\/script>/gi, (whole, attrs: string) => {
    const src = getAttr(attrs, "src");
    if (!src) return whole;
    const f = findFile(files, baseDir, src);
    if (f === null) {
      warnings.push("外部JSはそのまま残しました: " + src);
      return whole;
    }
    if (!f || f.text === undefined) {
      warnings.push("JSが見つかりません: " + src);
      return whole;
    }
    inlined++;
    const rest = attrs.replace(/\s*\bsrc\s*=\s*(?:"[^"]*"|'[^']*')/i, "");
    return "<script" + rest + ">\n" + f.text.replace(/<\/script/gi, "<\\/script") + "\n</script>";
  });

  out = out.replace(/<img\b[^>]*>/gi, (tag) => {
    const src = getAttr(tag, "src");
    if (!src) return tag;
    const f = findFile(files, baseDir, src);
    if (f === null) return tag;
    if (!f || !f.dataUrl) {
      warnings.push("画像が見つかりません: " + src);
      return tag;
    }
    inlined++;
    return tag.replace(/\bsrc\s*=\s*(?:"[^"]*"|'[^']*')/i, 'src="' + f.dataUrl + '"');
  });

  return { html: out, inlined, warnings };
}

/** 全パスが同じ最上位フォルダ配下なら、その "フォルダ名/" を返す。違えば空文字 */
export function commonRoot(paths: string[]): string {
  if (!paths.length) return "";
  const first = paths[0].split("/")[0];
  const all = paths.every((p) => p.includes("/") && p.split("/")[0] === first);
  return all ? first + "/" : "";
}
