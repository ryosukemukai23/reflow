import { useEffect, useMemo, useReducer, useState } from "react";
import JSZip from "jszip";
import { Button, CodeBlock, FileButton, Stat, Tabs } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import { downloadBlob } from "@/lib/download";
import { initDecisions, reduce } from "../merge/decisions";
import { countHunks } from "../merge/hunks";
import { HunkReview } from "../merge/HunkReview";
import { makeHunkKeyHandler } from "../merge/keys";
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
import { applyCssDecisions, buildCssReview } from "./review";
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
  const { t } = useI18n();
  return (
    <>
      <h2>{t("cleanup.listTitle", { title, n: items.length })}</h2>
      <div className="list">
        {items.length ? items.map((i) => <div key={i}>{i}</div>) : t("common.none")}
      </div>
    </>
  );
}

export default function CleanupTool() {
  const { t } = useI18n();
  const [html, setHtml] = useState("");
  const [css, setCss] = useState("");
  const [jsFiles, setJsFiles] = useState<JsFile[]>([]);
  const [images, setImages] = useState<ImageRef[]>([]);
  const [keywords, setKeywords] = useState("");
  const [tab, setTab] = useState<ResultTab>("css");
  const [run, setRun] = useState(0);
  const [decisions, dispatch] = useReducer(reduce, 0, initDecisions);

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
      segments: buildCssReview(css, analysis.cleanedCss),
      html,
      imageRefs: images,
      js: analyzeJsFiles(html, jsFiles),
    };
    // run のカウンタで「分析実行」ボタン押下時のみ再計算する
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);

  useEffect(() => {
    dispatch({ type: "reset", count: result ? countHunks(result.segments) : 0 });
  }, [result]);

  const hunkTotal = result ? countHunks(result.segments) : 0;
  const adopted = decisions.present.filter(Boolean).length;

  // 採用した削除だけを反映した CSS。コードブロック・SCSS・画像の使用判定はこれを使う
  const finalCss = useMemo(
    () => (result ? applyCssDecisions(result.segments, decisions.present) : ""),
    [result, decisions.present],
  );
  const scssFiles: Record<string, string> = useMemo(
    () => (result ? toScssFiles(finalCss) : {}),
    [result, finalCss],
  );
  const imageReport = useMemo(
    () => (result ? analyzeImages(result.html, finalCss, result.imageRefs) : null),
    [result, finalCss],
  );

  const downloadScss = async () => {
    if (!result) return;
    const zip = new JSZip();
    for (const [path, text] of Object.entries(scssFiles)) zip.file(`scss/${path}`, text);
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
            placeholder={t("cleanup.pasteHtml")}
            aria-label="HTML"
          />
          <FileButton
            label={t("cleanup.openHtml")}
            accept=".html,.htm"
            onFiles={(f) => f[0]?.text().then(setHtml)}
          />
        </div>
        <div className="panel">
          <h2>CSS</h2>
          <textarea
            value={css}
            onChange={(e) => setCss(e.target.value)}
            placeholder={t("cleanup.pasteCss")}
            aria-label="CSS"
          />
          <FileButton
            label={t("cleanup.openCss")}
            accept=".css"
            onFiles={(f) => f[0]?.text().then(setCss)}
          />
        </div>
      </div>

      <div className="grid2">
        <div className="panel">
          <h2>{t("cleanup.jsTitle")}</h2>
          <FileButton
            label={t("cleanup.pickJs")}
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
              ? t("cleanup.jsSelected", {
                  n: jsFiles.length,
                  names: jsFiles.map((f) => f.name).join(", "),
                })
              : t("cleanup.unselected")}
          </p>
          <h2>{t("cleanup.imagesTitle")}</h2>
          <FileButton
            label={t("common.chooseFolder")}
            directory
            onFiles={(fl) =>
              setImages(
                [...fl]
                  .filter((f) => /\.(jpe?g|png|gif|svg|webp)$/i.test(f.name))
                  .map((f) => ({ path: f.webkitRelativePath || f.name, name: f.name })),
              )
            }
          />
          <p className="sub">
            {images.length ? t("cleanup.imagesCount", { n: images.length }) : t("cleanup.unselected")}
          </p>
        </div>
        <div className="panel">
          <h2>{t("cleanup.keywordsTitle")}</h2>
          <textarea
            style={{ minHeight: 90 }}
            value={keywords}
            onChange={(e) => setKeywords(e.target.value)}
            placeholder={t("cleanup.keywordsPlaceholder")}
            aria-label={t("cleanup.keywordsLabel")}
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
        {t("cleanup.analyze")}
      </Button>

      {result && imageReport && (
        <div style={{ marginTop: 24 }}>
          <div className="stats">
            <Stat value={result.analysis.total} label={t("cleanup.statTotal")} />
            <Stat value={result.analysis.unused.length} label={t("cleanup.statUnused")} />
            <Stat value={result.analysis.partial.length} label={t("cleanup.statPartial")} />
            <Stat
              value={result.analysis.protectedSelectors.length}
              label={t("cleanup.statProtected")}
            />
            <Stat value={`${adopted}/${hunkTotal}`} label={t("merge.adopted")} />
          </div>
          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              ["css", t("cleanup.tabCss")],
              ["images", t("cleanup.tabImages")],
              ["js", t("cleanup.tabJs")],
              ["scss", t("cleanup.tabScss")],
            ]}
          />
          {tab === "css" && (
            <>
              <FileList title={t("cleanup.unusedSelectors")} items={result.analysis.unused} />
              <FileList
                title={t("cleanup.partial")}
                items={result.analysis.partial.map((p) => `${p.original} → ${p.cleaned}`)}
              />
              <h2>{t("cleanup.reviewTitle")}</h2>
              {hunkTotal === 0 ? (
                <div className="list diff">
                  <span className="ok">{t("cleanup.reviewNone")}</span>
                </div>
              ) : (
                <div onKeyDown={makeHunkKeyHandler(dispatch)}>
                  <HunkReview segments={result.segments} decisions={decisions} dispatch={dispatch} />
                </div>
              )}
              <h2>{t("cleanup.cleanedCss")}</h2>
              <CodeBlock text={finalCss} filename="cleaned.css" />
            </>
          )}
          {tab === "images" && (
            <>
              <FileList
                title={t("cleanup.unusedImages")}
                items={imageReport.unused.map((i) => i.path)}
              />
              <FileList
                title={t("cleanup.inUse")}
                items={imageReport.used.map((i) =>
                  t("cleanup.usedIn", { path: i.path, where: `${i.usedIn}` }),
                )}
              />
            </>
          )}
          {tab === "js" && (
            <>
              <FileList title={t("cleanup.unusedJs")} items={result.js.unused.map((f) => f.name)} />
              <FileList title={t("cleanup.inUse")} items={result.js.used.map((f) => f.name)} />
            </>
          )}
          {tab === "scss" && (
            <>
              <FileList title={t("cleanup.generated")} items={Object.keys(scssFiles)} />
              <div className="row" style={{ margin: "12px 0" }}>
                <Button onClick={downloadScss}>{t("cleanup.saveZip")}</Button>
              </div>
              <CodeBlock text={scssFiles["style.scss"] ?? ""} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
