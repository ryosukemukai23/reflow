import { useEffect, useRef, useState } from "react";
import { Button, CodeBlock, Field, Stat } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";
import {
  SITEMAP_DEFAULTS,
  buildSitemapCommand,
  validateSitemap,
  type SitemapInput,
} from "./command";
import type { ExcludeReason } from "./rules";

interface Excluded {
  url: string;
  reason: ExcludeReason;
  detail?: string;
}

interface Compare {
  files: string[];
  existing: number;
  matched: number;
  excluded: Excluded[];
  added: string[];
  orphan: string[];
  unchecked: string[];
  external: string[];
}

interface Report {
  target: string;
  pages: number;
  remaining: number;
  included: string[];
  excluded: Excluded[];
  compare: Compare | null;
  xml: string;
  robotsLine: string;
}

const REASON_KEY: Record<ExcludeReason, MessageKey> = {
  robots: "sitemap.reason.robots",
  external: "sitemap.reason.external",
  query: "sitemap.reason.query",
  "admin-path": "sitemap.reason.admin-path",
  "not-html": "sitemap.reason.not-html",
  "http-error": "sitemap.reason.http-error",
  "redirect-external": "sitemap.reason.redirect-external",
  noindex: "sitemap.reason.noindex",
  "canonical-other": "sitemap.reason.canonical-other",
  redirect: "sitemap.reason.redirect",
};

const SETUP = `git clone https://github.com/ryosukemukai23/reflow.git
cd reflow
npm install
npm run dev`;

function parseReport(text: string): Report | null {
  const a = text.indexOf("{");
  const b = text.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try {
    const r = JSON.parse(text.slice(a, b + 1)) as Report;
    return Array.isArray(r.included) && typeof r.xml === "string" ? r : null;
  } catch {
    return null;
  }
}

function UrlList({ items }: { items: string[] }) {
  return (
    <div className="list">
      {items.map((u, i) => (
        <div key={i}>
          <code>{u}</code>
        </div>
      ))}
    </div>
  );
}

function ExcludedList({ items }: { items: Excluded[] }) {
  const { t } = useI18n();
  return (
    <div className="list">
      {items.map((e, i) => (
        <div key={i}>
          <b>{t(REASON_KEY[e.reason])}</b> <code>{e.url}</code>
          {e.detail && (
            <>
              {" "}
              <code>{e.detail}</code>
            </>
          )}
        </div>
      ))}
    </div>
  );
}

export default function SitemapTool() {
  const { t } = useI18n();
  const [opts, setOpts] = useState<SitemapInput>(SITEMAP_DEFAULTS);
  const [agreed, setAgreed] = useState(false);
  const [bridge, setBridge] = useState(false);
  const [running, setRunning] = useState(false);
  const [log, setLog] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [failed, setFailed] = useState(false);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    fetch("/__reflow/ping", { headers: { "x-reflow": "1" } })
      .then((r) => (r.ok ? r.text() : ""))
      .then((text) => setBridge(text === "reflow-bridge"))
      .catch(() => setBridge(false));
  }, []);

  const error = opts.url ? validateSitemap(opts) : null;
  const ready = !!opts.url && !error;
  const command = ready ? buildSitemapCommand(opts) : "";

  async function run() {
    const ctrl = new AbortController();
    let out = "";
    abort.current = ctrl;
    setLog("");
    setReport(null);
    setFailed(false);
    setRunning(true);
    try {
      const res = await fetch("/__reflow/run", {
        method: "POST",
        headers: { "content-type": "application/json", "x-reflow": "1" },
        body: JSON.stringify({ cmd: "sitemap", ...opts }),
        signal: ctrl.signal,
      });
      if (!res.body) throw new Error(t("clone.noStream"));
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = dec.decode(value, { stream: true });
        out += chunk;
        setLog((l) => l + chunk);
      }
      const code = /\[exit (\d+)\]/.exec(out)?.[1];
      const parsed = code === "0" ? parseReport(out) : null;
      setReport(parsed);
      setFailed(!parsed);
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        setLog((l) => l + "\n[error] " + (e as Error).message);
        setFailed(true);
      }
    } finally {
      setRunning(false);
    }
  }

  const num = (k: "pages" | "delay") => (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/^0+(?=\d)/, "");
    e.target.value = raw;
    setOpts({ ...opts, [k]: raw === "" ? 0 : Number(raw) });
  };

  const c = report?.compare ?? null;

  return (
    <div className="page">
      <p className="sub">{t("sitemap.intro")}</p>
      <div className="panel" style={{ marginTop: 12 }}>
        <Field label={t("sitemap.url")}>
          <input
            value={opts.url}
            placeholder="https://example.com/"
            onChange={(e) => setOpts({ ...opts, url: e.target.value.trim() })}
          />
        </Field>
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label={t("sitemap.pages")}>
            <input type="number" min={1} max={200} value={opts.pages} onChange={num("pages")} />
          </Field>
          <Field label={t("sitemap.delay")}>
            <input type="number" min={3} value={opts.delay} onChange={num("delay")} />
          </Field>
        </div>
        <div style={{ marginTop: 12 }}>
          <Field label={t("sitemap.base")}>
            <input
              value={opts.base}
              placeholder="https://example.com/"
              onChange={(e) => setOpts({ ...opts, base: e.target.value.trim() })}
            />
          </Field>
        </div>
        <label className="row" style={{ gap: 8, marginTop: 12 }}>
          <input
            type="checkbox"
            checked={opts.compare}
            onChange={(e) => setOpts({ ...opts, compare: e.target.checked })}
            style={{ width: "auto" }}
          />
          {t("sitemap.compare")}
        </label>
        <label className="row" style={{ gap: 8, marginTop: 12 }}>
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            style={{ width: "auto" }}
          />
          {t("sitemap.consent")}
        </label>
        {error && <p className="error">{t(error)}</p>}
      </div>

      {command && <CodeBlock text={command} filename="sitemap.sh" />}

      <div className="row" style={{ margin: "12px 0" }}>
        {bridge ? (
          <>
            <Button onClick={() => void run()} disabled={!ready || !agreed || running}>
              {t("sitemap.run")}
            </Button>
            <Button variant="ghost" onClick={() => abort.current?.abort()} disabled={!running}>
              {t("sitemap.stop")}
            </Button>
          </>
        ) : (
          <div>
            <p className="sub">{t("sitemap.noBridge.why")}</p>
            <ol className="sub">
              <li>{t("sitemap.noBridge.step1")}</li>
              <li>{t("sitemap.noBridge.step2")}</li>
              <li>{t("sitemap.noBridge.step3")}</li>
            </ol>
            <p className="sub">{t("sitemap.noBridge.devHint")}</p>
          </div>
        )}
      </div>

      {running && <p className="sub">{t("sitemap.running")}</p>}

      {report && (
        <>
          <p style={{ margin: "0 0 8px" }}>
            <b>
              {t("sitemap.summary", {
                pages: report.pages,
                included: report.included.length,
                excluded: report.excluded.length,
              })}
            </b>
          </p>
          <div className="stats">
            <Stat value={report.included.length} label={t("sitemap.statIncluded")} />
            <Stat value={report.excluded.length} label={t("sitemap.statExcluded")} />
          </div>
          {report.remaining > 0 && (
            <p className="sub">{t("sitemap.remaining", { n: report.remaining })}</p>
          )}

          <h2>{t("sitemap.xmlTitle")}</h2>
          <CodeBlock text={report.xml} filename="sitemap.xml" />
          <p className="sub">{t("sitemap.robotsTitle")}</p>
          <CodeBlock text={report.robotsLine} filename="robots-line.txt" />

          <h2>{t("sitemap.included", { n: report.included.length })}</h2>
          {report.included.length === 0 ? (
            <p className="sub">{t("sitemap.none")}</p>
          ) : (
            <UrlList items={report.included} />
          )}

          <h2>{t("sitemap.excluded", { n: report.excluded.length })}</h2>
          {report.excluded.length === 0 ? (
            <p className="sub">{t("sitemap.none")}</p>
          ) : (
            <ExcludedList items={report.excluded} />
          )}

          {opts.compare && (
            <>
              <h2>{t("sitemap.cmpTitle")}</h2>
              {!c ? (
                <p className="sub">{t("sitemap.cmpNone")}</p>
              ) : (
                <>
                  <p className="sub">
                    {t("sitemap.cmpSummary", {
                      files: c.files.length,
                      existing: c.existing,
                      matched: c.matched,
                    })}
                  </p>
                  <h2 style={{ marginTop: 16, fontSize: "0.95em" }}>
                    {t("sitemap.cmpExcluded", { n: c.excluded.length })}
                  </h2>
                  {c.excluded.length > 0 ? (
                    <ExcludedList items={c.excluded} />
                  ) : (
                    <p className="sub">{t("sitemap.none")}</p>
                  )}
                  <h2 style={{ marginTop: 16, fontSize: "0.95em" }}>
                    {t("sitemap.cmpAdded", { n: c.added.length })}
                  </h2>
                  {c.added.length > 0 ? (
                    <UrlList items={c.added} />
                  ) : (
                    <p className="sub">{t("sitemap.none")}</p>
                  )}
                  <h2 style={{ marginTop: 16, fontSize: "0.95em" }}>
                    {t("sitemap.cmpOrphan", { n: c.orphan.length })}
                  </h2>
                  {c.orphan.length > 0 ? (
                    <UrlList items={c.orphan} />
                  ) : (
                    <p className="sub">{t("sitemap.none")}</p>
                  )}
                  <h2 style={{ marginTop: 16, fontSize: "0.95em" }}>
                    {t("sitemap.cmpUnchecked", { n: c.unchecked.length })}
                  </h2>
                  {c.unchecked.length > 0 ? (
                    <UrlList items={c.unchecked} />
                  ) : (
                    <p className="sub">{t("sitemap.none")}</p>
                  )}
                  <h2 style={{ marginTop: 16, fontSize: "0.95em" }}>
                    {t("sitemap.cmpExternal", { n: c.external.length })}
                  </h2>
                  {c.external.length > 0 ? (
                    <UrlList items={c.external} />
                  ) : (
                    <p className="sub">{t("sitemap.none")}</p>
                  )}
                  {c.external.length > 0 && !opts.base && (
                    <p className="sub">{t("sitemap.cmpExternalHint")}</p>
                  )}
                </>
              )}
            </>
          )}
          <p className="sub">{t("sitemap.note")}</p>
        </>
      )}

      {failed && <p className="error">{t("sitemap.failed")}</p>}

      {log && !report && (
        <>
          <h2>{t("sitemap.output")}</h2>
          <pre
            style={{
              background: "#000",
              color: "#fff",
              padding: 12,
              minHeight: 120,
              maxHeight: 360,
              overflow: "auto",
              whiteSpace: "pre-wrap",
            }}
          >
            {log}
          </pre>
        </>
      )}

      <p className="sub" style={{ marginTop: 16 }}>
        {t("sitemap.setupTitle")}
      </p>
      <CodeBlock text={SETUP} filename="setup.sh" />
    </div>
  );
}
