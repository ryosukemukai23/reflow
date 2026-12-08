import { useEffect, useRef, useState } from "react";
import { Button, CodeBlock, Field, Stat } from "@/components/ui";
import { shellQuote, validateClone } from "@/features/clone/command";
import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";
import type { Finding, FindingCode, Severity } from "./rules";

interface Report {
  target: string;
  pages: number;
  linksChecked: number;
  counts: Record<Severity, number>;
  findings: Finding[];
}

const SEVERITIES: Severity[] = ["error", "warn", "info"];

const SEV_KEY: Record<Severity, MessageKey> = {
  error: "check.sev.error",
  warn: "check.sev.warn",
  info: "check.sev.info",
};

const CODE_KEY: Record<FindingCode, MessageKey> = {
  "page-http-error": "check.code.page-http-error",
  "page-load-failed": "check.code.page-load-failed",
  "resource-failed": "check.code.resource-failed",
  "broken-link": "check.code.broken-link",
  noindex: "check.code.noindex",
  "test-url": "check.code.test-url",
  "horizontal-scroll": "check.code.horizontal-scroll",
  "meta-missing": "check.code.meta-missing",
  "meta-duplicate": "check.code.meta-duplicate",
  "img-alt-missing": "check.code.img-alt-missing",
  "robots-skipped": "check.code.robots-skipped",
};

const SETUP = `git clone https://github.com/ryosukemukai23/reflow.git
cd reflow
npm install
npx playwright install chromium
npm run dev`;

interface Options {
  url: string;
  pages: number;
  delay: number;
  links: number;
}

function parseReport(text: string): Report | null {
  const a = text.indexOf("{");
  const b = text.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try {
    const r = JSON.parse(text.slice(a, b + 1)) as Report;
    return Array.isArray(r.findings) ? r : null;
  } catch {
    return null;
  }
}

export default function CheckTool() {
  const { t } = useI18n();
  const [opts, setOpts] = useState<Options>({ url: "", pages: 5, delay: 5, links: 30 });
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

  const linksOk = Number.isInteger(opts.links) && opts.links >= 0 && opts.links <= 100;
  const error = opts.url
    ? (validateClone({ url: opts.url, pages: opts.pages, delay: opts.delay, name: "site" }) ??
      (linksOk ? null : ("check.errLinks" as const)))
    : null;
  const ready = !!opts.url && !error;
  const command = ready
    ? `npm run sitecheck -- ${shellQuote(opts.url)} --pages ${opts.pages} --delay ${opts.delay} --links ${opts.links}`
    : "";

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
        body: JSON.stringify({ cmd: "check", ...opts }),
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
      const parsed = code === "0" || code === "1" ? parseReport(out) : null;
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

  const num = (k: keyof Options) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setOpts({ ...opts, [k]: Number(e.target.value) });

  return (
    <div className="page">
      <p className="sub">{t("check.intro")}</p>
      <div className="panel" style={{ marginTop: 12 }}>
        <Field label={t("check.url")}>
          <input
            value={opts.url}
            placeholder="https://example.com/"
            onChange={(e) => setOpts({ ...opts, url: e.target.value.trim() })}
          />
        </Field>
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label={t("check.pages")}>
            <input type="number" min={1} max={20} value={opts.pages} onChange={num("pages")} />
          </Field>
          <Field label={t("check.delay")}>
            <input type="number" min={3} value={opts.delay} onChange={num("delay")} />
          </Field>
          <Field label={t("check.links")}>
            <input type="number" min={0} max={100} value={opts.links} onChange={num("links")} />
          </Field>
        </div>
        <label className="row" style={{ gap: 8, marginTop: 12 }}>
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            style={{ width: "auto" }}
          />
          {t("check.consent")}
        </label>
        {error && <p className="error">{t(error)}</p>}
      </div>

      {command && <CodeBlock text={command} filename="sitecheck.sh" />}

      <div className="row" style={{ margin: "12px 0" }}>
        {bridge ? (
          <>
            <Button onClick={() => void run()} disabled={!ready || !agreed || running}>
              {t("check.run")}
            </Button>
            <Button variant="ghost" onClick={() => abort.current?.abort()} disabled={!running}>
              {t("check.stop")}
            </Button>
          </>
        ) : (
          <div>
            <p className="sub">{t("check.noBridge.why")}</p>
            <ol className="sub">
              <li>{t("check.noBridge.step1")}</li>
              <li>{t("check.noBridge.step2")}</li>
              <li>{t("check.noBridge.step3")}</li>
            </ol>
            <p className="sub">{t("check.noBridge.devHint")}</p>
          </div>
        )}
      </div>

      {running && <p className="sub">{t("check.running")}</p>}

      {report && (
        <>
          <p style={{ margin: "0 0 8px" }}>
            <b>
              {t("check.summary", { pages: report.pages, links: report.linksChecked })}
            </b>
          </p>
          <div className="stats">
            {SEVERITIES.map((s) => (
              <Stat key={s} value={report.counts[s]} label={t(SEV_KEY[s])} />
            ))}
          </div>
          {report.findings.length === 0 ? (
            <p className="sub">{t("check.none")}</p>
          ) : (
            SEVERITIES.map((s) => {
              const items = report.findings.filter((f) => f.severity === s);
              if (!items.length) return null;
              return (
                <div key={s}>
                  <h2>
                    {t(SEV_KEY[s])} ({items.length})
                  </h2>
                  <div className="list">
                    {items.map((f, i) => (
                      <div key={i}>
                        <b>{t(CODE_KEY[f.code])}</b> <code>{f.url}</code>
                        {f.detail && (
                          <>
                            {" "}
                            <code>{f.detail}</code>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </>
      )}

      {failed && <p className="error">{t("check.failed")}</p>}

      {log && !report && (
        <>
          <h2>{t("check.output")}</h2>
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
        {t("check.setupTitle")}
      </p>
      <CodeBlock text={SETUP} filename="setup.sh" />
    </div>
  );
}
