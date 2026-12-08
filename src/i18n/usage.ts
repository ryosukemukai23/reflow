import type { Lang } from "./messages";

export const USAGE_BY_LANG: Record<string, Record<Lang, string[]>> = {
  privacy: {
    ja: [
      "AIに貼る前のテキスト（コード、ログ、メール文面など）を、入力欄に貼り付けます。",
      "メール・電話番号・郵便番号・カード番号・IPアドレス・APIキー・JWT・秘密鍵を検出して、一覧に出します。",
      "伏せたくない項目があれば、チェックを外します。",
      "「伏せ字後」のテキストをコピーして、AIに貼ります。同じ値は同じ番号（[EMAIL_1] など）になります。",
      "AIの回答に伏せ字が含まれるときは、下の欄に貼ると元の値に戻せます。",
      "処理はこのブラウザの中だけで行われます。ただし、検出漏れはあり得るので、貼る前に必ず自分の目で確認してください。",
    ],
    en: [
      "Paste the text you are about to give an AI (code, logs, email drafts, etc.) into the input box.",
      "Emails, phone numbers, postal codes, card numbers, IP addresses, API keys, JWTs and private keys are detected and listed.",
      "Uncheck any item you do not want masked.",
      "Copy the masked text and paste it into the AI. The same value always gets the same token (such as [EMAIL_1]).",
      "If the AI's answer contains tokens, paste it into the lower box to restore the original values.",
      "Everything runs inside this browser. Detection can still miss things, so always review the text yourself before pasting.",
    ],
  },
};
