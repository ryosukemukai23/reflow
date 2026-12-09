import { useEffect, useMemo, useRef, useState } from "react";
import { Button, CodeBlock } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";
import { downloadBlob } from "@/lib/download";
import { draw, renderBlob } from "./render";
import {
  DEFAULT_SPEC,
  fileName,
  imgTag,
  normalizeColor,
  readableText,
  type ImageFormat,
  type ImageSpec,
} from "./spec";
import { buildPhPath, parsePh, svgDataUrl } from "./url";

const GROUPS: readonly {
  key: MessageKey;
  options: readonly (readonly [string, string])[];
}[] = [
  {
    key: "dimg.group.square",
    options: ["50x50", "100x100", "150x150", "200x200", "300x300", "400x400"].map(
      (v) => [v, v.replace("x", " x ")] as const,
    ),
  },
  {
    key: "dimg.group.banner",
    options: ["728x90", "468x60", "320x50", "300x250", "160x600", "88x31"].map(
      (v) => [v, v.replace("x", " x ")] as const,
    ),
  },
  {
    key: "dimg.group.web",
    options: [
      ["16x16", "16 x 16 | favicon"],
      ["180x180", "180 x 180 | apple-touch-icon"],
      ["1200x630", "1200 x 630 | OGP"],
      ["640x480", "640 x 480 | VGA"],
    ],
  },
];

const hexOf = (v: string): string => normalizeColor(v)?.slice(1) ?? v.replace(/[/?#\s]/g, "");

function ColorField(props: {
  label: string;
  hexLabel: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const valid = normalizeColor(props.value);
  return (
    <div style={{ minWidth: 200 }}>
      <p style={{ margin: "0 0 6px" }}>
        <b>{props.label}</b>
      </p>
      <div className="row" style={{ gap: 8 }}>
        <input
          type="color"
          aria-label={props.label}
          value={valid ?? "#000000"}
          onChange={(e) => props.onChange(e.target.value)}
          style={{ width: 48, height: 36, padding: 2 }}
        />
        <input
          type="text"
          aria-label={props.hexLabel}
          value={props.value}
          onChange={(e) => props.onChange(e.target.value)}
          style={{ width: 120, fontFamily: "monospace" }}
        />
      </div>
    </div>
  );
}

export default function DummyImageTool() {
  const { t } = useI18n();
  const [width, setWidth] = useState("600");
  const [height, setHeight] = useState("400");
  const [fontSize, setFontSize] = useState("");
  const [bg, setBg] = useState(DEFAULT_SPEC.bg);
  const [fg, setFg] = useState(DEFAULT_SPEC.fg);
  const [label, setLabel] = useState("");
  const [format, setFormat] = useState<ImageFormat>("png");
  const [dir, setDir] = useState("images");
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const origin = typeof window === "undefined" ? "" : window.location.origin;

  const result = useMemo(() => {
    const fs = fontSize.replace(/[/?#\s]/g, "");
    return parsePh(
      [...(fs === "" ? [] : [fs]), hexOf(bg), hexOf(fg), `${width.trim()}x${height.trim()}.svg`],
      label,
    );
  }, [width, height, fontSize, bg, fg, label]);

  const fileSpec = useMemo<ImageSpec | null>(
    () =>
      result.ok
        ? {
            width: result.spec.width,
            height: result.spec.height,
            bg: result.spec.bg,
            fg: result.spec.fg,
            label: result.spec.text,
            format,
          }
        : null,
    [result, format],
  );

  useEffect(() => {
    if (canvas.current && fileSpec) draw(canvas.current, fileSpec);
  }, [fileSpec]);

  const save = async () => {
    if (!fileSpec) return;
    setBusy(true);
    setSaveError(false);
    try {
      downloadBlob(fileName(fileSpec), await renderBlob(fileSpec));
    } catch {
      setSaveError(true);
    } finally {
      setBusy(false);
    }
  };

  const url = result.ok ? origin + buildPhPath(result.spec) : "";
  const previewStyle = { maxWidth: "100%", height: "auto", border: "1px solid var(--line)" };

  return (
    <div className="page">
      <p className="sub" style={{ marginBottom: 12 }}>
        <span
          style={{
            border: "1px solid var(--line)",
            borderRadius: 4,
            padding: "2px 8px",
            marginRight: 8,
          }}
        >
          {t("dimg.badge")}
        </span>
        {t("dimg.local")}
      </p>

      <div className="row" style={{ flexWrap: "wrap", gap: 16 }}>
        <label className="field" style={{ width: 120 }}>
          {t("dimg.width")}
          <input
            type="text"
            inputMode="numeric"
            maxLength={4}
            value={width}
            onChange={(e) => setWidth(e.target.value)}
          />
        </label>
        <label className="field" style={{ width: 120 }}>
          {t("dimg.height")}
          <input
            type="text"
            inputMode="numeric"
            maxLength={4}
            value={height}
            onChange={(e) => setHeight(e.target.value)}
          />
        </label>
        <label className="field" style={{ width: 120 }}>
          {t("dimg.format")}
          <select value={format} onChange={(e) => setFormat(e.target.value as ImageFormat)}>
            <option value="png">PNG</option>
            <option value="jpg">JPG</option>
          </select>
        </label>
      </div>

      <div className="row" style={{ flexWrap: "wrap", gap: 16, marginTop: 12 }}>
        {GROUPS.map((g) => (
          <label key={g.key} className="field" style={{ minWidth: 200 }}>
            {t(g.key)}
            <select
              value=""
              onChange={(e) => {
                const [w, h] = e.target.value.split("x");
                if (w && h) {
                  setWidth(w);
                  setHeight(h);
                }
              }}
            >
              <option value="">{t("dimg.pick")}</option>
              {g.options.map(([value, text]) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>

      <div className="row" style={{ flexWrap: "wrap", gap: 24, margin: "20px 0 12px" }}>
        <ColorField label={t("dimg.bg")} hexLabel={t("dimg.hex")} value={bg} onChange={setBg} />
        <ColorField label={t("dimg.fg")} hexLabel={t("dimg.hex")} value={fg} onChange={setFg} />
      </div>
      <div className="row" style={{ margin: "0 0 16px" }}>
        <Button
          small
          variant="ghost"
          disabled={normalizeColor(bg) === null}
          onClick={() => setFg(readableText(bg))}
        >
          {t("dimg.autoText")}
        </Button>
      </div>

      <label className="field">
        {t("dimg.label")}
        <input type="text" value={label} onChange={(e) => setLabel(e.target.value)} />
      </label>
      <label className="field" style={{ marginTop: 12, width: 320 }}>
        {t("dimg.fontSize")}
        <input
          type="text"
          inputMode="numeric"
          maxLength={4}
          value={fontSize}
          onChange={(e) => setFontSize(e.target.value)}
        />
      </label>

      {!result.ok && (
        <p style={{ margin: "16px 0", fontSize: 20 }}>
          <b>{t(`dimg.err.${result.error}` as MessageKey)}</b>
        </p>
      )}

      {result.ok && fileSpec && (
        <>
          <h2>{t("dimg.previewFile", { w: fileSpec.width, h: fileSpec.height })}</h2>
          <div style={{ overflowX: "auto" }}>
            <canvas ref={canvas} style={previewStyle} />
          </div>
          <div className="row" style={{ margin: "16px 0" }}>
            <Button disabled={busy} onClick={save}>
              {busy ? t("dimg.saving") : t("dimg.saveOne")}
            </Button>
          </div>
          {saveError && (
            <p style={{ fontSize: 20 }}>
              <b>{t("dimg.errSave")}</b>
            </p>
          )}

          <label className="field">
            {t("dimg.dir")}
            <input
              type="text"
              value={dir}
              onChange={(e) => setDir(e.target.value)}
              style={{ fontFamily: "monospace" }}
            />
          </label>
          <h2>{t("dimg.tags")}</h2>
          <CodeBlock text={imgTag(fileSpec, dir)} />

          <h2>{t("dimg.url")}</h2>
          <CodeBlock text={url} />
          <h2>{t("dimg.imgTag")}</h2>
          <CodeBlock
            text={`<img src="${url}" width="${result.spec.width}" height="${result.spec.height}" alt="">`}
          />
          <h2>{t("dimg.previewUrl")}</h2>
          <div style={{ overflowX: "auto" }}>
            <img src={svgDataUrl(result.spec)} alt="" style={previewStyle} />
          </div>
        </>
      )}
      <p className="sub" style={{ marginTop: 16 }}>
        {t("dimg.urlNote")}
      </p>
    </div>
  );
}
