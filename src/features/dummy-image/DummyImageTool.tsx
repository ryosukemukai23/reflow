import { useEffect, useMemo, useRef, useState } from "react";
import { Button, CodeBlock, Tabs } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";
import { downloadBlob } from "@/lib/download";
import { draw, renderBlob, renderZip } from "./render";
import {
  DEFAULT_SPEC,
  MAX_SIZES,
  PRESETS,
  fileName,
  imgTag,
  normalizeColor,
  parseSizes,
  readableText,
  type ImageFormat,
  type ImageSpec,
} from "./spec";

const PRESET_KEY: Record<string, MessageKey> = {
  ogp: "dimg.preset.ogp",
  banner: "dimg.preset.banner",
  hero: "dimg.preset.hero",
  square: "dimg.preset.square",
  card: "dimg.preset.card",
  thumb: "dimg.preset.thumb",
  favicon: "dimg.preset.favicon",
};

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
  const [sizesText, setSizesText] = useState("600x400");
  const [bg, setBg] = useState(DEFAULT_SPEC.bg);
  const [fg, setFg] = useState(DEFAULT_SPEC.fg);
  const [label, setLabel] = useState("");
  const [format, setFormat] = useState<ImageFormat>("png");
  const [dir, setDir] = useState("images");
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);

  const parsed = useMemo(() => parseSizes(sizesText), [sizesText]);
  const bgOk = normalizeColor(bg) !== null;
  const fgOk = normalizeColor(fg) !== null;

  const specs = useMemo<ImageSpec[]>(
    () =>
      parsed.sizes.map((s) => ({
        ...s,
        bg: normalizeColor(bg) ?? DEFAULT_SPEC.bg,
        fg: normalizeColor(fg) ?? DEFAULT_SPEC.fg,
        label,
        format,
      })),
    [parsed, bg, fg, label, format],
  );
  const first = specs[0];

  useEffect(() => {
    if (canvas.current && first) draw(canvas.current, first);
  }, [first]);

  const tooMany = specs.length > MAX_SIZES;
  const problem: string | null =
    parsed.invalid.length > 0
      ? t("dimg.errSizes", { list: parsed.invalid.join(", ") })
      : specs.length === 0
        ? t("dimg.errNone")
        : tooMany
          ? t("dimg.errMany", { max: MAX_SIZES })
          : !bgOk || !fgOk
            ? t("dimg.errColor")
            : null;
  const canSave = problem === null && !busy;

  const save = async () => {
    setBusy(true);
    setSaveError(false);
    try {
      if (specs.length === 1 && first) {
        downloadBlob(fileName(first), await renderBlob(first));
      } else {
        downloadBlob("dummy-images.zip", await renderZip(specs));
      }
    } catch {
      setSaveError(true);
    } finally {
      setBusy(false);
    }
  };

  const formats = [
    ["png", "PNG"],
    ["jpg", "JPG"],
  ] as const;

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

      <label className="field">
        {t("dimg.sizes")}
        <input
          type="text"
          value={sizesText}
          placeholder={t("dimg.sizesPlaceholder")}
          onChange={(e) => setSizesText(e.target.value)}
          style={{ fontFamily: "monospace" }}
        />
      </label>
      <p style={{ margin: "12px 0 8px" }}>
        <b>{t("dimg.presetLabel")}</b>
      </p>
      <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
        {PRESETS.map((p) => (
          <Button
            key={p.id}
            small
            variant="ghost"
            onClick={() => {
              const key = `${p.width}x${p.height}`;
              const has = parseSizes(sizesText).sizes.some(
                (s) => s.width === p.width && s.height === p.height,
              );
              if (!has) setSizesText((cur) => (cur.trim() === "" ? key : `${cur.trim()} ${key}`));
            }}
          >
            {t(PRESET_KEY[p.id] ?? "dimg.preset.card")}
          </Button>
        ))}
      </div>

      <div className="row" style={{ flexWrap: "wrap", gap: 24, margin: "20px 0 12px" }}>
        <ColorField label={t("dimg.bg")} hexLabel={t("dimg.hex")} value={bg} onChange={setBg} />
        <ColorField label={t("dimg.fg")} hexLabel={t("dimg.hex")} value={fg} onChange={setFg} />
      </div>
      <div className="row" style={{ margin: "0 0 16px" }}>
        <Button small variant="ghost" disabled={!bgOk} onClick={() => setFg(readableText(bg))}>
          {t("dimg.autoText")}
        </Button>
      </div>

      <label className="field">
        {t("dimg.label")}
        <input type="text" value={label} onChange={(e) => setLabel(e.target.value)} />
      </label>

      <p style={{ margin: "16px 0 8px" }}>
        <b>{t("dimg.format")}</b>
      </p>
      <Tabs items={formats} value={format} onChange={setFormat} />

      {problem && (
        <p style={{ margin: "16px 0", fontSize: 20 }}>
          <b>{problem}</b>
        </p>
      )}

      {first && (
        <>
          <h2>{t("dimg.preview", { w: first.width, h: first.height })}</h2>
          <div style={{ overflowX: "auto" }}>
            <canvas
              ref={canvas}
              style={{ maxWidth: "100%", height: "auto", border: "1px solid var(--line)" }}
            />
          </div>
        </>
      )}

      <div className="row" style={{ margin: "16px 0" }}>
        <Button disabled={!canSave} onClick={save}>
          {busy
            ? t("dimg.saving")
            : specs.length === 1
              ? t("dimg.saveOne")
              : t("dimg.saveZip", { n: specs.length })}
        </Button>
      </div>
      {saveError && (
        <p style={{ fontSize: 20 }}>
          <b>{t("dimg.errSave")}</b>
        </p>
      )}

      {specs.length > 0 && problem === null && (
        <>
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
          <CodeBlock text={specs.map((s) => imgTag(s, dir)).join("\n")} />
        </>
      )}
      <p className="sub" style={{ marginTop: 16 }}>
        {t("dimg.note")}
      </p>
    </div>
  );
}
