import { useMemo, useState } from "react";
import { Button, CodeBlock, FileButton, readText, Tabs } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";
import { COMMENT_LANGS, stripComments, type CommentLang } from "./strip";

const LABEL: Record<CommentLang, MessageKey> = {
  js: "comment.lang.js",
  clike: "comment.lang.clike",
  php: "comment.lang.php",
  python: "comment.lang.python",
  ruby: "comment.lang.ruby",
  html: "comment.lang.html",
  css: "comment.lang.css",
};

const NOTE: Record<CommentLang, MessageKey> = {
  js: "comment.note.js",
  clike: "comment.note.clike",
  php: "comment.note.php",
  python: "comment.note.python",
  ruby: "comment.note.ruby",
  html: "comment.note.html",
  css: "comment.note.css",
};

const EXT: Record<string, CommentLang> = {
  js: "js",
  mjs: "js",
  cjs: "js",
  jsx: "js",
  ts: "js",
  tsx: "js",
  java: "clike",
  c: "clike",
  h: "clike",
  cpp: "clike",
  cc: "clike",
  hpp: "clike",
  cs: "clike",
  php: "php",
  py: "python",
  rb: "ruby",
  html: "html",
  htm: "html",
  css: "css",
};

export default function CommentRemoveTool() {
  const { t, locale } = useI18n();
  const [lang, setLang] = useState<CommentLang>("js");
  const [text, setText] = useState("");

  const result = useMemo(() => stripComments(text, lang), [text, lang]);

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
          {t("comment.badge")}
        </span>
        {t("comment.local")}
      </p>

      <p style={{ margin: "0 0 8px" }}>
        <b>{t("comment.langLabel")}</b>
      </p>
      <Tabs items={COMMENT_LANGS.map((l) => [l, t(LABEL[l])] as const)} value={lang} onChange={setLang} />
      <p className="sub" style={{ margin: "12px 0" }}>
        {t(NOTE[lang])}
      </p>

      <label className="field">
        {t("comment.input")}
        <textarea
          value={text}
          wrap="off"
          placeholder={t("comment.placeholder")}
          onChange={(e) => setText(e.target.value)}
          style={{ minHeight: 240, fontFamily: "monospace" }}
        />
      </label>
      <div className="row" style={{ margin: "16px 0" }}>
        <FileButton
          label={t("comment.chooseFile")}
          accept=".js,.mjs,.cjs,.jsx,.ts,.tsx,.java,.c,.h,.cpp,.cc,.hpp,.cs,.php,.py,.rb,.html,.htm,.css"
          onFiles={async (files) => {
            const file = files[0];
            if (!file) return;
            const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
            const detected = EXT[ext];
            if (detected) setLang(detected);
            setText(await readText(file));
          }}
        />
        <Button variant="ghost" disabled={!text} onClick={() => setText("")}>
          {t("common.clear")}
        </Button>
      </div>

      {text && (
        <>
          <p style={{ margin: "0 0 12px", fontSize: 20 }}>
            <b>
              {result.removed === 0
                ? t("comment.none")
                : t("comment.removed", { n: result.removed.toLocaleString(locale) })}
            </b>
          </p>
          <h2>{t("comment.output")}</h2>
          <CodeBlock text={result.output} />
          <p className="sub" style={{ marginTop: 16 }}>
            {t("comment.note.common")}
          </p>
        </>
      )}
    </div>
  );
}
