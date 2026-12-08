import { useEffect, useRef, useState } from "react";
import { Button, FileButton } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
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

const FORMATS: OutFormat[] = ["original", "jpeg", "webp", "png"];
const NAMES: Partial<Record<OutFormat, string>> = { jpeg: "JPEG", webp: "WebP", png: "PNG" };

type Summary = { type: "empty" } | { type: "done"; before: number; after: number } | null;

export default function ResizeTool() {
  const { t, locale } = useI18n();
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
  const [summary, setSummary] = useState<Summary>(null);
  const [zip, setZip] = useState<Blob | null>(null);
  const urls = useRef<string[]>([]);

  useEffect(() => () => urls.current.forEach(URL.revokeObjectURL), []);

  const formatName = (f: OutFormat): string =>
    f === "original" ? t("resize.fmtOriginal") : (NAMES[f] ?? f);

  const describe = (l: ConvertLog): string => {
    const before = formatSize(l.before, locale);
    if (l.note === "error") {
      const raw = `${l.error}`;
      const reason = raw.includes("canvas-unsupported")
        ? t("resize.errCanvas")
        : raw.includes("convert-failed")
          ? t("resize.errConvert")
          : raw;
      return t("resize.logError", { path: l.path, error: reason });
    }
    if (l.note === "svg") return t("resize.logSvg", { path: l.path, before });
    if (l.note === "kept-original") return t("resize.logKept", { path: l.path, before });
    const pct = Math.round(((l.after - l.before) / l.before) * 100);
    return t("resize.logDone", {
      path: l.path,
      before,
      after: formatSize(l.after, locale),
      arrow: pct > 0 ? "▲" : "▼",
      pct: Math.abs(pct),
    });
  };

  const summaryText = (): string => {
    if (!summary) return "";
    if (summary.type === "empty") return t("resize.empty");
    const pct = summary.before
      ? Math.abs(((summary.after - summary.before) / summary.before) * 100)
      : 0;
    return t(summary.after > summary.before ? "resize.doneUp" : "resize.doneDown", {
      before: formatSize(summary.before, locale),
      after: formatSize(summary.after, locale),
      pct: pct.toLocaleString(locale, { maximumFractionDigits: 1 }),
    });
  };

  const load = (files: PickedFile[]) => {
    urls.current.forEach(URL.revokeObjectURL);
    const next = createItems(files, defaultFormat);
    urls.current = next.map((i) => i.thumbUrl);
    setItems(next);
    setLogs([]);
    setZip(null);
    setProgress(null);
    setSummary(next.length ? null : { type: "empty" });
  };
  const patch = (id: string, change: Partial<ImageItem>) =>
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...change } : x)));
  const num = (k: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setSettings((s) => ({ ...s, [k]: Number(e.target.value) }));

  const selected = items.filter((i) => i.checked);
  const process = async () => {
    setLogs([]);
    setZip(null);
    setSummary(null);
    const result = await buildZip(selected, settings, (done, total, log) => {
      setProgress([done, total]);
      setLogs((l) => [...l, log]);
    });
    setSummary({ type: "done", before: result.before, after: result.after });
    setZip(result.blob);
  };

  const text = summaryText();

  return (
    <div className="page">
      <p className="sub">{t("resize.note")}</p>
      <div className="panel grid2" style={{ marginTop: 12 }}>
        <label className="field">
          {t("resize.maxWidth")}
          <input type="number" min={1} value={settings.maxWidth} onChange={num("maxWidth")} />
        </label>
        <label className="field">
          {t("resize.maxHeight")}
          <input type="number" min={1} value={settings.maxHeight} onChange={num("maxHeight")} />
        </label>
        <label className="field">
          {t("resize.quality")}
          <input
            type="number"
            min={1}
            max={100}
            value={settings.quality}
            onChange={num("quality")}
          />
        </label>
        <label className="field">
          {t("resize.defaultFormat")}
          <select
            value={defaultFormat}
            onChange={(e) => setDefaultFormat(e.target.value as OutFormat)}
          >
            {FORMATS.map((f) => (
              <option key={f} value={f}>
                {f === "original"
                  ? t("resize.defaultKeep")
                  : t("resize.defaultUnify", { fmt: formatName(f) })}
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
        <p>{t("resize.drop")}</p>
        <div className="row" style={{ justifyContent: "center" }}>
          <FileButton
            label={t("common.chooseFolder")}
            directory
            onFiles={(f) => load(fromFileList(f))}
          />
          <FileButton
            label={t("resize.pickImages")}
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
              {t("resize.selectAll")}
            </Button>
            <Button
              small
              variant="ghost"
              onClick={() => setItems((xs) => xs.map((x) => ({ ...x, checked: false })))}
            >
              {t("resize.deselectAll")}
            </Button>
            <span className="sub">
              {t("resize.selectedCount", { n: selected.length, total: items.length })}
            </span>
            <Button
              onClick={process}
              disabled={!selected.length || (!!progress && !zip && progress[0] < progress[1])}
            >
              {t("resize.convert")}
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
                  <span className="sub">{formatSize(i.file.size, locale)}</span>
                  <select
                    value={i.format}
                    disabled={i.isSvg}
                    onChange={(e) => patch(i.id, { format: e.target.value as OutFormat })}
                    aria-label={t("resize.outputFormat")}
                  >
                    {i.isSvg ? (
                      <option value="original">{t("resize.svgAsIs")}</option>
                    ) : (
                      FORMATS.map((f) => (
                        <option key={f} value={f}>
                          {formatName(f)}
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

      {(progress || text) && (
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
          <p>
            {text ||
              (progress && t("resize.processing", { done: progress[0], total: progress[1] }))}
          </p>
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
                {t("common.downloadZip")}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
