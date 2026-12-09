import type { Dispatch } from "react";
import { Button } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import { canRedo, canUndo, type Action, type Decisions } from "./decisions";
import type { Segment } from "./hunks";

interface Props {
  segments: readonly Segment[];
  decisions: Decisions;
  dispatch: Dispatch<Action>;
}

/** 変更のまとまり（hunk）ごとに採用/却下を選ぶ画面。merge と cleanup で共有する */
export function HunkReview({ segments, decisions, dispatch }: Props) {
  const { t } = useI18n();
  return (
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
      {segments.map((seg) => {
        if (seg.kind !== "hunk") return null;
        const accepted = decisions.present[seg.index] ?? true;
        const label = `${t("merge.hunk")} ${seg.index + 1}`;
        return (
          <div key={seg.index} role="group" aria-label={label} style={{ marginBottom: 16 }}>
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
              {seg.dels.flatMap((u) => u.split("\n")).map((text, i) => (
                <div key={`d${i}`} className="del" style={{ opacity: accepted ? 0.45 : 1 }}>
                  {"- " + (text || t("merge.blankLine"))}
                </div>
              ))}
              {seg.adds.flatMap((u) => u.split("\n")).map((text, i) => (
                <div key={`a${i}`} className="add" style={{ opacity: accepted ? 1 : 0.45 }}>
                  {"+ " + (text || t("merge.blankLine"))}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
}
