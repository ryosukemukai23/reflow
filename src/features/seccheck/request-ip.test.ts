import { describe, expect, it } from "vitest";
import { isPublicIp } from "./request";

describe("isPublicIp（IPv6 の特殊用途アドレス）", () => {
  it("文書用の 3fff::/20 を拒否する（RFC 9637）", () => {
    expect(isPublicIp("3fff::1")).toBe(false);
    expect(isPublicIp("3fff:fff::1")).toBe(false);
  });

  it("3fff::/20 の外は通常のグローバルアドレスとして扱う", () => {
    expect(isPublicIp("3fff:1000::1")).toBe(true);
  });

  it("主な特殊用途アドレスを拒否し、公開アドレスは許可する", () => {
    for (const address of [
      "::1",
      "fe80::1",
      "fc00::1",
      "::ffff:10.0.0.1",
      "64:ff9b::a00:1",
      "2001:db8::1",
      "2002::1",
    ]) {
      expect(isPublicIp(address)).toBe(false);
    }

    expect(isPublicIp("2606:4700:4700::1111")).toBe(true);
    expect(isPublicIp("8.8.8.8")).toBe(true);
  });
});
