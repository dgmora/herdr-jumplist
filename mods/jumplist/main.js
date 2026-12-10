import { View, div } from "gpui-kit";
import { agents, checking, focused, keys, nextCommand, panes, props, run } from "herdr";
import { alert, create, step, visit } from "./model.js";

const JUMP_EXCEPT = ["nvim", "vim", "helix", "emacs", "nano", "lazygit", "mc", "k9s", "claude"];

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
    const { jumpOnly: only, jumpExcept: except, forwardToAlert = true } = props() ?? {};
    this.forwardToAlert = forwardToAlert;
    const jumpOnly = only && new Set(only);
    const jumpExcept = new Set(except ?? JUMP_EXCEPT);
    this.passes = jumpOnly
      ? (key) => !jumpOnly.has(key)
      : (key) => jumpExcept.has(key);
    this.state = load();
    if (checking()) return;
    cx.spawn(async () => {
      for (;;) {
        const command = await nextCommand();
        const cross = command.startsWith("cross-");
        const direction = cross ? command.slice(6) : command;
        if (!DELTA[direction]) continue;
        try {
          if (direction === "forward" && this.jumpToAlert()) continue;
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
    if (!pane?.terminal || !this.passes(pane.program?.key)) return false;
    const chord = keys().find((k) => k.action === `jumplist.${command}`)?.keys;
    if (chord)
      run("terminal.send_key", { terminal: pane.terminal, keys: chord });
    return true;
  }

  jumpToAlert() {
    const pane = this.forwardToAlert && alert(agents());
    if (!pane) return false;
    this.record();
    run("pane.focus", { pane });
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
