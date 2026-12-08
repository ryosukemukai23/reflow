import { describe, expect, it } from "vitest";
import {
  countBySeverity,
  dedupeSecFindings,
  exitCode,
  exposureFindings,
  headerFindings,
  htmlFindings,
  isSensitiveExposure,
  type SecFinding,
} from "./rules";

describe("headerFindings", () => {
  it("不足しているセキュリティヘッダーを検出する", () => {
    const findings = headerFindings("https://example.com/", {});

    expect(findings.map((finding) => finding.code)).toEqual([
      "csp-missing",
      "hsts-missing",
      "nosniff-missing",
      "referrer-policy-missing",
      "permissions-policy-missing",
      "frame-protection-missing",
    ]);
  });

  it("必要なヘッダーが揃っていれば指摘しない", () => {
    const findings = headerFindings("https://example.com/", {
      "Content-Security-Policy": "default-src 'self'; frame-ancestors 'self'",
      "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Permissions-Policy": "camera=(), microphone=()",
    });

    expect(findings).toEqual([]);
  });

  it("HTTPではHSTSを検査しない", () => {
    const findings = headerFindings("http://example.com/", {});

    expect(findings.some((finding) => finding.code === "hsts-missing"))
      .toBe(false);
  });

  it("X-Frame-Optionsがあればフレーム保護を検出しない", () => {
    const findings = headerFindings("https://example.com/", {
      "X-Frame-Options": "SAMEORIGIN",
    });

    expect(
      findings.some((finding) => finding.code === "frame-protection-missing"),
    ).toBe(false);
  });
});

describe("htmlFindings", () => {
  it("target blankでnoopenerがないリンクを検出する", () => {
    const findings = htmlFindings(
      "https://example.com/",
      '<a href="https://other.example/" target="_blank">Link</a>',
    );

    expect(findings.map((finding) => finding.code)).toContain(
      "target-blank-noopener",
    );
  });

  it("noopenerまたはnoreferrerがあれば検出しない", () => {
    const html = `
      <a href="/a" target="_blank" rel="noopener">A</a>
      <a href="/b" target="_blank" rel="noreferrer">B</a>
    `;

    const findings = htmlFindings("https://example.com/", html);

    expect(
      findings.some((finding) => finding.code === "target-blank-noopener"),
    ).toBe(false);
  });

  it("外部スクリプトのSRI不足を検出する", () => {
    const html = `
      <script src="https://cdn.example.net/app.js"></script>
      <script src="https://cdn.example.net/secure.js" integrity="sha384-abc"></script>
    `;

    const findings = htmlFindings("https://example.com/", html);

    expect(
      findings.filter((finding) => finding.code === "external-script-no-sri"),
    ).toHaveLength(1);
  });

  it("同一オリジンのスクリプトはSRI検査対象にしない", () => {
    const findings = htmlFindings(
      "https://example.com/",
      '<script src="/assets/app.js"></script>',
    );

    expect(
      findings.some((finding) => finding.code === "external-script-no-sri"),
    ).toBe(false);
  });

  it("console.logを検出する", () => {
    const findings = htmlFindings(
      "https://example.com/",
      "<script>console.log('debug');</script>",
    );

    expect(findings.map((finding) => finding.code)).toContain("console-log");
  });

  it("テスト用URLを検出する", () => {
    const findings = htmlFindings(
      "https://example.com/",
      '<img src="https://staging.example.com/image.png">',
    );

    expect(findings.map((finding) => finding.code)).toContain("test-url");
  });
});

describe("isSensitiveExposure", () => {
  it(".git/HEADの参照情報を検出する", () => {
    expect(
      isSensitiveExposure(
        "/.git/HEAD",
        200,
        "ref: refs/heads/main",
      ),
    ).toBe(true);
  });

  it(".envの環境変数形式を検出する", () => {
    expect(
      isSensitiveExposure(
        "/.env",
        200,
        "APP_KEY=example-secret\nDB_HOST=localhost",
      ),
    ).toBe(true);
  });

  it("wp-config.php.bakのDB設定を検出する", () => {
    const content = `
      define('DB_NAME', 'wordpress');
      define('DB_USER', 'admin');
      define('DB_PASSWORD', 'secret');
    `;

    expect(
      isSensitiveExposure("/wp-config.php.bak", 200, content),
    ).toBe(true);
  });

  it("debug.logのPHPエラーを検出する", () => {
    expect(
      isSensitiveExposure(
        "/debug.log",
        200,
        "PHP Fatal error: Uncaught Error",
      ),
    ).toBe(true);
  });

  it("phpinfoの内容を検出する", () => {
    expect(
      isSensitiveExposure(
        "/phpinfo.php",
        200,
        "<html><body><h1>PHP Version 8.3</h1></body></html>",
      ),
    ).toBe(true);
  });

  it("ステータス200以外は検出しない", () => {
    expect(
      isSensitiveExposure("/.env", 404, "APP_KEY=secret"),
    ).toBe(false);
  });

  it("本文の特徴がなければ検出しない", () => {
    expect(
      isSensitiveExposure("/.env", 200, "<html>Not found</html>"),
    ).toBe(false);

    expect(
      isSensitiveExposure("/.git/HEAD", 200, "Welcome to example.com"),
    ).toBe(false);
  });
});

describe("exposureFindings", () => {
  it("露出が確認できた場合だけerrorを返す", () => {
    const findings = exposureFindings(
      "https://example.com/.env",
      "/.env",
      200,
      "APP_KEY=example-secret",
    );

    expect(findings).toEqual([
      {
        code: "sensitive-file-exposed",
        severity: "error",
        url: "https://example.com/.env",
        detail: "/.env",
      },
    ]);
  });

  it("露出が確認できなければ空配列を返す", () => {
    expect(
      exposureFindings(
        "https://example.com/.env",
        "/.env",
        200,
        "<html>Not found</html>",
      ),
    ).toEqual([]);
  });
});

describe("dedupeSecFindings / countBySeverity / exitCode", () => {
  const finding = (overrides: Partial<SecFinding> = {}): SecFinding => ({
    code: "console-log",
    severity: "warn",
    url: "https://example.com/",
    ...overrides,
  });

  it("同じ指摘をまとめる", () => {
    const findings = [
      finding({ detail: "console.log" }),
      finding({ detail: "console.log" }),
      finding({ detail: "another" }),
    ];

    expect(dedupeSecFindings(findings)).toHaveLength(2);
  });

  it("重大度ごとに件数を集計する", () => {
    const findings = [
      finding({ severity: "error" }),
      finding({ severity: "warn", detail: "warning" }),
      finding({ severity: "info", detail: "info" }),
    ];

    expect(countBySeverity(findings)).toEqual({
      error: 1,
      warn: 1,
      info: 1,
    });
  });

  it("errorがあれば終了コード1を返す", () => {
    expect(exitCode([finding({ severity: "error" })])).toBe(1);
    expect(exitCode([finding({ severity: "warn" })])).toBe(0);
    expect(exitCode([])).toBe(0);
  });
});

describe("出力前のマスキング", () => {
  it("maskUrl はクエリ・フラグメント・認証情報を除く", async () => {
    const { maskUrl } = await import("./rules");

    expect(maskUrl("https://user:pass@example.com/a/b?token=abc#top")).toBe(
      "https://example.com/a/b",
    );
    expect(maskUrl("not a url?token=abc")).toBe("not a url");
  });

  it("target blank の指摘に生のタグや属性を入れない", async () => {
    const { htmlFindings } = await import("./rules");
    const findings = htmlFindings(
      "https://example.com/",
      '<a href="https://other.example/p?token=abc" target="_blank" data-key="secret">x</a>',
    );
    const finding = findings.find((f) => f.code === "target-blank-noopener");

    expect(finding?.detail).toBe("https://other.example/p");
    expect(JSON.stringify(findings)).not.toContain("secret");
    expect(JSON.stringify(findings)).not.toContain("token=abc");
  });

  it("テストURLの detail からクエリを除く", async () => {
    const { htmlFindings } = await import("./rules");
    const findings = htmlFindings(
      "https://example.com/",
      '<img src="https://staging.example.com/a.png?key=secret">',
    );
    const finding = findings.find((f) => f.code === "test-url");

    expect(finding?.detail).toBe("https://staging.example.com/a.png");
  });

  it("sanitizeFindings は URL と URL 形式の detail だけを整える", async () => {
    const { sanitizeFindings } = await import("./rules");
    const result = sanitizeFindings([
      {
        code: "test-url",
        severity: "warn",
        url: "https://example.com/page?session=1",
        detail: "https://staging.example.com/x?key=2",
      },
      {
        code: "csp-missing",
        severity: "warn",
        url: "https://example.com/#frag",
        detail: "Content-Security-Policy",
      },
    ]);

    expect(result).toEqual([
      {
        code: "test-url",
        severity: "warn",
        url: "https://example.com/page",
        detail: "https://staging.example.com/x",
      },
      {
        code: "csp-missing",
        severity: "warn",
        url: "https://example.com/",
        detail: "Content-Security-Policy",
      },
    ]);
  });
});

describe("groupSecFindings", () => {
  it("同じ指摘は1件にまとめて count を付け、違う指摘は残す", async () => {
    const { groupSecFindings } = await import("./rules");
    const a = {
      code: "target-blank-noopener" as const,
      severity: "warn" as const,
      url: "https://example.com/",
      detail: "https://a.example/",
    };
    const result = groupSecFindings([
      a,
      { ...a },
      { ...a, detail: "https://b.example/" },
      { ...a },
    ]);

    expect(result).toHaveLength(2);
    expect(result[0]?.count).toBe(3);
    expect(result[1]?.count).toBeUndefined();
  });

  it("元の配列を書き換えない", async () => {
    const { groupSecFindings } = await import("./rules");
    const a: SecFinding = {
      code: "console-log",
      severity: "info",
      url: "https://example.com/",
    };
    const input: SecFinding[] = [a, { ...a }];

    groupSecFindings(input);

    expect(input[0]?.count).toBeUndefined();
  });
});
