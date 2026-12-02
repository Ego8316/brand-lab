export interface History<T> {
  past: T[];
  present: T;
  future: T[];
  group?: object;
  revision: number;
}
export const startHistory = <T>(present: T): History<T> => ({
  past: [],
  present,
  future: [],
  revision: 0,
});
export const isDirty = <T>(draft: T, saved: T) =>
  JSON.stringify(draft) !== JSON.stringify(saved);
export function editHistory<T>(
  state: History<T>,
  present: T,
  group?: object,
): History<T> {
  if (!isDirty(present, state.present)) return state;
  return {
    ...state,
    present,
    group,
    future: [],
    past:
      group && group === state.group
        ? state.past
        : [...state.past.slice(-99), state.present],
  };
}
export function moveHistory<T>(
  state: History<T>,
  direction: "undo" | "redo",
): History<T> {
  const undo = direction === "undo";
  const source = undo ? state.past : state.future;
  if (!source.length) return state;
  return {
    past: undo ? source.slice(0, -1) : [...state.past, state.present],
    present: source[source.length - 1],
    future: undo ? [...state.future, state.present] : source.slice(0, -1),
    revision: state.revision + 1,
  };
}
