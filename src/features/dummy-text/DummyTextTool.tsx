import { useMemo, useState } from "react";
import { Button, CodeBlock, Tabs } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import {
  DEFAULT_DUMMY,
  LIMITS,
  generateDummy,
  type DummyLang,
  type DummyUnit,
} from "./generate";

export default function DummyTextTool() {
  const { t, locale } = useI18n();
  const [lang, setLang] = useState<DummyLang>(DEFAULT_DUMMY.lang);
  const [unit, setUnit] = useState<DummyUnit>(DEFAULT_DUMMY.unit);
  const [amount, setAmount] = useState<number>(DEFAULT_DUMMY.amount);
  const [seed, setSeed] = useState(0);

  const result = useMemo(
    () => generateDummy({ lang, unit, amount }),
    // seed は「作り直す」で結果を変えるために依存に入れている
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang, unit, amount, seed],
  );

  const langs = [
    ["ja", t("dummy.lang.ja")],
    ["en", t("dummy.lang.en")],
  ] as const;
  const units = [
    ["paragraphs", t("dummy.unit.paragraphs")],
    ["sentences", t("dummy.unit.sentences")],
    ["chars", t("dummy.unit.chars")],
  ] as const;

  const { min, max } = LIMITS[unit];
  const shown = Math.min(max, Math.max(min, amount));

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
          {t("dummy.badge")}
        </span>
        {t("dummy.local")}
      </p>

      <p style={{ margin: "0 0 8px" }}>
        <b>{t("dummy.langLabel")}</b>
      </p>
      <Tabs items={langs} value={lang} onChange={setLang} />

      <p style={{ margin: "16px 0 8px" }}>
        <b>{t("dummy.unitLabel")}</b>
      </p>
      <Tabs
        items={units}
        value={unit}
        onChange={(u) => {
          setUnit(u);
          setAmount(u === "chars" ? 200 : DEFAULT_DUMMY.amount);
        }}
      />

      <label className="field" style={{ marginTop: 16 }}>
        {t("dummy.amount", {
          unit: t(`dummy.unit.${unit}`),
          n: shown.toLocaleString(locale),
        })}
        <input
          type="range"
          min={min}
          max={max}
          value={shown}
          onChange={(e) => setAmount(Number(e.target.value))}
        />
      </label>

      <div className="row" style={{ margin: "12px 0" }}>
        <Button variant="ghost" onClick={() => setSeed((n) => n + 1)}>
          {t("dummy.regenerate")}
        </Button>
      </div>

      <p style={{ margin: "0 0 12px", fontSize: 20 }}>
        <b>
          {t("dummy.summary", {
            p: result.paragraphs.toLocaleString(locale),
            s: result.sentences.toLocaleString(locale),
            c: result.chars.toLocaleString(locale),
          })}
        </b>
      </p>
      <h2>{t("dummy.output")}</h2>
      <CodeBlock text={result.text} />
      <p className="sub" style={{ marginTop: 16 }}>
        {t("dummy.note")}
      </p>
    </div>
  );
}
