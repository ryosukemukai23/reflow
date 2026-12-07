import { useState, type DragEvent } from "react";
import JSZip from "jszip";
import { CodeBlock, Field } from "@/components/ui";
import { collectDropped, fromFileList, type PickedFile } from "@/lib/dropzone";
import { downloadBlob } from "@/lib/download";
import { commonRoot, dirname, inlineHtml, type PackFile } from "./pack";

const TEXT_EXT = /\.(css|js|mjs)$/i;
const HTML_EXT = /\.html?$/i;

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
  const [baseDir, setBaseDir] = useState("");
  const [files, setFiles] = useState<PackFile[]>([]);
  const [over, setOver] = useState(false);

  async function load(picked: PickedFile[]) {
    if (!picked.length) return;
    const root = commonRoot(picked.map((p) => p.path));
    const items = picked.map((p) => ({ file: p.file, path: p.path.slice(root.length) }));
    const next: PackFile[] = [];
    for (const { file, path } of items) {
      if (HTML_EXT.test(path)) continue;
      if (TEXT_EXT.test(path)) next.push({ path, text: await file.text() });
      else next.push({ path, dataUrl: await readAsDataUrl(file) });
    }
    setFiles(next);
    const entry = items
      .filter((i) => HTML_EXT.test(i.path))
      .sort((a, b) => Number(!/(^|\/)index\.html$/i.test(a.path)) - Number(!/(^|\/)index\.html$/i.test(b.path)) || a.path.length - b.path.length)[0];
    if (entry) {
      setHtml(await entry.file.text());
      setBaseDir(dirname(entry.path));
    }
  }

  async function onDrop(e: DragEvent) {
    e.preventDefault();
    setOver(false);
    await load(await collectDropped(e.dataTransfer));
  }

  const result = html ? inlineHtml(html, files, baseDir) : null;

  async function downloadZip() {
    if (!result) return;
    const zip = new JSZip();
    zip.file("index.html", result.html);
    if (result.warnings.length) zip.file("warnings.txt", result.warnings.join("\n"));
    downloadBlob("packed.zip", await zip.generateAsync({ type: "blob" }));
  }

  return (
    <div className="page">
      <p className="sub">
        HTMLと関連ファイル（CSS・JS・画像）を読み込み、1つのHTMLにまとめます。通信は行わず、ブラウザ内で完結します。
      </p>
      <div className="panel" style={{ marginTop: 12 }}>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => void onDrop(e)}
          style={{
            border: "2px dashed currentColor",
            padding: 24,
            textAlign: "center",
            opacity: over ? 1 : 0.6,
          }}
        >
          サイトのフォルダ（index.html と素材）をここにドロップ
        </div>
        <Field label="またはフォルダを選択">
          <input
            type="file"
            multiple
            {...{ webkitdirectory: "" }}
            onChange={(e) => void load(fromFileList(e.target.files))}
          />
        </Field>
        <Field label="HTML（自動入力。貼り付けも可）">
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
          <div className="row" style={{ margin: "12px 0" }}>
            <button type="button" onClick={() => downloadBlob("packed.html", result.html)}>
              単一HTMLをダウンロード
            </button>
            <button type="button" onClick={() => void downloadZip()}>
              ZIPをダウンロード
            </button>
          </div>
          <CodeBlock text={result.html} filename="packed.html" />
        </>
      )}
    </div>
  );
}
