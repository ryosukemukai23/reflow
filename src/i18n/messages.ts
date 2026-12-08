export type Lang = "ja" | "en";

export const ja = {
  "nav.tools": "ツール",
  "theme.light": "ライトモード",
  "theme.dark": "ダークモード",
  "lang.switch": "English",
  "common.loading": "読み込み中…",
  "common.copy": "コピー",
  "common.copied": "コピーしました",
  "common.clear": "クリア",
  "usage.title": "使い方",
  "privacy.badge": "ブラウザ完結",
  "privacy.local": "入力は外部に送信されず、保存もされません。",
  "privacy.input": "AIに貼る前のテキスト",
  "privacy.placeholder": "ここに貼り付けると、メール・電話番号・APIキーなどを検出します",
  "privacy.found": "{n} 件を検出",
  "privacy.none": "検出なし。ただし、問題がないことの保証ではありません。",
  "privacy.review": "検出結果（チェックを外すと、その箇所は伏せません）",
  "privacy.masked": "伏せ字後（AIにはこちらを貼る）",
  "privacy.restoreTitle": "AIの回答を元に戻す",
  "privacy.restoreHint":
    "AIの回答を貼ると、[EMAIL_1] などを元の値に戻します。対応表はこのページを閉じると消えます。",
  "privacy.restoreInput": "AIの回答",
  "privacy.restored": "元に戻した回答",
  "privacy.limit":
    "名前・住所（番地まで）・社名など、形で決まらない情報は検出できません。検出漏れがあり得るので、貼る前に必ず自分の目で確認してください。",
  "kind.privateKey": "秘密鍵",
  "kind.jwt": "JWT",
  "kind.secret": "APIキー・トークン",
  "kind.email": "メール",
  "kind.card": "カード番号",
  "kind.phone": "電話番号",
  "kind.postal": "郵便番号",
  "kind.ip": "IPアドレス",
} as const;

export type MessageKey = keyof typeof ja;

export const en: Record<MessageKey, string> = {
  "nav.tools": "Tools",
  "theme.light": "Light mode",
  "theme.dark": "Dark mode",
  "lang.switch": "日本語",
  "common.loading": "Loading…",
  "common.copy": "Copy",
  "common.copied": "Copied",
  "common.clear": "Clear",
  "usage.title": "How to use",
  "privacy.badge": "Runs in your browser",
  "privacy.local": "Your input is never sent anywhere and is not stored.",
  "privacy.input": "Text before pasting into an AI",
  "privacy.placeholder": "Paste here to detect emails, phone numbers, API keys and more",
  "privacy.found": "{n} found",
  "privacy.none": "Nothing detected. This does not guarantee the text is safe.",
  "privacy.review": "Findings (uncheck an item to keep it unmasked)",
  "privacy.masked": "Masked text (paste this into the AI)",
  "privacy.restoreTitle": "Restore the AI's answer",
  "privacy.restoreHint":
    "Paste the AI's answer to turn tokens like [EMAIL_1] back into the original values. The mapping is lost when you close this page.",
  "privacy.restoreInput": "AI answer",
  "privacy.restored": "Restored answer",
  "privacy.limit":
    "Names, street addresses, company names and other information without a fixed format cannot be detected. Detection can miss things, so always review the text yourself before pasting.",
  "kind.privateKey": "Private key",
  "kind.jwt": "JWT",
  "kind.secret": "API key / token",
  "kind.email": "Email",
  "kind.card": "Card number",
  "kind.phone": "Phone number",
  "kind.postal": "Postal code",
  "kind.ip": "IP address",
};

export const MESSAGES: Record<Lang, Record<MessageKey, string>> = { ja, en };

export function translate(
  lang: Lang,
  key: MessageKey,
  params?: Record<string, string | number>,
): string {
  const template = MESSAGES[lang][key];
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in params ? String(params[name]) : whole,
  );
}
