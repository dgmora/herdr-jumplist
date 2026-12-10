export const DWELL_MS = 500;
export const MAX = 100;

export function create() {
  return { list: [], index: -1 };
}

export function stacksIn(node, out = {}) {
  if (!node || typeof node !== "object") return out;
  if (node.type === "stack" && node.id && node.active) out[node.id] = node.active;
  for (const child of Object.values(node)) stacksIn(child, out);
  return out;
}

export function same(a, b) {
  return (
    a?.pane === b?.pane &&
    JSON.stringify(a?.stacks ?? {}) === JSON.stringify(b?.stacks ?? {})
  );
}

export function visit(state, place, now) {
  if (!place?.pane) return false;
  const current = state.list[state.index];
  if (same(current, place)) return false;

  const passedThrough =
    current &&
    state.index === state.list.length - 1 &&
    now - current.at < DWELL_MS;
  state.list.length = passedThrough ? state.index : state.index + 1;

  if (!same(state.list.at(-1), place)) state.list.push({ ...place, at: now });
  if (state.list.length > MAX) state.list.shift();
  state.index = state.list.length - 1;
  return true;
}

export function step(state, delta, alive) {
  const from = state.list[state.index];
  for (
    let i = state.index + delta;
    i >= 0 && i < state.list.length;
    i += delta
  ) {
    const entry = state.list[i];
    if (same(entry, from) || !alive.has(entry.pane)) continue;
    state.index = i;
    return entry;
  }
  return null;
}
