import { useState } from "react";
import { CodeBlock, Field } from "@/components/ui";
import { inlineHtml, type PackFile } from "./pack";

const TEXT_EXT = /\.(css|js|mjs)$/i;

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

export default function PackerTool() {
  const [html, setHtml] = useState("");
  const [files, setFiles] = useState<PackFile[]>([]);

  async function onFiles(list: FileList | null) {
    if (!list) return;
    const next: PackFile[] = [];
    for (const f of Array.from(list)) {
      const path = (f.webkitRelativePath || f.name).split("/").slice(f.webkitRelativePath ? 1 : 0).join("/");
      if (TEXT_EXT.test(f.name)) next.push({ path, text: await f.text() });
      else next.push({ path, dataUrl: await readAsDataUrl(f) });
    }
    setFiles(next);
    const entry = Array.from(list).find((f) => /(^|\/)index\.html$/i.test(f.webkitRelativePath || f.name));
    if (entry && !html) setHtml(await entry.text());
  }

  const result = html ? inlineHtml(html, files) : null;

  return (
    <div className="page">
      <p className="sub">
        HTMLと関連ファイル（CSS・JS・画像）を読み込み、1つのHTMLにまとめます。通信は行わず、ブラウザ内で完結します。
      </p>
      <div className="panel" style={{ marginTop: 12 }}>
        <Field label="サイトのフォルダを選択（index.html と素材）">
          <input type="file" multiple {...{ webkitdirectory: "" }} onChange={(e) => void onFiles(e.target.files)} />
        </Field>
        <Field label="HTML（フォルダ選択で自動入力。貼り付けも可）">
          <textarea rows={8} value={html} onChange={(e) => setHtml(e.target.value)} />
        </Field>
        <p className="sub">読み込み済みファイル: {files.length}件</p>
      </div>
      {result && (
        <>
          <p className="sub">埋め込み: {result.inlined}件</p>
          {result.warnings.map((w) => (
            <p key={w} className="error">
              {w}
            </p>
          ))}
          <CodeBlock text={result.html} filename="packed.html" />
        </>
      )}
    </div>
  );
}
