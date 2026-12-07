import { useMemo, useState } from "react";
import { Button, CodeBlock, Stat } from "@/components/ui";
import { diffLines, diffStats } from "./diff";

export default function MergeTool() {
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
          本番コード
          <textarea
            value={before}
            onChange={(e) => setBefore(e.target.value)}
            style={{ minHeight: 280 }}
          />
        </label>
        <label className="field">
          テストコード
          <textarea
            value={after}
            onChange={(e) => setAfter(e.target.value)}
            style={{ minHeight: 280 }}
          />
        </label>
      </div>
      <div className="row" style={{ margin: "16px 0" }}>
        <Button onClick={() => setCompared({ before, after })} disabled={!before && !after}>
          比較する
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            setBefore("");
            setAfter("");
            setCompared(null);
          }}
        >
          クリア
        </Button>
      </div>
      {compared && (
        <>
          <div className="stats">
            <Stat value={stats.added} label="追加行" />
            <Stat value={stats.removed} label="削除行" />
          </div>
          <h2>変更点</h2>
          <div className="list diff">
            {changes.length ? (
              changes.map((o, i) => (
                <div key={i} className={o.type}>
                  {(o.type === "add" ? "+ " : "- ") + (o.text || "(空行)")}
                </div>
              ))
            ) : (
              <span className="ok">変更点はありません</span>
            )}
          </div>
          <h2>マージ後（テストコードを採用）</h2>
          <CodeBlock text={compared.after} />
        </>
      )}
    </div>
  );
}
