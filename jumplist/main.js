import { View, div } from "gpui-kit";
import { checking, focused, keys, nextCommand, panes, run } from "herdr";
import { create, step, visit } from "./model.js";

// Programs where a bound key jumps. Anywhere else the key goes to the program.
const JUMP_IN = new Set(["shell", "claude", "codex"]);

const STORE = "jumplist";
const DELTA = { back: -1, forward: 1 };

function load() {
  try {
    const state = JSON.parse(localStorage.getItem(STORE));
    if (Array.isArray(state?.list) && state.list[state.index]) return state;
  } catch {}
  return create();
}

export default class Jumplist extends View {
  init(_props, cx) {
    this.state = load();
    if (checking()) return;
    cx.spawn(async () => {
      for (;;) {
        const command = await nextCommand();
        const cross = command.startsWith("cross-");
        const direction = cross ? command.slice(6) : command;
        if (!DELTA[direction]) continue;
        try {
          if (cross || !this.forward(command)) this.jump(direction);
        } catch (e) {
          console.log(`[jumplist] ${command} failed: ${e}`);
        }
      }
    });
  }

  forward(command) {
    const id = focused()?.pane;
    const pane = panes().find((p) => p.pane === id);
    if (!pane?.terminal || JUMP_IN.has(pane.program?.key)) return false;
    const chord = keys().find((k) => k.action === `jumplist.${command}`)?.keys;
    if (chord)
      run("terminal.send_key", { terminal: pane.terminal, keys: chord });
    return true;
  }

  jump(direction) {
    this.record();
    const alive = new Set(panes().map((p) => p.pane));
    const target = step(this.state, DELTA[direction], alive);
    if (!target) return;
    this.save();
    run("pane.focus", { pane: target });
  }

  record() {
    if (visit(this.state, focused()?.pane, Date.now())) this.save();
  }

  save() {
    localStorage.setItem(STORE, JSON.stringify(this.state));
  }

  render() {
    this.record();
    return div();
  }
}
