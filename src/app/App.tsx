import { Suspense, useEffect, useState } from "react";
import { TOOLS } from "./tools";
import { useTheme } from "./useTheme";
import { Button } from "@/components/ui";

const REPO = "https://github.com/your-name/reflow"; // ← 自分のURLに変更
const fromHash = () => TOOLS.find((t) => t.id === location.hash.slice(1)) ?? TOOLS[0]!;

export default function App() {
  const [tool, setTool] = useState(fromHash);
  const { theme, toggle } = useTheme();
  useEffect(() => {
    const onHash = () => setTool(fromHash());
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, []);

  return (
    <div className="shell">
      <nav className="rail" aria-label="ツール">
        <h1>Reflow</h1>
        {TOOLS.map((t) => (
          <a
            key={t.id}
            className="nav"
            href={`#${t.id}`}
            aria-current={t.id === tool.id ? "page" : undefined}
          >
            {t.label}
          </a>
        ))}
        <div className="grow" />
        <Button small variant="ghost" onClick={toggle} aria-pressed={theme === "dark"}>
          {theme === "dark" ? "ライトモード" : "ダークモード"}
        </Button>
        <a href={REPO} target="_blank" rel="noopener noreferrer" className="sub">
          GitHub
        </a>
      </nav>
      <main className="view">
        <Suspense fallback={<p className="page sub">読み込み中…</p>}>
          <tool.Component />
        </Suspense>
      </main>
    </div>
  );
}
