import { useEffect, useRef, useState } from "react";
import { Button, FileButton } from "@/components/ui";
import { downloadBlob } from "@/lib/download";
import { collectDropped, fromFileList, type PickedFile } from "@/lib/dropzone";
import { formatSize } from "@/lib/format";
import {
  buildZip,
  createItems,
  type ConvertLog,
  type ImageItem,
  type OutFormat,
  type Settings,
} from "./resize";

const FORMATS: [OutFormat, string][] = [
  ["original", "元の形式維持"],
  ["jpeg", "JPEG"],
  ["webp", "WebP"],
  ["png", "PNG"],
];

const describe = (l: ConvertLog): string => {
  if (l.note === "error") return `✗ ${l.path}（失敗: ${l.error}）`;
  if (l.note === "svg") return `✓ ${l.path} — ${formatSize(l.before)}（SVGはそのまま）`;
  if (l.note === "kept-original")
    return `✓ ${l.path} — ${formatSize(l.before)}（圧縮効果なし・元のまま）`;
  const pct = Math.round(((l.after - l.before) / l.before) * 100);
  return `✓ ${l.path} — ${formatSize(l.before)} → ${formatSize(l.after)}（${pct > 0 ? "▲" : "▼"}${Math.abs(pct)}%）`;
};

export default function ResizeTool() {
  const [settings, setSettings] = useState<Settings>({
    maxWidth: 1920,
    maxHeight: 1920,
    quality: 85,
  });
  const [defaultFormat, setDefaultFormat] = useState<OutFormat>("webp");
  const [items, setItems] = useState<ImageItem[]>([]);
  const [over, setOver] = useState(false);
  const [logs, setLogs] = useState<ConvertLog[]>([]);
  const [progress, setProgress] = useState<[number, number] | null>(null);
  const [summary, setSummary] = useState("");
  const [zip, setZip] = useState<Blob | null>(null);
  const urls = useRef<string[]>([]);

  useEffect(() => () => urls.current.forEach(URL.revokeObjectURL), []);

  const load = (files: PickedFile[]) => {
    urls.current.forEach(URL.revokeObjectURL);
    const next = createItems(files, defaultFormat);
    urls.current = next.map((i) => i.thumbUrl);
    setItems(next);
    setLogs([]);
    setZip(null);
    setProgress(null);
    setSummary(next.length ? "" : "画像が見つかりません（jpg/png/gif/webp/bmp/svg）");
  };
  const patch = (id: string, change: Partial<ImageItem>) =>
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...change } : x)));
  const num = (k: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setSettings((s) => ({ ...s, [k]: Number(e.target.value) }));

  const selected = items.filter((i) => i.checked);
  const process = async () => {
    setLogs([]);
    setZip(null);
    setSummary("");
    const result = await buildZip(selected, settings, (done, total, log) => {
      setProgress([done, total]);
      setLogs((l) => [...l, log]);
    });
    const pct = result.before
      ? (((result.after - result.before) / result.before) * 100).toFixed(1)
      : "0";
    setSummary(
      `完了: ${formatSize(result.before)} → ${formatSize(result.after)}（${Math.abs(Number(pct))}% ${result.after > result.before ? "増加" : "削減"}）`,
    );
    setZip(result.blob);
  };

  return (
    <div className="page">
      <p className="sub">
        すべてブラウザ内で処理され、外部に送信されません。SVGはそのままコピーします。PNGは画質設定が効きません。
      </p>
      <div className="panel grid2" style={{ marginTop: 12 }}>
        <label className="field">
          最大幅 (px)
          <input type="number" min={1} value={settings.maxWidth} onChange={num("maxWidth")} />
        </label>
        <label className="field">
          最大高さ (px)
          <input type="number" min={1} value={settings.maxHeight} onChange={num("maxHeight")} />
        </label>
        <label className="field">
          画質 JPEG/WebP (%)
          <input
            type="number"
            min={1}
            max={100}
            value={settings.quality}
            onChange={num("quality")}
          />
        </label>
        <label className="field">
          デフォルト出力形式
          <select
            value={defaultFormat}
            onChange={(e) => setDefaultFormat(e.target.value as OutFormat)}
          >
            {FORMATS.map(([v, l]) => (
              <option key={v} value={v}>
                {l === "元の形式維持" ? "元の形式を維持" : `${l}に統一`}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div
        className="drop"
        data-over={over}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={async (e) => {
          e.preventDefault();
          setOver(false);
          load(await collectDropped(e.dataTransfer));
        }}
      >
        <p>フォルダまたは画像をドラッグ＆ドロップ</p>
        <div className="row" style={{ justifyContent: "center" }}>
          <FileButton label="フォルダを選択" directory onFiles={(f) => load(fromFileList(f))} />
          <FileButton
            label="画像を選択"
            accept="image/*,.svg"
            multiple
            onFiles={(f) => load(fromFileList(f))}
          />
        </div>
      </div>

      {items.length > 0 && (
        <div className="panel" style={{ marginTop: 16 }}>
          <div className="row" style={{ marginBottom: 12 }}>
            <Button
              small
              variant="ghost"
              onClick={() => setItems((xs) => xs.map((x) => ({ ...x, checked: true })))}
            >
              全て選択
            </Button>
            <Button
              small
              variant="ghost"
              onClick={() => setItems((xs) => xs.map((x) => ({ ...x, checked: false })))}
            >
              全て解除
            </Button>
            <span className="sub">
              {selected.length} / {items.length} 枚
            </span>
            <Button
              onClick={process}
              disabled={!selected.length || (!!progress && !zip && progress[0] < progress[1])}
            >
              変換してZIP作成
            </Button>
          </div>
          <div className="thumbs">
            {items.map((i) => (
              <div key={i.id} className="thumb" data-off={!i.checked}>
                <img src={i.thumbUrl} alt={i.path} loading="lazy" />
                <div className="meta">
                  <label>
                    <input
                      type="checkbox"
                      checked={i.checked}
                      onChange={(e) => patch(i.id, { checked: e.target.checked })}
                      style={{ width: "auto" }}
                    />{" "}
                    {i.path.split("/").pop()}
                  </label>
                  <span className="sub">{formatSize(i.file.size)}</span>
                  <select
                    value={i.format}
                    disabled={i.isSvg}
                    onChange={(e) => patch(i.id, { format: e.target.value as OutFormat })}
                    aria-label="出力形式"
                  >
                    {i.isSvg ? (
                      <option value="original">SVG(そのまま)</option>
                    ) : (
                      FORMATS.map(([v, l]) => (
                        <option key={v} value={v}>
                          {l}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {(progress || summary) && (
        <div className="panel">
          {progress && (
            <div
              className="bar"
              role="progressbar"
              aria-valuenow={progress[0]}
              aria-valuemax={progress[1]}
            >
              <i style={{ width: `${(progress[0] / progress[1]) * 100}%` }} />
            </div>
          )}
          <p>{summary || (progress && `処理中… ${progress[0]} / ${progress[1]}`)}</p>
          <div className="list">
            {logs.map((l, i) => (
              <div key={i} className={l.note === "error" ? "error" : ""}>
                {describe(l)}
              </div>
            ))}
          </div>
          {zip && (
            <div style={{ marginTop: 12 }}>
              <Button onClick={() => downloadBlob("resized_images.zip", zip)}>
                ZIPをダウンロード
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
