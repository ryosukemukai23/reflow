import { useMemo, useReducer, useState } from "react";
import { Button, CodeBlock, Stat } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import { initDecisions, reduce } from "./decisions";
import { diffLines, diffStats } from "./diff";
import { applyDecisions, countHunks, toSegments, type Segment } from "./hunks";
import { HunkReview } from "./HunkReview";
import { makeHunkKeyHandler } from "./keys";

interface Compared {
  segments: Segment[];
  added: number;
  removed: number;
}

export default function MergeTool() {
  const { t } = useI18n();
  const [before, setBefore] = useState("");
  const [after, setAfter] = useState("");
  const [compared, setCompared] = useState<Compared | null>(null);
  const [decisions, dispatch] = useReducer(reduce, 0, initDecisions);

  const merged = useMemo(
    () => (compared ? applyDecisions(compared.segments, decisions.present) : ""),
    [compared, decisions.present],
  );
  const hunkTotal = decisions.present.length;
  const adopted = decisions.present.filter(Boolean).length;

  const compare = () => {
    const ops = diffLines(before, after);
    const segments = toSegments(ops);
    const { added, removed } = diffStats(ops);
    dispatch({ type: "reset", count: countHunks(segments) });
    setCompared({ segments, added, removed });
  };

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
        <Button onClick={compare} disabled={!before && !after}>
          {t("merge.compare")}
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            setBefore("");
            setAfter("");
            setCompared(null);
            dispatch({ type: "reset", count: 0 });
          }}
        >
          {t("common.clear")}
        </Button>
      </div>
      {compared && (
        <div onKeyDown={makeHunkKeyHandler(dispatch)}>
          <div className="stats">
            <Stat value={compared.added} label={t("merge.added")} />
            <Stat value={compared.removed} label={t("merge.removed")} />
            <Stat value={`${adopted}/${hunkTotal}`} label={t("merge.adopted")} />
          </div>
          <h2>{t("merge.changes")}</h2>
          {hunkTotal === 0 ? (
            <div className="list diff">
              <span className="ok">{t("merge.noChanges")}</span>
            </div>
          ) : (
            <HunkReview segments={compared.segments} decisions={decisions} dispatch={dispatch} />
          )}
          <h2>{t("merge.merged")}</h2>
          <CodeBlock text={merged} />
        </div>
      )}
    </div>
  );
}
