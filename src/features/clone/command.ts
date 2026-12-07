export interface CloneOptions {
  url: string;
  pages: number;
  delay: number;
  name: string;
}

export function validateClone(o: CloneOptions): string | null {
  try {
    if (!/^https?:$/.test(new URL(o.url).protocol)) return "http(s) のURLを入力してください";
  } catch {
    return "URLの形式が正しくありません";
  }
  if (!(o.pages >= 1 && o.pages <= 20)) return "最大ページ数は1〜20";
  if (!(o.delay >= 3 && o.delay <= 600)) return "読込間隔は3〜600秒";
  if (!/^\w[\w-]{0,39}$/.test(o.name)) return "保存名は英数字・_・-のみ（40文字まで）";
  return null;
}

export function shellQuote(s: string): string {
  return "'" + s.replace(/'/g, "'\\''") + "'";
}

export function cloneCommand(o: CloneOptions): string {
  return `npm run clone -- ${shellQuote(o.url)} --pages ${o.pages} --delay ${o.delay} --out clone-out/${o.name}`;
}
