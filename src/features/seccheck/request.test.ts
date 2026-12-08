import { beforeEach, describe, expect, it, vi } from "vitest";
import { isPublicIp, requestSafe, validateHttpUrl } from "./request";

const { mockDnsLookup } = vi.hoisted(() => ({
  mockDnsLookup: vi.fn(),
}));

vi.mock("node:dns/promises", () => ({
  lookup: mockDnsLookup,
}));

beforeEach(() => {
  mockDnsLookup.mockReset();
});

describe("isPublicIp", () => {
  it.each([
    "8.8.8.8",
    "1.1.1.1",
    "93.184.216.34",
    "2606:4700:4700::1111",
    "2001:4860:4860::8888",
  ])("公開IP %s を許可する", (address) => {
    expect(isPublicIp(address)).toBe(true);
  });

  it.each([
    "0.0.0.0",
    "10.0.0.1",
    "100.64.0.1",
    "127.0.0.1",
    "169.254.1.1",
    "172.16.0.1",
    "192.0.2.1",
    "192.168.1.1",
    "198.18.0.1",
    "198.51.100.1",
    "203.0.113.1",
    "224.0.0.1",
    "240.0.0.1",
    "::",
    "::1",
    "fc00::1",
    "fe80::1",
    "ff02::1",
    "2001:db8::1",
    "2001:10::1",
    "2001:2::1",
    "2001::1",
    "2002::1",
    "::ffff:127.0.0.1",
  ])("非公開・予約済みIP %s を拒否する", (address) => {
    expect(isPublicIp(address)).toBe(false);
  });

  it("IPv4拒否範囲の境界を正しく判定する", () => {
    expect(isPublicIp("9.255.255.255")).toBe(true);
    expect(isPublicIp("10.0.0.0")).toBe(false);
    expect(isPublicIp("10.255.255.255")).toBe(false);
    expect(isPublicIp("11.0.0.0")).toBe(true);

    expect(isPublicIp("172.15.255.255")).toBe(true);
    expect(isPublicIp("172.16.0.0")).toBe(false);
    expect(isPublicIp("172.31.255.255")).toBe(false);
    expect(isPublicIp("172.32.0.0")).toBe(true);

    expect(isPublicIp("192.167.255.255")).toBe(true);
    expect(isPublicIp("192.168.0.0")).toBe(false);
    expect(isPublicIp("192.168.255.255")).toBe(false);
    expect(isPublicIp("192.169.0.0")).toBe(true);
  });

  it("IPv6 2001::/23 の境界を正しく判定する", () => {
    expect(isPublicIp("2000:ffff:ffff:ffff::1")).toBe(true);

    expect(isPublicIp("2001::1")).toBe(false);
    expect(isPublicIp("2001:1ff::1")).toBe(false);

    expect(isPublicIp("2001:200::1")).toBe(true);
    expect(isPublicIp("2002::1")).toBe(false);
    expect(isPublicIp("2003::1")).toBe(true);
  });

  it("IPv6ドキュメント用アドレスを拒否する", () => {
    expect(isPublicIp("2001:db8::1")).toBe(false);
    expect(isPublicIp("2001:db8:ffff:ffff::1")).toBe(false);
  });

  it("IPv6のグローバルユニキャスト範囲外を拒否する", () => {
    expect(isPublicIp("100::1")).toBe(false);
    expect(isPublicIp("1fff::1")).toBe(false);
    expect(isPublicIp("4000::1")).toBe(false);
    expect(isPublicIp("ffff::1")).toBe(false);
  });

  it("不正なIPアドレスを拒否する", () => {
    expect(isPublicIp("not-an-ip")).toBe(false);
    expect(isPublicIp("999.999.999.999")).toBe(false);
    expect(isPublicIp("2001:::1")).toBe(false);
    expect(isPublicIp("fe80::1%en0")).toBe(false);
  });
});

describe("validateHttpUrl", () => {
  it("HTTP URLを受け付ける", () => {
    expect(validateHttpUrl("http://example.com").href).toBe(
      "http://example.com/",
    );
  });

  it("HTTPS URLを受け付ける", () => {
    expect(validateHttpUrl("https://example.com").href).toBe(
      "https://example.com/",
    );
  });

  it("URLのフラグメントを除去する", () => {
    expect(validateHttpUrl("https://example.com/path#section").hash).toBe("");
  });

  it("URLオブジェクトを受け付ける", () => {
    expect(
      validateHttpUrl(new URL("https://example.com/path")).href,
    ).toBe("https://example.com/path");
  });

  it("URLオブジェクトのフラグメントも除去する", () => {
    expect(
      validateHttpUrl(new URL("https://example.com/path#section")).hash,
    ).toBe("");
  });

  it.each([
    "file:///etc/passwd",
    "ftp://example.com",
    "javascript:alert(1)",
    "http://user:password@example.com",
    "https://user@example.com",
  ])("不許可のURL %s を拒否する", (url) => {
    expect(() => validateHttpUrl(url)).toThrow();
  });

  it("不正なURLを拒否する", () => {
    expect(() => validateHttpUrl("not a url")).toThrow();
  });
});

describe("requestSafe", () => {
  describe("通信オプションの検証", () => {
    it.each([
      { timeoutMs: 0 },
      { timeoutMs: -1 },
      { timeoutMs: 1.5 },
      { timeoutMs: Number.NaN },
      { timeoutMs: Number.POSITIVE_INFINITY },
      { timeoutMs: 2_147_483_648 },
    ])("不正なtimeoutMsを拒否する: $timeoutMs", async (options) => {
      await expect(
        requestSafe("https://example.com", options),
      ).rejects.toThrow("通信オプションの値が不正です。");
    });

    it.each([
      { maxBytes: 0 },
      { maxBytes: -1 },
      { maxBytes: 1.5 },
      { maxBytes: Number.NaN },
      { maxBytes: Number.POSITIVE_INFINITY },
      { maxBytes: 10_000_001 },
    ])("不正なmaxBytesを拒否する: $maxBytes", async (options) => {
      await expect(
        requestSafe("https://example.com", options),
      ).rejects.toThrow("通信オプションの値が不正です。");
    });

    it.each([
      { maxRedirects: -1 },
      { maxRedirects: 1.5 },
      { maxRedirects: Number.NaN },
      { maxRedirects: Number.POSITIVE_INFINITY },
      { maxRedirects: 11 },
    ])(
      "不正なmaxRedirectsを拒否する: $maxRedirects",
      async (options) => {
        await expect(
          requestSafe("https://example.com", options),
        ).rejects.toThrow("通信オプションの値が不正です。");
      },
    );

    it("上限値の通信オプションを受け付ける", async () => {
      mockDnsLookup.mockImplementation(
        () => new Promise(() => {}),
      );

      vi.useFakeTimers();

      try {
        const result = requestSafe("https://example.com", {
          timeoutMs: 2_147_483_647,
          maxBytes: 10_000_000,
          maxRedirects: 10,
        });

        const assertion = expect(result).rejects.toThrow(
          "通信全体がタイムアウトしました。",
        );

        await vi.advanceTimersByTimeAsync(2_147_483_647);

        await assertion;
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe("DNS解決", () => {
    it("DNS解決に失敗した場合はエラーにする", async () => {
      mockDnsLookup.mockRejectedValue(new Error("DNS error"));

      await expect(
        requestSafe("https://example.com"),
      ).rejects.toThrow(
        "ホスト名をDNS解決できませんでした。",
      );
    });

    it("DNS応答が空の場合はエラーにする", async () => {
      mockDnsLookup.mockResolvedValue([]);

      await expect(
        requestSafe("https://example.com"),
      ).rejects.toThrow(
        "DNSからIPアドレスを取得できませんでした。",
      );
    });

    it("DNS応答にプライベートIPが含まれる場合は拒否する", async () => {
      mockDnsLookup.mockResolvedValue([
        {
          address: "8.8.8.8",
          family: 4,
        },
        {
          address: "127.0.0.1",
          family: 4,
        },
      ]);

      await expect(
        requestSafe("https://example.com"),
      ).rejects.toThrow(
        "DNS応答にプライベートまたは予約済みIPアドレスが含まれています。",
      );
    });

    it("DNS解決がタイムアウトした場合は通信を中止する", async () => {
      mockDnsLookup.mockImplementation(
        () => new Promise(() => {}),
      );

      vi.useFakeTimers();

      try {
        const result = requestSafe("https://example.com", {
          timeoutMs: 50,
        });

        const assertion = expect(result).rejects.toThrow(
          "通信全体がタイムアウトしました。",
        );

        await vi.advanceTimersByTimeAsync(50);

        await assertion;

        expect(mockDnsLookup).toHaveBeenCalledTimes(1);
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe("IPアドレスへの直接接続", () => {
    it("プライベートIPへの直接接続を拒否する", async () => {
      await expect(
        requestSafe("http://127.0.0.1"),
      ).rejects.toThrow(
        "プライベートまたは予約済みIPアドレスへの接続は許可されていません。",
      );

      expect(mockDnsLookup).not.toHaveBeenCalled();
    });

    it("予約済みIPv6への直接接続を拒否する", async () => {
      await expect(
        requestSafe("http://[2001:db8::1]"),
      ).rejects.toThrow(
        "プライベートまたは予約済みIPアドレスへの接続は許可されていません。",
      );

      expect(mockDnsLookup).not.toHaveBeenCalled();
    });
  });
});
