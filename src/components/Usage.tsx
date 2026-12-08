import { USAGE } from "@/app/usage";
import { USAGE_BY_LANG } from "@/i18n/usage";
import { useI18n } from "@/i18n/I18nProvider";

export function Usage({ id }: { id: string }) {
  const { lang, t } = useI18n();
  const steps = USAGE_BY_LANG[id]?.[lang] ?? USAGE[id] ?? [];
  if (!steps.length) return null;
  return (
    <details open className="panel" style={{ marginBottom: 12 }}>
      <summary>{t("usage.title")}</summary>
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
