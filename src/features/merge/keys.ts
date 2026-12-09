import type { Dispatch, KeyboardEvent } from "react";
import type { Action } from "./decisions";

/** Ctrl/Cmd+Z で元に戻す、Ctrl/Cmd+Shift+Z と Ctrl/Cmd+Y でやり直す */
export function makeHunkKeyHandler(dispatch: Dispatch<Action>) {
  return (e: KeyboardEvent<HTMLElement>) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    const key = e.key.toLowerCase();
    if (key === "z") {
      e.preventDefault();
      dispatch(e.shiftKey ? { type: "redo" } : { type: "undo" });
    } else if (key === "y") {
      e.preventDefault();
      dispatch({ type: "redo" });
    }
  };
}
