import { describe, expect, it } from "vitest";
import { mask, restore, scan } from "./scan";

const kinds = (text: string) => scan(text).map((f) => f.kind);
const values = (text: string) => scan(text).map((f) => f.value);

describe("scan", () => {
  it("メールを検出し、画像ファイル名は除外する", () => {
    expect(values("連絡先: taro.yamada@example.co.jp まで")).toEqual(["taro.yamada@example.co.jp"]);
    expect(kinds('<img src="logo@2x.png">')).toEqual([]);
  });

  it("日本の電話番号を検出する", () => {
    expect(values("090-1234-5678")).toEqual(["090-1234-5678"]);
    expect(values("TEL 03-1234-5678")).toEqual(["03-1234-5678"]);
    expect(values("フリーダイヤル 0120-123-456")).toEqual(["0120-123-456"]);
    expect(values("+81 90-1234-5678")).toEqual(["+81 90-1234-5678"]);
  });

  it("日付や短い数字列は電話番号にしない", () => {
    expect(kinds("2026-12-08")).toEqual([]);
    expect(kinds("03-12-2026")).toEqual([]);
  });

  it("郵便番号を検出する", () => {
    expect(values("〒150-0001 東京都")).toEqual(["〒150-0001"]);
    expect(kinds("150-0001")).toEqual(["postal"]);
  });

  it("カードはLuhn検査と先頭番号を通ったものだけ検出する", () => {
    expect(kinds("4111 1111 1111 1111")).toEqual(["card"]);
    expect(kinds("4111 1111 1111 1112")).toEqual([]);
    expect(kinds("1700000000000")).toEqual([]);
  });

  it("IPv4を検出し、ループバックと桁あふれは除外する", () => {
    expect(values("server 192.168.1.10 and 8.8.8.8")).toEqual(["192.168.1.10", "8.8.8.8"]);
    expect(kinds("127.0.0.1")).toEqual([]);
    expect(kinds("999.1.1.1")).toEqual([]);
    expect(kinds("version 1.2.3")).toEqual([]);
  });

  it("JWTを検出する", () => {
    const jwt = "eyJhbGciOiJIUzI1NiJ9" + "." + "eyJzdWIiOiIxMjM0NTY3ODkwIn0" + "." + "abcdefghijklmnop12345";
    expect(kinds("Authorization: Bearer " + jwt)).toEqual(["jwt"]);
  });

  it("APIキーを検出する（テスト用の値は連結で組み立てる）", () => {
    const github = "gh" + "p_" + "a".repeat(36);
    const stripe = "sk_" + "live_" + "b".repeat(24);
    const slack = "xox" + "b-" + "1234567890-abcdefghij";
    expect(kinds(github)).toEqual(["secret"]);
    expect(kinds(stripe)).toEqual(["secret"]);
    expect(kinds(slack)).toEqual(["secret"]);
    expect(kinds("AKIAIOSFODNN7EXAMPLE")).toEqual(["secret"]);
  });

  it("代入形式は値の部分だけを検出する", () => {
    const found = scan('const api_key = "abcd1234efgh5678";');
    expect(found).toHaveLength(1);
    expect(found[0].kind).toBe("secret");
    expect(found[0].value).toBe("abcd1234efgh5678");
  });

  it("秘密鍵ブロックを1件として検出する", () => {
    const key = "-----BEGIN " + "PRIVATE KEY-----\nabc123\ndef456\n-----END " + "PRIVATE KEY-----";
    const found = scan("before\n" + key + "\nafter");
    expect(found).toHaveLength(1);
    expect(found[0].kind).toBe("privateKey");
  });

  it("普通の文章では何も検出しない", () => {
    expect(scan("今日はレスポンシブの修正をして、明日リリースする。")).toEqual([]);
  });
});

describe("mask / restore", () => {
  it("同じ値は同じ番号になる", () => {
    const text = "a@x.com と b@y.com と a@x.com";
    const { output, entries } = mask(text, scan(text));
    expect(output).toBe("[EMAIL_1] と [EMAIL_2] と [EMAIL_1]");
    expect(entries).toHaveLength(2);
  });

  it("種類ごとに番号を振る", () => {
    const text = "a@x.com 090-1234-5678 192.168.1.10";
    const { output } = mask(text, scan(text));
    expect(output).toBe("[EMAIL_1] [PHONE_1] [IP_1]");
  });

  it("選んだ検出だけを伏せられる", () => {
    const text = "a@x.com 090-1234-5678";
    const onlyEmail = scan(text).filter((f) => f.kind === "email");
    expect(mask(text, onlyEmail).output).toBe("[EMAIL_1] 090-1234-5678");
  });

  it("restore で元に戻る", () => {
    const text = "連絡は a@x.com か 090-1234-5678 へ。a@x.com 宛に返信。";
    const { output, entries } = mask(text, scan(text));
    expect(output).not.toContain("a@x.com");
    expect(restore(output, entries)).toBe(text);
  });
});
