import { countIssues, generateCss, lacksViewport, type ScanResult } from "./core";

/** 環境(iframe / Playwright)ごとの計測を差し込む */
export type Scanner = (css: string, fix: boolean) => Promise<ScanResult>;

export interface FixStep {
  round: number;
  before: number;
  after: number;
}
export interface FixReport {
  widths: number[];
  before: ScanResult;
  after: ScanResult;
  css: string;
  steps: FixStep[];
  viewportMissing: boolean;
}

export async function runFix(
  scan: Scanner,
  widths: readonly number[],
  maxRounds = 3,
): Promise<FixReport> {
  const ws = [...widths].sort((a, b) => b - a);
  const before = await scan("", false);
  const viewportMissing = lacksViewport(before);
  let css = "";
  let current = before;
  const steps: FixStep[] = [];

  for (let round = 1; round <= maxRounds; round++) {
    const add = generateCss(current, ws, round === 1);
    if (round > 1 && !add.trim()) break;
    if (round === 1 && countIssues(before) === 0 && !viewportMissing) break;
    css += add;
    const next = await scan(css, true);
    steps.push({ round, before: countIssues(current), after: countIssues(next) });
    current = next;
    if (countIssues(current) === 0) break;
  }
  return { widths: ws, before, after: current, css, steps, viewportMissing };
}
