import { useMemo, useRef, useState } from "react";
import { Button, FileButton, readText } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";
import { scanTags, type IssueKind } from "./scan";

const KEY: Record<IssueKind, MessageKey> = {
  unclosed: "tagCheck.unclosed",
  stray: "tagCheck.stray",
  misnested: "tagCheck.misnested",
  voidEnd: "tagCheck.voidEnd",
  unterminatedTag: "tagCheck.unterminatedTag",
  unterminatedComment: "tagCheck.unterminatedComment",
};

export default function TagCheckTool() {
  const { t, locale } = useI18n();
  const [text, setText] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);

  const result = useMemo(() => scanTags(text), [text]);

  const jump = (line: number) => {
    const el = area.current;
    if (!el) return;
    const lines = text.split("\n");
    let offset = 0;
    for (let i = 0; i < line - 1; i++) offset += (lines[i] ?? "").length + 1;
    const length = (lines[line - 1] ?? "").length;
    el.focus();
    el.setSelectionRange(offset, offset + length);
    const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || 20;
    el.scrollTop = Math.max(0, (line - 3) * lineHeight);
  };

  const ok = result.issues.length === 0;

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
          {t("tagCheck.badge")}
        </span>
        {t("tagCheck.local")}
      </p>

      <label className="field">
        {t("tagCheck.input")}
        <textarea
          ref={area}
          value={text}
          wrap="off"
          placeholder={t("tagCheck.placeholder")}
          onChange={(e) => setText(e.target.value)}
          style={{ minHeight: 280, fontFamily: "monospace" }}
        />
      </label>
      <div className="row" style={{ margin: "16px 0" }}>
        <FileButton
          label={t("tagCheck.chooseFile")}
          accept=".html,.htm,.xml,.svg,.php,.vue,text/html"
          onFiles={async (files) => {
            const file = files[0];
            if (file) setText(await readText(file));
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
              {ok
                ? t("tagCheck.ok", { n: result.tagCount.toLocaleString(locale) })
                : t("tagCheck.ng", { n: result.issues.length.toLocaleString(locale) })}
            </b>
          </p>
          {!ok && (
            <>
              <h2>{t("tagCheck.list")}</h2>
              <div className="list">
                {result.issues.map((issue, i) => (
                  <div key={i} className="row" style={{ gap: 12 }}>
                    <Button small variant="ghost" onClick={() => jump(issue.line)}>
                      {t("tagCheck.jump", { line: issue.line })}
                    </Button>
                    <span>
                      {t(KEY[issue.kind], {
                        tag: issue.tag,
                        line: issue.line,
                        closer: issue.closer ?? "",
                        endLine: issue.endLine ?? "",
                      })}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
          <p className="sub" style={{ marginTop: 16 }}>
            {t("tagCheck.note")}
          </p>
        </>
      )}
    </div>
  );
}
