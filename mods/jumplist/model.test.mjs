import assert from "node:assert/strict";
import { test } from "node:test";
import { DWELL_MS, MAX, create, stacksIn, step as stepEntry, visit as visitPlace } from "./model.js";

const LONG = DWELL_MS * 2;

const visit = (state, pane, now) => visitPlace(state, { pane }, now);
const step = (state, delta, alive) => stepEntry(state, delta, alive)?.pane ?? null;

function visited(...panes) {
  const state = create();
  panes.forEach((pane, i) => visit(state, pane, i * LONG));
  return state;
}

test("the same pane under another stack child is a separate place", () => {
  const state = create();
  visitPlace(state, { pane: "a", stacks: { hub: "terms" } }, 0);
  visitPlace(state, { pane: "a", stacks: { hub: "board" } }, LONG);
  assert.deepEqual(stepEntry(state, -1, new Set(["a"])), { pane: "a", stacks: { hub: "terms" }, at: 0 });
  assert.equal(stepEntry(state, 1, new Set(["a"])).stacks.hub, "board");
});

test("reads every stack's active child from a layout tree", () => {
  const tree = { root: { type: "row", children: [
    { id: "hub", type: "stack", active: "board", children: [{ id: "side", type: "stack", active: "files" }] },
  ] } };
  assert.deepEqual(stacksIn(tree), { hub: "board", side: "files" });
});

const panesOf = (state) => state.list.map((entry) => entry.pane);
const all = (state) => new Set(panesOf(state));

test("records each pane focus stayed on", () => {
  const state = visited("a", "b", "c");
  assert.deepEqual(panesOf(state), ["a", "b", "c"]);
  assert.equal(state.index, 2);
});

test("drops panes that focus only passed through", () => {
  const state = create();
  visit(state, "a", 0);
  visit(state, "b", LONG);
  visit(state, "c", LONG + 10);
  visit(state, "d", LONG + 20);
  assert.deepEqual(panesOf(state), ["a", "d"]);
});

test("passing through and coming back leaves one entry", () => {
  const state = create();
  visit(state, "a", 0);
  visit(state, "b", LONG);
  visit(state, "a", LONG + 10);
  assert.deepEqual(panesOf(state), ["a"]);
  assert.equal(state.index, 0);
});

test("steps back and forward", () => {
  const state = visited("a", "b", "c");
  assert.equal(step(state, -1, all(state)), "b");
  assert.equal(step(state, -1, all(state)), "a");
  assert.equal(step(state, -1, all(state)), null);
  assert.equal(step(state, 1, all(state)), "b");
});

test("arriving at the pane a jump targeted changes nothing", () => {
  const state = visited("a", "b", "c");
  const target = step(state, -1, all(state));
  assert.equal(visit(state, target, 10 * LONG), false);
  assert.deepEqual(panesOf(state), ["a", "b", "c"]);
});

test("a new visit after stepping back discards the forward entries", () => {
  const state = visited("a", "b", "c");
  step(state, -1, all(state));
  step(state, -1, all(state));
  visit(state, "d", 10 * LONG);
  assert.deepEqual(panesOf(state), ["a", "d"]);
  assert.equal(step(state, 1, all(state)), null);
});

test("skips closed panes", () => {
  const state = visited("a", "b", "c");
  assert.equal(step(state, -1, new Set(["a", "c"])), "a");
});

test("skips entries for the focused pane left adjacent by closed panes", () => {
  const state = visited("x", "a", "b", "a");
  assert.equal(step(state, -1, new Set(["x", "a"])), "x");
});

test("keeps the newest entries past the cap", () => {
  const state = create();
  for (let i = 0; i <= MAX; i++) visit(state, `p${i}`, i * LONG);
  assert.equal(state.list.length, MAX);
  assert.equal(state.list[0].pane, "p1");
  assert.equal(state.index, MAX - 1);
});
