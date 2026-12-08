import { useMemo, useReducer, useState, type KeyboardEvent } from "react";
import { Button, CodeBlock, Stat } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import { canRedo, canUndo, initDecisions, reduce } from "./decisions";
import { diffLines, diffStats } from "./diff";
import { applyDecisions, countHunks, toSegments, type Segment } from "./hunks";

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

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    const key = e.key.toLowerCase();
    if (key === "z") {
      e.preventDefault();
      dispatch(e.shiftKey ? { type: "redo" } : { type: "undo" });
    } else if (key === "y") {
      e.preventDefault();
      dispatch({ type: "redo" });
    }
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
        <div onKeyDown={onKeyDown}>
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
            <>
              <div className="row" style={{ marginBottom: 12 }}>
                <Button
                  small
                  variant="ghost"
                  onClick={() => dispatch({ type: "undo" })}
                  disabled={!canUndo(decisions)}
                >
                  {t("merge.undo")}
                </Button>
                <Button
                  small
                  variant="ghost"
                  onClick={() => dispatch({ type: "redo" })}
                  disabled={!canRedo(decisions)}
                >
                  {t("merge.redo")}
                </Button>
                <Button small variant="ghost" onClick={() => dispatch({ type: "setAll", value: true })}>
                  {t("merge.acceptAll")}
                </Button>
                <Button small variant="ghost" onClick={() => dispatch({ type: "setAll", value: false })}>
                  {t("merge.rejectAll")}
                </Button>
              </div>
              {compared.segments.map((seg) => {
                if (seg.kind !== "hunk") return null;
                const accepted = decisions.present[seg.index] ?? true;
                const label = `${t("merge.hunk")} ${seg.index + 1}`;
                return (
                  <div
                    key={seg.index}
                    role="group"
                    aria-label={label}
                    style={{ marginBottom: 16 }}
                  >
                    <div className="row" style={{ marginBottom: 8 }}>
                      <Button
                        small
                        variant={accepted ? "solid" : "ghost"}
                        aria-pressed={accepted}
                        onClick={() => dispatch({ type: "toggle", index: seg.index })}
                      >
                        {`${label}: ${accepted ? t("merge.accepted") : t("merge.rejected")}`}
                      </Button>
                    </div>
                    <div className="list diff">
                      {seg.dels.map((text, i) => (
                        <div key={`d${i}`} className="del" style={{ opacity: accepted ? 0.45 : 1 }}>
                          {"- " + (text || t("merge.blankLine"))}
                        </div>
                      ))}
                      {seg.adds.map((text, i) => (
                        <div key={`a${i}`} className="add" style={{ opacity: accepted ? 1 : 0.45 }}>
                          {"+ " + (text || t("merge.blankLine"))}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </>
          )}
          <h2>{t("merge.merged")}</h2>
          <CodeBlock text={merged} />
        </div>
      )}
    </div>
  );
}
