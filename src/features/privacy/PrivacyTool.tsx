import { useMemo, useState } from "react";
import { Button, Stat } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";
import { KINDS, mask, preview, restore, scan, type Finding, type Kind } from "./scan";

const KIND_KEY: Record<Kind, MessageKey> = {
  privateKey: "kind.privateKey",
  jwt: "kind.jwt",
  secret: "kind.secret",
  email: "kind.email",
  card: "kind.card",
  phone: "kind.phone",
  postal: "kind.postal",
  ip: "kind.ip",
};

const idOf = (f: Finding) => f.start + ":" + f.end;

function Output({ text }: { text: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div>
      <div className="row" style={{ marginBottom: 8 }}>
        <Button small variant="ghost" onClick={copy} disabled={!text}>
          {copied ? t("common.copied") : t("common.copy")}
        </Button>
      </div>
      <pre className="code">{text}</pre>
    </div>
  );
}

export default function PrivacyTool() {
  const { t, locale } = useI18n();
  const [text, setText] = useState("");
  const [reply, setReply] = useState("");
  const [skipped, setSkipped] = useState<Set<string>>(new Set());

  const findings = useMemo(() => scan(text), [text]);
  const chosen = useMemo(
    () => findings.filter((f) => !skipped.has(idOf(f))),
    [findings, skipped],
  );
  const masked = useMemo(() => mask(text, chosen), [text, chosen]);
  const restored = useMemo(() => restore(reply, masked.entries), [reply, masked.entries]);

  const counts = KINDS.map((k) => ({
    kind: k,
    n: findings.filter((f) => f.kind === k).length,
  })).filter((c) => c.n > 0);

  const toggle = (id: string) =>
    setSkipped((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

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
          {t("privacy.badge")}
        </span>
        {t("privacy.local")}
      </p>
      <p className="sub" style={{ marginBottom: 12 }}>
        {t("privacy.limit")}
      </p>

      <label className="field">
        {t("privacy.input")}
        <textarea
          value={text}
          placeholder={t("privacy.placeholder")}
          onChange={(e) => {
            setText(e.target.value);
            setSkipped(new Set());
          }}
          style={{ minHeight: 240 }}
        />
      </label>
      <div className="row" style={{ margin: "16px 0" }}>
        <Button
          variant="ghost"
          disabled={!text && !reply}
          onClick={() => {
            setText("");
            setReply("");
            setSkipped(new Set());
          }}
        >
          {t("common.clear")}
        </Button>
      </div>

      {text && (
        <>
          <p style={{ margin: "0 0 8px" }}>
            <b>{t("privacy.found", { n: findings.length.toLocaleString(locale) })}</b>
          </p>
          <div className="stats">
            {counts.map((c) => (
              <Stat key={c.kind} value={c.n.toLocaleString(locale)} label={t(KIND_KEY[c.kind])} />
            ))}
          </div>

          {findings.length === 0 ? (
            <p className="sub">{t("privacy.none")}</p>
          ) : (
            <>
              <h2>{t("privacy.review")}</h2>
              <div className="list">
                {findings.map((f) => {
                  const id = idOf(f);
                  return (
                    <label key={id} className="row" style={{ gap: 8 }}>
                      <input
                        type="checkbox"
                        checked={!skipped.has(id)}
                        onChange={() => toggle(id)}
                        style={{ width: "auto" }}
                      />
                      <b>{t(KIND_KEY[f.kind])}</b>
                      <code>{preview(f)}</code>
                    </label>
                  );
                })}
              </div>
            </>
          )}

          <h2>{t("privacy.masked")}</h2>
          <Output text={masked.output} />

          {masked.entries.length > 0 && (
            <>
              <h2>{t("privacy.restoreTitle")}</h2>
              <p className="sub" style={{ marginBottom: 8 }}>
                {t("privacy.restoreHint")}
              </p>
              <label className="field">
                {t("privacy.restoreInput")}
                <textarea
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  style={{ minHeight: 160 }}
                />
              </label>
              {reply && (
                <>
                  <h2>{t("privacy.restored")}</h2>
                  <Output text={restored} />
                </>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
