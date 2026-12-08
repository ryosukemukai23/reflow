import { describe, expect, it } from "vitest";
import { MAX_HISTORY, canRedo, canUndo, initDecisions, reduce, type Action } from "./decisions";

const run = (count: number, actions: Action[]) =>
  actions.reduce(reduce, initDecisions(count));

describe("decisions", () => {
  it("初期状態は全採用で、履歴は空", () => {
    const s = initDecisions(3);
    expect(s.present).toEqual([true, true, true]);
    expect(canUndo(s)).toBe(false);
    expect(canRedo(s)).toBe(false);
  });

  it("toggle で却下・採用が切り替わる", () => {
    expect(run(3, [{ type: "toggle", index: 1 }]).present).toEqual([true, false, true]);
    expect(
      run(3, [
        { type: "toggle", index: 1 },
        { type: "toggle", index: 1 },
      ]).present,
    ).toEqual([true, true, true]);
  });

  it("範囲外の toggle は無視する（履歴も増えない）", () => {
    const s = run(2, [
      { type: "toggle", index: 5 },
      { type: "toggle", index: -1 },
    ]);
    expect(s).toEqual(initDecisions(2));
  });

  it("undo と redo で戻る・進む", () => {
    const a = run(3, [
      { type: "toggle", index: 0 },
      { type: "toggle", index: 2 },
    ]);
    expect(a.present).toEqual([false, true, false]);
    const b = reduce(a, { type: "undo" });
    expect(b.present).toEqual([false, true, true]);
    expect(canRedo(b)).toBe(true);
    const c = reduce(b, { type: "redo" });
    expect(c.present).toEqual([false, true, false]);
    expect(canRedo(c)).toBe(false);
  });

  it("履歴が空のとき undo・redo は何もしない", () => {
    const s = initDecisions(2);
    expect(reduce(s, { type: "undo" })).toBe(s);
    expect(reduce(s, { type: "redo" })).toBe(s);
  });

  it("undo のあとに新しい操作をすると redo は消える", () => {
    const s = run(3, [
      { type: "toggle", index: 0 },
      { type: "undo" },
      { type: "toggle", index: 1 },
    ]);
    expect(s.present).toEqual([true, false, true]);
    expect(canRedo(s)).toBe(false);
  });

  it("値が変わらない setAll は履歴に積まない", () => {
    const s = run(3, [{ type: "setAll", value: true }]);
    expect(canUndo(s)).toBe(false);
    const t = run(3, [
      { type: "setAll", value: false },
      { type: "setAll", value: false },
    ]);
    expect(t.past).toHaveLength(1);
  });

  it("全却下のあとに undo で全採用へ戻る", () => {
    const s = run(2, [{ type: "setAll", value: false }, { type: "undo" }]);
    expect(s.present).toEqual([true, true]);
  });

  it("reset で全採用に戻り、履歴も捨てる", () => {
    const s = run(2, [{ type: "toggle", index: 0 }, { type: "reset", count: 4 }]);
    expect(s).toEqual(initDecisions(4));
  });

  it("履歴は MAX_HISTORY 件までに制限される", () => {
    const actions: Action[] = Array.from({ length: MAX_HISTORY + 20 }, () => ({
      type: "toggle",
      index: 0,
    }));
    expect(run(1, actions).past).toHaveLength(MAX_HISTORY);
  });
});
