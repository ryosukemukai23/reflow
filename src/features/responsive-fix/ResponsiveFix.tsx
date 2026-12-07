import { useState } from "react";
import { Button, CodeBlock, FileButton, Tabs } from "@/components/ui";
import { downloadBlob } from "@/lib/download";
import { WIDTHS, applyFix } from "./core";
import { runFix, type FixReport } from "./runner";
import { SAMPLE_HTML } from "./sample";
import { scanHtml } from "./scan";

type CodeTab = "diff" | "css" | "log";
const CODE_TABS = [
  ["diff", "git diff"],
  ["css", "fix.css"],
  ["log", "log"],
] as const;

function Preview({ html, css, width }: { html: string; css: string; width: number }) {
  const scale = Math.min(1, 400 / width);
  const height = 560;
  const frame = (label: string, doc: string) => (
    <div>
      <p className="sub">
        {label} · {width}px
      </p>
      <div className="frame" style={{ width: width * scale, height: height * scale }}>
        <iframe
          title={label}
          sandbox="allow-same-origin"
          srcDoc={doc}
          style={{ width, height, transform: `scale(${scale})` }}
        />
      </div>
    </div>
  );
  return (
    <div className="cmp">
      {frame("Before", html)}
      {frame("After", applyFix(html, css, true))}
    </div>
  );
}

function ResultTable({
  report,
  selected,
  onSelect,
}: {
  report: FixReport;
  selected: number;
  onSelect: (w: number) => void;
}) {
  return (
    <table>
      <thead>
        <tr>
          <th>幅</th>
          <th>横スクロール</th>
          <th>修正前</th>
          <th>修正後</th>
          <th>小文字 / タップ</th>
        </tr>
      </thead>
      <tbody>
        {report.widths.map((w) => {
          const b = report.before[w];
          const a = report.after[w];
          if (!b || !a) return null;
          const cls = (n: number) => (n ? "ng" : "ok");
          return (
            <tr key={w} className={w === selected ? "sel" : ""} onClick={() => onSelect(w)}>
              <td>{w}px</td>
              <td>
                {b.horizontalScroll ? <span className="ng">あり</span> : "なし"} →{" "}
                {a.horizontalScroll ? (
                  <span className="ng">あり</span>
                ) : (
                  <span className="ok">なし</span>
                )}
              </td>
              <td className={cls(b.overflowing.length)}>{b.overflowing.length}</td>
              <td className={cls(a.overflowing.length)}>{a.overflowing.length}</td>
              <td>
                {b.smallText} / {b.smallTargets}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function CodePane({ report, html, tab }: { report: FixReport; html: string; tab: CodeTab }) {
  if (tab === "css") return <CodeBlock text={report.css} filename="fix.css" />;
  if (tab === "log") {
    return (
      <div className="list">
        {[...report.steps].reverse().map((s) => (
          <div key={s.round}>
            fix-{s.round}: 問題 {s.before} → {s.after}
          </div>
        ))}
        <div>init: scan {report.widths.join(" / ")}px</div>
      </div>
    );
  }
  const lines = [
    ...(report.viewportMissing
      ? ['+ <meta name="viewport" content="width=device-width,initial-scale=1">']
      : []),
    ...report.css
      .split("\n")
      .filter(Boolean)
      .map((l) => `+ ${l}`),
  ];
  return (
    <>
      <pre className="code">
        <span className="hunk">{"@@ index.html @@\n"}</span>
        {lines.map((l, i) => (
          <span key={i} className="add">
            {l + "\n"}
          </span>
        ))}
      </pre>
      <div className="row" style={{ marginTop: 12 }}>
        <Button
          small
          variant="ghost"
          onClick={() => downloadBlob("index.fixed.html", applyFix(html, report.css, true))}
        >
          修正済みHTMLを保存
        </Button>
      </div>
    </>
  );
}

export default function ResponsiveFix() {
  const [html, setHtml] = useState(SAMPLE_HTML);
  const [widths, setWidths] = useState<number[]>([...WIDTHS]);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<FixReport | null>(null);
  const [selected, setSelected] = useState(768);
  const [tab, setTab] = useState<CodeTab>("diff");

  const toggle = (w: number) =>
    setWidths((x) => (x.includes(w) ? x.filter((i) => i !== w) : [...x, w]));

  async function run() {
    if (!widths.length || !html.trim()) return;
    setBusy(true);
    try {
      const sorted = [...widths].sort((a, b) => b - a);
      const result = await runFix((css, fix) => scanHtml(html, sorted, css, fix), sorted);
      setReport(result);
      setSelected(result.widths.includes(768) ? 768 : (result.widths[0] ?? 768));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="cols">
      <section className="col">
        <h2>HTML</h2>
        <textarea
          value={html}
          onChange={(e) => setHtml(e.target.value)}
          spellCheck={false}
          aria-label="HTML"
        />
        <div className="row" style={{ marginTop: 8 }}>
          <FileButton
            label="ファイルを開く"
            accept=".html,.htm"
            onFiles={(f) => f[0]?.text().then(setHtml)}
          />
          <Button small variant="ghost" onClick={() => setHtml(SAMPLE_HTML)}>
            サンプル
          </Button>
        </div>
        <p className="sub" style={{ marginTop: 8 }}>
          CSSは&lt;style&gt;内に。外部CSS/JSや実URLはCLI（README参照）で。
        </p>
        <h2>検証する画面幅</h2>
        <div className="row">
          {WIDTHS.map((w) => (
            <button
              key={w}
              type="button"
              className="chip"
              aria-pressed={widths.includes(w)}
              onClick={() => toggle(w)}
            >
              {w}
            </button>
          ))}
        </div>
        <div style={{ marginTop: 22 }}>
          <Button onClick={run} disabled={busy}>
            {busy ? "検証中…" : "検出して修正する"}
          </Button>
        </div>
      </section>

      <section className="col mid">
        {!report ? (
          <p className="empty">HTMLを検証すると、幅ごとの結果と修正前後の比較がここに出ます。</p>
        ) : (
          <>
            <h2>幅ごとの結果(はみ出し件数)</h2>
            <ResultTable report={report} selected={selected} onSelect={setSelected} />
            <h2>修正前後 · {selected}px</h2>
            <Preview html={html} css={report.css} width={selected} />
          </>
        )}
      </section>

      <section className="col">
        {!report ? (
          <p className="empty">生成されたCSSと差分がここに出ます。</p>
        ) : (
          <>
            <Tabs items={CODE_TABS} value={tab} onChange={setTab} />
            <CodePane report={report} html={html} tab={tab} />
          </>
        )}
      </section>
    </div>
  );
}
