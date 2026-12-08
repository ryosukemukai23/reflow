import { describe, expect, it } from "vitest";
import { isHttpsUpgrade } from "./request";

const u = (s: string) => new URL(s);

describe("isHttpsUpgrade", () => {
  it("同じホスト名の http から https への切り替えは許可する", () => {
    expect(isHttpsUpgrade(u("http://example.com/a"), u("https://example.com/a"))).toBe(true);
    expect(isHttpsUpgrade(u("http://example.com/"), u("https://example.com/b?x=1"))).toBe(true);
  });

  it("別ホスト（www の有無を含む）は許可しない", () => {
    expect(isHttpsUpgrade(u("http://example.com/"), u("https://www.example.com/"))).toBe(false);
    expect(isHttpsUpgrade(u("http://example.com/"), u("https://other.example/"))).toBe(false);
  });

  it("https から http への切り替えは許可しない", () => {
    expect(isHttpsUpgrade(u("https://example.com/"), u("http://example.com/"))).toBe(false);
  });

  it("標準以外のポートが絡む切り替えは許可しない", () => {
    expect(isHttpsUpgrade(u("http://example.com:8080/"), u("https://example.com/"))).toBe(false);
    expect(isHttpsUpgrade(u("http://example.com/"), u("https://example.com:8443/"))).toBe(false);
  });

  it("http から http（同じオリジン以外）は切り替えとして扱わない", () => {
    expect(isHttpsUpgrade(u("http://example.com/"), u("http://example.com:8080/"))).toBe(false);
  });
});
