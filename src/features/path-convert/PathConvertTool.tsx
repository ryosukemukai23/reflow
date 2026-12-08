import { useState } from "react";
import { Button, Field, FileButton } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";
import { downloadBlob } from "@/lib/download";
import { convertZip, ZipConvertError, type ConvertZipResult } from "./convert-zip";
import type { IndexMode, OutputFormat, WarningCode, ZipErrorCode } from "./types";

const FORMATS: OutputFormat[] = ["relative", "rootRelative", "absolute"];
const INDEX_MODES: IndexMode[] = ["directory", "file"];
const CHANGES_LIMIT = 200;

const FMT_KEY: Record<OutputFormat, MessageKey> = {
  relative: "pathConvert.fmt.relative",
  rootRelative: "pathConvert.fmt.rootRelative",
  absolute: "pathConvert.fmt.absolute",
};
const INDEX_KEY: Record<IndexMode, MessageKey> = {
  directory: "pathConvert.index.directory",
  file: "pathConvert.index.file",
};
const ERR_KEY: Record<ZipErrorCode, MessageKey> = {
  invalidZip: "pathConvert.err.invalidZip",
  emptyZip: "pathConvert.err.emptyZip",
  tooManyEntries: "pathConvert.err.tooManyEntries",
  zipTooLarge: "pathConvert.err.zipTooLarge",
  extractedTooLarge: "pathConvert.err.extractedTooLarge",
};
const WARN_KEY: Record<WarningCode, MessageKey> = {
  baseTag: "pathConvert.warn.baseTag",
  conditionalComment: "pathConvert.warn.conditionalComment",
  missingTarget: "pathConvert.warn.missingTarget",
  nonUtf8: "pathConvert.warn.nonUtf8",
  unsafeEntryPath: "pathConvert.warn.unsafeEntryPath",
  tooLargeText: "pathConvert.warn.tooLargeText",
  topFolderRoot: "pathConvert.warn.topFolderRoot",
};

export default function PathConvertTool() {
  const { t } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<OutputFormat>("rootRelative");
  const [origin, setOrigin] = useState("");
  const [ownHostsText, setOwnHostsText] = useState("");
  const [basePath, setBasePath] = useState("");
  const [indexMode, setIndexMode] = useState<IndexMode>("file");
  const [inlineStyle, setInlineStyle] = useState(false);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<ConvertZipResult | null>(null);
  const [error, setError] = useState<MessageKey | null>(null);

  async function run() {
    if (!file) return;
    setResult(null);
    setError(null);

    const originText = origin.trim();
    let originHost = "";
    if (originText) {
      try {
        const u = new URL(originText);
        if (!/^https?:$/.test(u.protocol)) throw new Error("scheme");
        originHost = u.hostname;
      } catch {
        setError("pathConvert.errOriginFormat");
        return;
      }
    }
    if (format === "absolute" && !originText) {
      setError("pathConvert.errOrigin");
      return;
    }

    const ownHosts = ownHostsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (ownHosts.length === 0 && originHost) ownHosts.push(originHost);

    setRunning(true);
    try {
      const buf = await file.arrayBuffer();
      setResult(
        await convertZip(new Uint8Array(buf), {
          format,
          origin: originText,
          ownHosts,
          basePath: basePath.trim(),
          indexMode,
          convertInlineStyle: inlineStyle,
        }),
      );
    } catch (e) {
      setError(e instanceof ZipConvertError ? ERR_KEY[e.code] : "pathConvert.err.unknown");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="page">
      <p className="sub">{t("pathConvert.intro")}</p>
      <div className="panel" style={{ marginTop: 12 }}>
        <FileButton
          label={t("pathConvert.pick")}
          accept=".zip"
          onFiles={(fl) => {
            setFile(fl[0] ?? null);
            setResult(null);
            setError(null);
          }}
        />
        <p className="sub">
          {file ? t("pathConvert.file", { name: file.name }) : t("pathConvert.unselected")}
        </p>

        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label={t("pathConvert.format")}>
            <select value={format} onChange={(e) => setFormat(e.target.value as OutputFormat)}>
              {FORMATS.map((f) => (
                <option key={f} value={f}>
                  {t(FMT_KEY[f])}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("pathConvert.indexMode")}>
            <select value={indexMode} onChange={(e) => setIndexMode(e.target.value as IndexMode)}>
              {INDEX_MODES.map((m) => (
                <option key={m} value={m}>
                  {t(INDEX_KEY[m])}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label={t("pathConvert.origin")}>
          <input
            value={origin}
            placeholder="https://example.com"
            onChange={(e) => setOrigin(e.target.value)}
          />
        </Field>
        <Field label={t("pathConvert.ownHosts")}>
          <input
            value={ownHostsText}
            placeholder="example.com, www.example.com"
            onChange={(e) => setOwnHostsText(e.target.value)}
          />
        </Field>
        <Field label={t("pathConvert.basePath")}>
          <input value={basePath} placeholder="/" onChange={(e) => setBasePath(e.target.value)} />
        </Field>
        <label style={{ display: "block", marginTop: 8 }}>
          <input
            type="checkbox"
            checked={inlineStyle}
            onChange={(e) => setInlineStyle(e.target.checked)}
            style={{ width: "auto" }}
          />
          {t("pathConvert.inlineStyle")}
        </label>
        {error && <p className="error">{t(error)}</p>}
      </div>

      <div className="row" style={{ margin: "12px 0" }}>
        <Button onClick={() => void run()} disabled={!file || running}>
          {t("pathConvert.run")}
        </Button>
        {result && (
          <Button
            variant="ghost"
            onClick={() =>
              downloadBlob("converted.zip", new Blob([new Uint8Array(result.output)], { type: "application/zip" }))
            }
          >
            {t("pathConvert.download")}
          </Button>
        )}
      </div>
      <p className="sub">{t("pathConvert.note")}</p>
      {running && <p className="sub">{t("pathConvert.running")}</p>}

      {result && (
        <>
          <p style={{ margin: "0 0 8px" }}>
            <b>
              {t("pathConvert.summary", {
                total: result.counts.total,
                html: result.counts.html,
                css: result.counts.css,
                inline: result.counts.inline,
              })}
            </b>
          </p>

          {result.warnings.length > 0 && (
            <>
              <h2>{t("pathConvert.warnings", { n: result.warnings.length })}</h2>
              <div className="list">
                {result.warnings.map((w, i) => (
                  <div key={i}>
                    <code>{w.file}</code> {t(WARN_KEY[w.code])}
                    {w.detail && (
                      <>
                        {" "}
                        <code>{w.detail}</code>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          {result.changes.length === 0 ? (
            <p className="sub">{t("pathConvert.noChanges")}</p>
          ) : (
            <>
              <h2>{t("pathConvert.changes", { n: result.changes.length })}</h2>
              {result.changes.length > CHANGES_LIMIT && (
                <p className="sub">{t("pathConvert.changesLimit", { n: CHANGES_LIMIT })}</p>
              )}
              <div className="list">
                {result.changes.slice(0, CHANGES_LIMIT).map((c, i) => (
                  <div key={i}>
                    <code>{c.file}</code> <code>{c.before}</code> → <code>{c.after}</code>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
