import { useMemo, useState } from "react";
import { Button, CodeBlock, Tabs } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import type { MessageKey } from "@/i18n/messages";
import { decodeBase64, encodeBase64 } from "./base64";
import {
  DEFAULT_OPTIONS,
  MAX_LENGTH,
  MIN_LENGTH,
  activeSets,
  entropyBits,
  generatePassword,
  strengthOf,
  type PasswordOptions,
  type Strength,
} from "./password";

type Section = "password" | "base64";
type Mode = "encode" | "decode";
type ToggleKey = "lower" | "upper" | "digits" | "symbols" | "noLookalike";

const TYPES: readonly (readonly [ToggleKey, MessageKey])[] = [
  ["lower", "pwb.lower"],
  ["upper", "pwb.upper"],
  ["digits", "pwb.digits"],
  ["symbols", "pwb.symbols"],
  ["noLookalike", "pwb.noLookalike"],
];

const STRENGTH_KEY: Record<Strength, MessageKey> = {
  weak: "pwb.strength.weak",
  fair: "pwb.strength.fair",
  strong: "pwb.strength.strong",
  veryStrong: "pwb.strength.veryStrong",
};

function PasswordPanel() {
  const { t, locale } = useI18n();
  const [opts, setOpts] = useState<PasswordOptions>(DEFAULT_OPTIONS);
  const [password, setPassword] = useState(() => generatePassword(DEFAULT_OPTIONS));

  const apply = (next: PasswordOptions) => {
    setOpts(next);
    setPassword(generatePassword(next));
  };

  const hasType = activeSets(opts).length > 0;
  const bits = entropyBits(opts);

  return (
    <div>
      <label className="field">
        {t("pwb.length", { n: opts.length })}
        <input
          type="range"
          min={MIN_LENGTH}
          max={MAX_LENGTH}
          value={opts.length}
          onChange={(e) => apply({ ...opts, length: Number(e.target.value) })}
        />
      </label>

      <div className="list" style={{ margin: "12px 0" }}>
        {TYPES.map(([key, label]) => (
          <label key={key} className="row" style={{ gap: 8 }}>
            <input
              type="checkbox"
              checked={opts[key]}
              onChange={(e) => apply({ ...opts, [key]: e.target.checked })}
              style={{ width: "auto" }}
            />
            {t(label)}
          </label>
        ))}
      </div>

      {hasType ? (
        <>
          <h2>{t("pwb.result")}</h2>
          <CodeBlock text={password} />
          <div className="row" style={{ margin: "12px 0" }}>
            <Button variant="ghost" onClick={() => setPassword(generatePassword(opts))}>
              {t("pwb.regenerate")}
            </Button>
          </div>
          <p style={{ margin: "0 0 12px", fontSize: 20 }}>
            <b>
              {t("pwb.strength", {
                label: t(STRENGTH_KEY[strengthOf(bits)]),
                bits: bits.toLocaleString(locale),
              })}
            </b>
          </p>
        </>
      ) : (
        <p style={{ fontSize: 20 }}>
          <b>{t("pwb.noType")}</b>
        </p>
      )}
      <p className="sub">{t("pwb.passwordNote")}</p>
    </div>
  );
}

function Base64Panel() {
  const { t } = useI18n();
  const [mode, setMode] = useState<Mode>("encode");
  const [text, setText] = useState("");
  const [urlSafe, setUrlSafe] = useState(false);

  const result = useMemo(
    () =>
      mode === "encode"
        ? ({ ok: true, text: encodeBase64(text, urlSafe) } as const)
        : decodeBase64(text),
    [mode, text, urlSafe],
  );

  const modes = [
    ["encode", t("pwb.mode.encode")],
    ["decode", t("pwb.mode.decode")],
  ] as const;

  return (
    <div>
      <Tabs items={modes} value={mode} onChange={setMode} />

      <label className="field" style={{ marginTop: 12 }}>
        {t(mode === "encode" ? "pwb.input.encode" : "pwb.input.decode")}
        <textarea
          value={text}
          placeholder={t(mode === "encode" ? "pwb.placeholder.encode" : "pwb.placeholder.decode")}
          onChange={(e) => setText(e.target.value)}
          style={{ minHeight: 180, fontFamily: "monospace" }}
        />
      </label>

      {mode === "encode" && (
        <label className="row" style={{ gap: 8, margin: "12px 0" }}>
          <input
            type="checkbox"
            checked={urlSafe}
            onChange={(e) => setUrlSafe(e.target.checked)}
            style={{ width: "auto" }}
          />
          {t("pwb.urlSafe")}
        </label>
      )}

      <div className="row" style={{ margin: "12px 0" }}>
        <Button variant="ghost" disabled={!text} onClick={() => setText("")}>
          {t("common.clear")}
        </Button>
        <Button
          variant="ghost"
          disabled={!result.ok || result.text === ""}
          onClick={() => {
            if (!result.ok) return;
            setText(result.text);
            setMode(mode === "encode" ? "decode" : "encode");
          }}
        >
          {t("pwb.swap")}
        </Button>
      </div>

      {text && (
        <>
          <h2>{t("pwb.output")}</h2>
          {result.ok ? (
            <CodeBlock text={result.text} />
          ) : (
            <p style={{ fontSize: 20 }}>
              <b>{t(result.error === "invalid" ? "pwb.error.invalid" : "pwb.error.notText")}</b>
            </p>
          )}
        </>
      )}
      <p className="sub" style={{ marginTop: 16 }}>
        {t("pwb.base64Note")}
      </p>
    </div>
  );
}

export default function PasswordBase64Tool() {
  const { t } = useI18n();
  const [section, setSection] = useState<Section>("password");

  const sections = [
    ["password", t("pwb.tab.password")],
    ["base64", t("pwb.tab.base64")],
  ] as const;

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
          {t("pwb.badge")}
        </span>
        {t("pwb.local")}
      </p>
      <Tabs items={sections} value={section} onChange={setSection} />
      <div style={{ marginTop: 16 }}>
        {section === "password" ? <PasswordPanel /> : <Base64Panel />}
      </div>
    </div>
  );
}
