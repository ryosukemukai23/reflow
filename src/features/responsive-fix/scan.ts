import { applyFix, loadInspect, type ScanResult } from "./core";
import inspectSrc from "./inspect.page.js?raw";

const inspect = loadInspect(inspectSrc);
const nextFrame = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** 非表示iframe(スクリプト無効)に描画し、幅ごとに計測する */
export async function scanHtml(
  html: string,
  widths: readonly number[],
  css: string,
  fix: boolean,
): Promise<ScanResult> {
  const result: ScanResult = {};
  for (const w of widths) {
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-same-origin");
    frame.style.cssText = `position:fixed;left:-99999px;top:0;border:0;width:${w}px;height:900px`;
    frame.srcdoc = applyFix(html, css, fix);
    document.body.appendChild(frame);
    try {
      await new Promise<void>((resolve) => (frame.onload = () => resolve()));
      await nextFrame(120);
      const doc = frame.contentDocument;
      if (doc) result[w] = inspect(doc, w);
    } finally {
      frame.remove();
    }
  }
  return result;
}
