export const DWELL_MS = 500;
export const MAX = 100;

const ALERT_RANK = { blocked: 2, done: 1 };

export function alert(agents) {
  const rank = (agent) => (agent.focused ? 0 : (ALERT_RANK[agent.status] ?? 0));
  const best = agents
    .filter(rank)
    .sort((a, b) => rank(b) - rank(a) || b.seq - a.seq)[0];
  return best?.pane ?? null;
}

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
  for (
    let i = state.index + delta;
    i >= 0 && i < state.list.length;
    i += delta
  ) {
    if (!alive.has(state.list[i].pane)) continue;
    state.index = i;
    return state.list[i].pane;
  }
  return null;
}
