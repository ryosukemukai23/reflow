import { useMemo, useState } from "react";
import { Button, CodeBlock, Stat } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import { diffLines, diffStats } from "./diff";

export default function MergeTool() {
  const { t } = useI18n();
  const [before, setBefore] = useState("");
  const [after, setAfter] = useState("");
  const [compared, setCompared] = useState<{ before: string; after: string } | null>(null);

  const ops = useMemo(
    () => (compared ? diffLines(compared.before, compared.after) : []),
    [compared],
  );
  const stats = diffStats(ops);
  const changes = ops.filter((o) => o.type !== "same");

  return (
    <div className="page">
      <div className="grid2">
        <label className="field">
          {t("merge.before")}
          <textarea
            value={before}
            onChange={(e) => setBefore(e.target.value)}
            style={{ minHeight: 280 }}
          />
        </label>
        <label className="field">
          {t("merge.after")}
          <textarea
            value={after}
            onChange={(e) => setAfter(e.target.value)}
            style={{ minHeight: 280 }}
          />
        </label>
      </div>
      <div className="row" style={{ margin: "16px 0" }}>
        <Button onClick={() => setCompared({ before, after })} disabled={!before && !after}>
          {t("merge.compare")}
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            setBefore("");
            setAfter("");
            setCompared(null);
          }}
        >
          {t("common.clear")}
        </Button>
      </div>
      {compared && (
        <>
          <div className="stats">
            <Stat value={stats.added} label={t("merge.added")} />
            <Stat value={stats.removed} label={t("merge.removed")} />
          </div>
          <h2>{t("merge.changes")}</h2>
          <div className="list diff">
            {changes.length ? (
              changes.map((o, i) => (
                <div key={i} className={o.type}>
                  {(o.type === "add" ? "+ " : "- ") + (o.text || t("merge.blankLine"))}
                </div>
              ))
            ) : (
              <span className="ok">{t("merge.noChanges")}</span>
            )}
          </div>
          <h2>{t("merge.merged")}</h2>
          <CodeBlock text={compared.after} />
        </>
      )}
    </div>
  );
}
