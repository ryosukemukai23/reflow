import { describe, expect, it } from "vitest";
import { classify } from "./classify";

const own = ["example.com", "www.example.com", "localhost:3000"];

describe("classify", () => {
  it.each([
    "",
    "   ",
    "#top",
    "mailto:a@example.com",
    "tel:0312345678",
    "data:image/png;base64,AAAA",
    "javascript:void(0)",
    "ftp://example.com/a.zip",
    "http://",
    "<?php echo $url; ?>",
    "{{ url }}",
    "${base}/a.png",
  ])("skip: %s", (v) => {
    expect(classify(v, own)).toBe("skip");
  });

  it.each([
    "https://example.com/a.png",
    "http://www.example.com/a",
    "//example.com/a.png",
    "HTTPS://EXAMPLE.COM/A.PNG",
    "http://localhost:3000/a.png",
  ])("ownAbsolute: %s", (v) => {
    expect(classify(v, own)).toBe("ownAbsolute");
  });

  it.each([
    "https://cdn.example.org/a.js",
    "https://fonts.googleapis.com/css?family=A",
    "//cdn.example.org/a.js",
    "http://localhost:4000/a.png",
  ])("external: %s", (v) => {
    expect(classify(v, own)).toBe("external");
  });

  it.each(["/assets/a.png", "/", "/about/?a=1#x", "  /a.png  "])("rootRelative: %s", (v) => {
    expect(classify(v, own)).toBe("rootRelative");
  });

  it.each(["a.png", "./a.png", "../a.png", "?a=1", "about/index.html"])("relative: %s", (v) => {
    expect(classify(v, own)).toBe("relative");
  });
});
