import { describe, expect, it, vi } from "vitest";
import {
  RobotsUnavailableError,
  loadSafeRobots,
  parseRobots,
  type SafeRequester,
} from "./robots";

const u = (path: string) => new URL("https://example.com" + path);
const robots = (...lines: string[]) => parseRobots(lines.join("\n"));

describe("parseRobots", () => {
  it("User-agent: * の Disallow を適用する", () => {
    const canVisit = robots("User-agent: *", "Disallow: /private/", "Disallow: /admin");

    expect(canVisit(u("/"))).toBe(true);
    expect(canVisit(u("/private/"))).toBe(false);
    expect(canVisit(u("/private/page"))).toBe(false);
    expect(canVisit(u("/admin"))).toBe(false);
    expect(canVisit(u("/public/"))).toBe(true);
  });

  it("空の Disallow はすべて許可する", () => {
    const canVisit = robots("User-agent: *", "Disallow:");

    expect(canVisit(u("/"))).toBe(true);
    expect(canVisit(u("/private/"))).toBe(true);
  });

  it("別のUser-agentだけに設定されたDisallowは適用しない", () => {
    const canVisit = robots(
      "User-agent: Googlebot",
      "Disallow: /",
      "",
      "User-agent: *",
      "Disallow: /private/",
    );

    expect(canVisit(u("/"))).toBe(true);
    expect(canVisit(u("/private/"))).toBe(false);
  });

  it("コメントと空行を無視する", () => {
    const canVisit = robots("# comment", "User-agent: *", "Disallow: /secret/ # inline comment", "");

    expect(canVisit(u("/secret/"))).toBe(false);
    expect(canVisit(u("/public/"))).toBe(true);
  });

  it("Disallowの前方一致で判定する", () => {
    const canVisit = robots("User-agent: *", "Disallow: /admin");

    expect(canVisit(u("/admin"))).toBe(false);
    expect(canVisit(u("/administrator"))).toBe(false);
    expect(canVisit(u("/public/admin"))).toBe(true);
  });

  it("より長い Allow が Disallow に勝つ", () => {
    const canVisit = robots("User-agent: *", "Disallow: /private/", "Allow: /private/public/");

    expect(canVisit(u("/private/public/page"))).toBe(true);
    expect(canVisit(u("/private/secret"))).toBe(false);
  });

  it("より長い Disallow が Allow に勝つ（書いた順に関係しない）", () => {
    const canVisit = robots("User-agent: *", "Disallow: /docs/internal/", "Allow: /docs/");

    expect(canVisit(u("/docs/guide"))).toBe(true);
    expect(canVisit(u("/docs/internal/x"))).toBe(false);
  });

  it("長さが同じなら Allow を優先する", () => {
    const canVisit = robots("User-agent: *", "Disallow: /page", "Allow: /page");

    expect(canVisit(u("/page"))).toBe(true);
  });

  it("* と末尾の $ に対応する", () => {
    const canVisit = robots("User-agent: *", "Disallow: /*.pdf$", "Disallow: /*?sessionid=");

    expect(canVisit(u("/a/b.pdf"))).toBe(false);
    expect(canVisit(u("/a/b.pdf?x=1"))).toBe(true);
    expect(canVisit(u("/a/b.pdfx"))).toBe(true);
    expect(canVisit(u("/list?sessionid=1"))).toBe(false);
    expect(canVisit(u("/list"))).toBe(true);
  });

  it("クエリを含めて判定する", () => {
    const canVisit = robots("User-agent: *", "Disallow: /search?q=");

    expect(canVisit(u("/search?q=a"))).toBe(false);
    expect(canVisit(u("/search"))).toBe(true);
  });

  it("User-agent: * のグループが複数あればまとめて適用する", () => {
    const canVisit = robots(
      "User-agent: *",
      "Disallow: /a",
      "",
      "User-agent: Bot",
      "Disallow: /",
      "",
      "User-agent: *",
      "Disallow: /b",
    );

    expect(canVisit(u("/a"))).toBe(false);
    expect(canVisit(u("/b"))).toBe(false);
    expect(canVisit(u("/c"))).toBe(true);
  });

  it("複数の User-agent を並べたグループにも適用する", () => {
    const canVisit = robots("User-agent: Bot", "User-agent: *", "Disallow: /x");

    expect(canVisit(u("/x"))).toBe(false);
  });

  it("/robots.txt 自体は常に許可する", () => {
    const canVisit = robots("User-agent: *", "Disallow: /");

    expect(canVisit(u("/robots.txt"))).toBe(true);
    expect(canVisit(u("/"))).toBe(false);
  });
});

describe("loadSafeRobots", () => {
  const response = (status: number, body = "") => ({
    url: "https://example.com/robots.txt",
    status,
    headers: {},
    body,
  });

  it("robots.txtを安全なリクエスターで取得する", async () => {
    const requester = vi
      .fn<SafeRequester>()
      .mockResolvedValue(response(200, "User-agent: *\nDisallow: /private/"));

    const canVisit = await loadSafeRobots(u("/page"), requester);

    expect(requester).toHaveBeenCalledWith(u("/robots.txt"));
    expect(canVisit(u("/private/"))).toBe(false);
    expect(canVisit(u("/public/"))).toBe(true);
  });

  it("robots.txtが404の場合は許可扱いにする", async () => {
    const requester = vi.fn<SafeRequester>().mockResolvedValue(response(404));

    const canVisit = await loadSafeRobots(u("/"), requester);

    expect(canVisit(u("/private/"))).toBe(true);
  });

  it("robots.txtが403の場合も許可扱いにする（4xx）", async () => {
    const requester = vi.fn<SafeRequester>().mockResolvedValue(response(403));

    const canVisit = await loadSafeRobots(u("/"), requester);

    expect(canVisit(u("/private/"))).toBe(true);
  });

  it("robots.txtが5xxの場合は検査を中止する", async () => {
    const requester = vi.fn<SafeRequester>().mockResolvedValue(response(503));

    await expect(loadSafeRobots(u("/"), requester)).rejects.toBeInstanceOf(
      RobotsUnavailableError,
    );
  });

  it("robots.txtの取得に失敗した場合は検査を中止する", async () => {
    const requester = vi
      .fn<SafeRequester>()
      .mockRejectedValue(new Error("network error"));

    await expect(loadSafeRobots(u("/"), requester)).rejects.toThrow(
      "robots.txt を取得できないため検査を中止しました（network error）",
    );
  });
});
