export const ja = {
  "merge.before": "本番コード",
  "merge.after": "テストコード",
  "merge.compare": "比較する",
  "merge.added": "追加行",
  "merge.removed": "削除行",
  "merge.changes": "変更点",
  "merge.blankLine": "(空行)",
  "merge.noChanges": "変更点はありません",
  "merge.merged": "マージ後（テストコードを採用）",
} as const;

export const en: Record<keyof typeof ja, string> = {
  "merge.before": "Production code",
  "merge.after": "Test code",
  "merge.compare": "Compare",
  "merge.added": "Added lines",
  "merge.removed": "Removed lines",
  "merge.changes": "Changes",
  "merge.blankLine": "(blank line)",
  "merge.noChanges": "No changes",
  "merge.merged": "After merge (test code adopted)",
};
