import { useEffect, useRef, useState } from "react";
import { CodeBlock, Field } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import { downloadBlob } from "@/lib/download";
import { cloneCommand, validateClone, type CloneOptions } from "./command";

const SETUP = `git clone https://github.com/ryosukemukai23/reflow.git
cd reflow
npm install
npx playwright install chromium
npm run dev`;

export default function CloneTool() {
  const { t } = useI18n();
  const [opts, setOpts] = useState<CloneOptions>({ url: "", pages: 1, delay: 5, name: "site" });
  const [bridge, setBridge] = useState(false);
  const [log, setLog] = useState("");
  const [running, setRunning] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const [saved, setSaved] = useState("");

  useEffect(() => {
    fetch("/__reflow/ping", { headers: { "x-reflow": "1" } })
      .then((r) => (r.ok ? r.text() : ""))
      .then((text) => setBridge(text === "reflow-bridge"))
      .catch(() => setBridge(false));
  }, []);

  const error = opts.url ? validateClone(opts) : null;
  const command = opts.url && !error ? cloneCommand(opts) : "";

  async function run() {
    const ctrl = new AbortController();
    const name = opts.name;
    let out = "";
    abort.current = ctrl;
    setLog("");
    setSaved("");
    setRunning(true);
    try {
      const res = await fetch("/__reflow/run", {
        method: "POST",
        headers: { "content-type": "application/json", "x-reflow": "1" },
        body: JSON.stringify({ cmd: "clone", ...opts }),
        signal: ctrl.signal,
      });
      if (!res.body) throw new Error(t("clone.noStream"));
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) {
          if (out.includes("[exit 0]")) setSaved(name);
          break;
        }
        const chunk = dec.decode(value, { stream: true });
        out += chunk;
        setLog((l) => l + chunk);
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setLog((l) => l + "\n[error] " + (e as Error).message);
    } finally {
      setRunning(false);
    }
  }

  async function downloadZip() {
    try {
      const res = await fetch("/__reflow/zip?name=" + encodeURIComponent(saved), {
        headers: { "x-reflow": "1" },
      });
      if (!res.ok) throw new Error(await res.text());
      downloadBlob(saved + ".zip", await res.blob());
    } catch (e) {
      setLog((l) => l + "\n[error] " + (e as Error).message);
    }
  }

  return (
    <div className="page">
      <p className="sub">{t("clone.intro")}</p>
      <div className="panel" style={{ marginTop: 12 }}>
        <Field label={t("clone.url")}>
          <input
            value={opts.url}
            placeholder="https://example.com/"
            onChange={(e) => setOpts({ ...opts, url: e.target.value.trim() })}
          />
        </Field>
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label={t("clone.pages")}>
            <input
              type="number"
              min={1}
              max={20}
              value={opts.pages}
              onChange={(e) => setOpts({ ...opts, pages: Number(e.target.value) })}
            />
          </Field>
          <Field label={t("clone.delay")}>
            <input
              type="number"
              min={3}
              value={opts.delay}
              onChange={(e) => setOpts({ ...opts, delay: Number(e.target.value) })}
            />
          </Field>
        </div>
        <Field label={t("clone.name")}>
          <input
            value={opts.name}
            onChange={(e) => setOpts({ ...opts, name: e.target.value.trim() })}
          />
        </Field>
        {error && <p className="error">{t(error)}</p>}
      </div>

      {command && <CodeBlock text={command} filename="clone.sh" />}

      <div className="row" style={{ margin: "12px 0" }}>
        {bridge ? (
          <>
            <button type="button" disabled={!command || running} onClick={() => void run()}>
              {t("clone.run")}
            </button>
            <button type="button" disabled={!running} onClick={() => abort.current?.abort()}>
              {t("clone.stop")}
            </button>
            <button type="button" disabled={!saved || running} onClick={() => void downloadZip()}>
              {t("common.downloadZip")}
            </button>
          </>
        ) : (
          <div>
            <p className="sub">{t("clone.noBridge.why")}</p>
            <ol className="sub">
              <li>{t("clone.noBridge.step1")}</li>
              <li>{t("clone.noBridge.step2")}</li>
              <li>{t("clone.noBridge.step3")}</li>
            </ol>
            <p className="sub">{t("clone.noBridge.devHint")}</p>
          </div>
        )}
      </div>

      {log && (
        <pre
          style={{
            background: "#000",
            color: "#fff",
            padding: 12,
            minHeight: 160,
            maxHeight: 360,
            overflow: "auto",
            whiteSpace: "pre-wrap",
          }}
        >
          {log}
        </pre>
      )}

      <p className="sub" style={{ marginTop: 16 }}>
        {t("clone.setupTitle")}
      </p>
      <CodeBlock text={SETUP} filename="setup.sh" />
    </div>
  );
}
