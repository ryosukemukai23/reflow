import { useMemo, useState } from "react";
import JSZip from "jszip";
import { Button, CodeBlock, FileButton, Stat, Tabs } from "@/components/ui";
import { downloadBlob } from "@/lib/download";
import {
  analyzeCss,
  analyzeImages,
  analyzeJsFiles,
  extractAttributesFromHtml,
  extractClassesFromHtml,
  extractClassesFromJs,
  splitKeywords,
  type ImageRef,
} from "./analyze";
import { toScssFiles } from "./scss";

interface JsFile {
  name: string;
  content: string;
}
type ResultTab = "css" | "images" | "js" | "scss";
const PRESETS = ["swiper", "slick", "aos", "locomotive", "gsap", "scrollmagic", "is-", "has-"];

function toggleKeyword(text: string, kw: string): string {
  const list = splitKeywords(text);
  return (list.includes(kw) ? list.filter((k) => k !== kw) : [...list, kw]).join("\n");
}

function FileList({ title, items }: { title: string; items: string[] }) {
  return (
    <>
      <h2>
        {title}（{items.length}）
      </h2>
      <div className="list">{items.length ? items.map((i) => <div key={i}>{i}</div>) : "なし"}</div>
    </>
  );
}

export default function CleanupTool() {
  const [html, setHtml] = useState("");
  const [css, setCss] = useState("");
  const [jsFiles, setJsFiles] = useState<JsFile[]>([]);
  const [images, setImages] = useState<ImageRef[]>([]);
  const [keywords, setKeywords] = useState("");
  const [tab, setTab] = useState<ResultTab>("css");
  const [run, setRun] = useState(0);

  const result = useMemo(() => {
    if (!run || !html.trim() || !css.trim()) return null;
    const classes = new Set([
      ...extractClassesFromHtml(html),
      ...extractClassesFromJs(jsFiles.map((f) => f.content)),
    ]);
    const analysis = analyzeCss(css, {
      classes,
      attributes: extractAttributesFromHtml(html),
      whitelist: splitKeywords(keywords),
    });
    return {
      analysis,
      images: analyzeImages(html, analysis.cleanedCss, images),
      js: analyzeJsFiles(html, jsFiles),
      scss: toScssFiles(analysis.cleanedCss),
    };
    // run のカウンタで「分析実行」ボタン押下時のみ再計算する
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);

  const downloadScss = async () => {
    if (!result) return;
    const zip = new JSZip();
    for (const [path, text] of Object.entries(result.scss)) zip.file(`scss/${path}`, text);
    downloadBlob("scss.zip", await zip.generateAsync({ type: "blob" }));
  };

  return (
    <div className="page">
      <div className="grid2">
        <div className="panel">
          <h2>HTML</h2>
          <textarea
            value={html}
            onChange={(e) => setHtml(e.target.value)}
            placeholder="HTMLを貼り付け"
            aria-label="HTML"
          />
          <FileButton
            label="HTMLを開く"
            accept=".html,.htm"
            onFiles={(f) => f[0]?.text().then(setHtml)}
          />
        </div>
        <div className="panel">
          <h2>CSS</h2>
          <textarea
            value={css}
            onChange={(e) => setCss(e.target.value)}
            placeholder="CSSを貼り付け"
            aria-label="CSS"
          />
          <FileButton label="CSSを開く" accept=".css" onFiles={(f) => f[0]?.text().then(setCss)} />
        </div>
      </div>

      <div className="grid2">
        <div className="panel">
          <h2>JavaScript（任意・複数可）</h2>
          <FileButton
            label="JSを選択"
            accept=".js"
            multiple
            onFiles={async (fl) =>
              setJsFiles(
                await Promise.all(
                  [...fl].map(async (f) => ({ name: f.name, content: await f.text() })),
                ),
              )
            }
          />
          <p className="sub">
            {jsFiles.length
              ? `${jsFiles.length}件: ${jsFiles.map((f) => f.name).join(", ")}`
              : "未選択"}
          </p>
          <h2>画像フォルダ（任意）</h2>
          <FileButton
            label="フォルダを選択"
            directory
            onFiles={(fl) =>
              setImages(
                [...fl]
                  .filter((f) => /\.(jpe?g|png|gif|svg|webp)$/i.test(f.name))
                  .map((f) => ({ path: f.webkitRelativePath || f.name, name: f.name })),
              )
            }
          />
          <p className="sub">{images.length ? `画像 ${images.length}件` : "未選択"}</p>
        </div>
        <div className="panel">
          <h2>保護キーワード（削除しないセレクタ）</h2>
          <textarea
            style={{ minHeight: 90 }}
            value={keywords}
            onChange={(e) => setKeywords(e.target.value)}
            placeholder="改行またはカンマ区切り"
            aria-label="保護キーワード"
          />
          <div className="row" style={{ marginTop: 8 }}>
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                className="chip"
                aria-pressed={splitKeywords(keywords).includes(p)}
                onClick={() => setKeywords((k) => toggleKeyword(k, p))}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      <Button onClick={() => setRun((n) => n + 1)} disabled={!html.trim() || !css.trim()}>
        分析実行
      </Button>

      {result && (
        <div style={{ marginTop: 24 }}>
          <div className="stats">
            <Stat value={result.analysis.total} label="ルール総数" />
            <Stat value={result.analysis.unused.length} label="完全に未使用" />
            <Stat value={result.analysis.partial.length} label="一部削除" />
            <Stat value={result.analysis.protectedSelectors.length} label="保護" />
          </div>
          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              ["css", "クリーン後CSS"],
              ["images", "画像"],
              ["js", "JS"],
              ["scss", "SCSS変換"],
            ]}
          />
          {tab === "css" && (
            <>
              <FileList title="未使用セレクタ" items={result.analysis.unused} />
              <FileList
                title="一部削除"
                items={result.analysis.partial.map((p) => `${p.original} → ${p.cleaned}`)}
              />
              <h2>クリーン後CSS</h2>
              <CodeBlock text={result.analysis.cleanedCss} filename="cleaned.css" />
            </>
          )}
          {tab === "images" && (
            <>
              <FileList title="未使用画像" items={result.images.unused.map((i) => i.path)} />
              <FileList
                title="使用中"
                items={result.images.used.map((i) => `${i.path}（${i.usedIn}）`)}
              />
            </>
          )}
          {tab === "js" && (
            <>
              <FileList title="未使用JS" items={result.js.unused.map((f) => f.name)} />
              <FileList title="使用中" items={result.js.used.map((f) => f.name)} />
            </>
          )}
          {tab === "scss" && (
            <>
              <FileList title="生成ファイル" items={Object.keys(result.scss)} />
              <div className="row" style={{ margin: "12px 0" }}>
                <Button onClick={downloadScss}>ZIPで保存</Button>
              </div>
              <CodeBlock text={result.scss["style.scss"] ?? ""} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
