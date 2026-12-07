/* 自己完結の関数。ブラウザ(iframe)とPlaywrightの両方でソース文字列として評価される。
   import・外部依存を書かないこと。 */
function inspect(doc, w) {
  const win = doc.defaultView;
  const body = doc.body;
  const selectorOf = (el) => {
    const parts = [];
    let e = el;
    while (e && e.tagName !== "BODY" && parts.length < 4) {
      if (e.id) {
        parts.unshift("#" + CSS.escape(e.id));
        break;
      }
      let s = e.tagName.toLowerCase();
      const cls = [...e.classList]
        .slice(0, 2)
        .map((x) => "." + CSS.escape(x))
        .join("");
      s += cls;
      const siblings = [...e.parentElement.children].filter((x) => x.tagName === e.tagName);
      if (!cls && siblings.length > 1) s += ":nth-of-type(" + (siblings.indexOf(e) + 1) + ")";
      parts.unshift(s);
      e = e.parentElement;
    }
    return parts.join(" > ");
  };

  const out = [];
  body.querySelectorAll("*").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (!r.width) return;
    if (win.getComputedStyle(el).position === "fixed") return;
    if (r.right > w + 1 || r.left < -1) out.push(el);
  });
  const overflowing = out
    .filter((e) => !out.includes(e.parentElement))
    .slice(0, 30)
    .map((e) => {
      const tag = e.tagName.toLowerCase();
      const display = win.getComputedStyle(e).display;
      const kind = /^(img|video|iframe|svg|canvas)$/.test(tag)
        ? "media"
        : tag === "table"
          ? "table"
          : /flex/.test(display)
            ? "flex"
            : "box";
      return { s: selectorOf(e), kind };
    });

  let smallTargets = 0;
  body.querySelectorAll("a,button").forEach((e) => {
    const r = e.getBoundingClientRect();
    if (r.width && r.height < 32) smallTargets++;
  });
  let smallText = 0;
  body.querySelectorAll("*").forEach((e) => {
    const hasText = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (hasText && parseFloat(win.getComputedStyle(e).fontSize) < 12) smallText++;
  });

  return {
    horizontalScroll: doc.documentElement.scrollWidth > w + 1,
    overflowing,
    smallTargets,
    smallText,
    hasViewport: !!doc.querySelector("meta[name=viewport]"),
  };
}
