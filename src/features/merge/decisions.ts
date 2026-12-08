export const MAX_HISTORY = 100;

export type Decisions = {
  present: boolean[];
  past: boolean[][];
  future: boolean[][];
};

export type Action =
  | { type: "reset"; count: number }
  | { type: "toggle"; index: number }
  | { type: "setAll"; value: boolean }
  | { type: "undo" }
  | { type: "redo" };

export const initDecisions = (count: number): Decisions => ({
  present: Array<boolean>(count).fill(true),
  past: [],
  future: [],
});

const same = (a: readonly boolean[], b: readonly boolean[]) =>
  a.length === b.length && a.every((v, i) => v === b[i]);

/** 値が変わるときだけ履歴に積む。新しい操作をしたら future は捨てる */
function commit(state: Decisions, next: boolean[]): Decisions {
  if (same(state.present, next)) return state;
  return {
    present: next,
    past: [...state.past, state.present].slice(-MAX_HISTORY),
    future: [],
  };
}

export function reduce(state: Decisions, action: Action): Decisions {
  switch (action.type) {
    case "reset":
      return initDecisions(action.count);
    case "toggle": {
      if (action.index < 0 || action.index >= state.present.length) return state;
      const next = state.present.slice();
      next[action.index] = !next[action.index];
      return commit(state, next);
    }
    case "setAll":
      return commit(state, Array<boolean>(state.present.length).fill(action.value));
    case "undo": {
      const prev = state.past[state.past.length - 1];
      if (!prev) return state;
      return {
        present: prev,
        past: state.past.slice(0, -1),
        future: [state.present, ...state.future],
      };
    }
    case "redo": {
      const [next, ...rest] = state.future;
      if (!next) return state;
      return {
        present: next,
        past: [...state.past, state.present].slice(-MAX_HISTORY),
        future: rest,
      };
    }
  }
}

export const canUndo = (s: Decisions) => s.past.length > 0;
export const canRedo = (s: Decisions) => s.future.length > 0;
