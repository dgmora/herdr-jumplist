export const DWELL_MS = 500;
export const MAX = 100;

export function create() {
  return { list: [], index: -1 };
}

export function visit(state, pane, now) {
  if (!pane) return false;
  const current = state.list[state.index];
  if (current?.pane === pane) return false;

  const passedThrough =
    current &&
    state.index === state.list.length - 1 &&
    now - current.at < DWELL_MS;
  state.list.length = passedThrough ? state.index : state.index + 1;

  if (state.list.at(-1)?.pane !== pane) state.list.push({ pane, at: now });
  if (state.list.length > MAX) state.list.shift();
  state.index = state.list.length - 1;
  return true;
}

export function step(state, delta, alive) {
  const from = state.list[state.index]?.pane;
  for (
    let i = state.index + delta;
    i >= 0 && i < state.list.length;
    i += delta
  ) {
    const { pane } = state.list[i];
    if (pane === from || !alive.has(pane)) continue;
    state.index = i;
    return state.list[i].pane;
  }
  return null;
}
