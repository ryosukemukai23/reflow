interface Props {
  steps: string[];
}

export function Usage({ steps }: Props) {
  if (!steps.length) return null;
  return (
    <details open className="panel" style={{ marginBottom: 12 }}>
      <summary>使い方</summary>
      <ol style={{ margin: "8px 0 0", paddingLeft: 20 }}>
        {steps.map((s) => (
          <li key={s} className="sub">
            {s}
          </li>
        ))}
      </ol>
    </details>
  );
}
