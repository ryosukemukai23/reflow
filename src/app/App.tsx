import { Suspense, useEffect, useState } from "react";
import { TOOLS } from "./tools";
import { useTheme } from "./useTheme";
import { Button } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";

const REPO = "https://github.com/ryosukemukai23/reflow";
const fromHash = () => TOOLS.find((x) => x.id === location.hash.slice(1)) ?? TOOLS[0]!;

export default function App() {
  const [tool, setTool] = useState(fromHash);
  const { theme, toggle } = useTheme();
  const { t, lang, setLang } = useI18n();
  useEffect(() => {
    const onHash = () => setTool(fromHash());
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, []);

  return (
    <div className="shell">
      <nav className="rail" aria-label={t("nav.tools")}>
        <h1>Reflow</h1>
        {TOOLS.map((item) => (
          <a
            key={item.id}
            className="nav"
            href={"#" + item.id}
            aria-current={item.id === tool.id ? "page" : undefined}
          >
            {t(item.labelKey)}
          </a>
        ))}
        <div className="grow" />
        <Button small variant="ghost" onClick={() => setLang(lang === "ja" ? "en" : "ja")}>
          {t("lang.switch")}
        </Button>
        <Button small variant="ghost" onClick={toggle} aria-pressed={theme === "dark"}>
          {theme === "dark" ? t("theme.light") : t("theme.dark")}
        </Button>
        <a href={REPO} target="_blank" rel="noopener noreferrer" className="sub">
          GitHub
        </a>
      </nav>
      <main className="view">
        <Suspense fallback={<p className="page sub">{t("common.loading")}</p>}>
          <tool.Component />
        </Suspense>
      </main>
    </div>
  );
}
