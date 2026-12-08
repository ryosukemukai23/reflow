// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { I18nProvider } from "@/i18n/I18nProvider";
import MergeTool from "./MergeTool";

const BEFORE = "a\nb\nc";
const AFTER = "a\nX\nc\nY";
const REJECTED = "a\nb\nc\nY";

beforeEach(() => {
  localStorage.setItem("reflow.lang", "ja");
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

async function setup() {
  const user = userEvent.setup();
  render(
    <I18nProvider>
      <MergeTool />
    </I18nProvider>,
  );
  const [before, after] = screen.getAllByRole("textbox");
  await user.click(before as HTMLElement);
  await user.paste(BEFORE);
  await user.click(after as HTMLElement);
  await user.paste(AFTER);
  await user.click(screen.getByRole("button", { name: "比較する" }));
  return user;
}

const merged = () => document.querySelector("pre.code")?.textContent;
const button = (name: string | RegExp) => screen.getByRole("button", { name }) as HTMLButtonElement;

describe("MergeTool", () => {
  it("比較すると変更が2つに分かれ、初期は全採用になる", async () => {
    await setup();
    expect(screen.getByRole("group", { name: "変更 1" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "変更 2" })).toBeTruthy();
    expect(screen.getByText("2/2")).toBeTruthy();
    expect(merged()).toBe(AFTER);
  });

  it("履歴が空のとき、元に戻す・やり直すは押せない", async () => {
    await setup();
    expect(button("元に戻す").disabled).toBe(true);
    expect(button("やり直す").disabled).toBe(true);
  });

  it("変更 1 を却下すると、マージ後がその分だけ元に戻る", async () => {
    const user = await setup();
    const toggle = button(/^変更 1: 採用/);
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    await user.click(toggle);
    expect(button(/^変更 1: 却下/).getAttribute("aria-pressed")).toBe("false");
    expect(merged()).toBe(REJECTED);
    expect(screen.getByText("1/2")).toBeTruthy();
  });

  it("元に戻す・やり直すで状態が行き来する", async () => {
    const user = await setup();
    await user.click(button(/^変更 1: 採用/));
    await user.click(button("元に戻す"));
    expect(merged()).toBe(AFTER);
    expect(button("やり直す").disabled).toBe(false);
    await user.click(button("やり直す"));
    expect(merged()).toBe(REJECTED);
  });

  it("Ctrl+Z で元に戻り、Ctrl+Shift+Z でやり直せる", async () => {
    const user = await setup();
    await user.click(button(/^変更 1: 採用/));
    await user.keyboard("{Control>}z{/Control}");
    expect(merged()).toBe(AFTER);
    await user.keyboard("{Control>}{Shift>}z{/Shift}{/Control}");
    expect(merged()).toBe(REJECTED);
  });

  it("すべて却下で本番コードに、すべて採用でテストコードに一致する", async () => {
    const user = await setup();
    await user.click(button("すべて却下"));
    expect(merged()).toBe(BEFORE);
    await user.click(button("すべて採用"));
    expect(merged()).toBe(AFTER);
  });

  it("もう一度比較すると、採用状態と履歴がリセットされる", async () => {
    const user = await setup();
    await user.click(button(/^変更 1: 採用/));
    await user.click(button("比較する"));
    expect(screen.getByText("2/2")).toBeTruthy();
    expect(button("元に戻す").disabled).toBe(true);
    expect(merged()).toBe(AFTER);
  });
});
