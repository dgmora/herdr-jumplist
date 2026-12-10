import { View, div } from "gpui-kit";
import { checking, closeOverlay, focused, keys, layout, nextCommand, panes, props, run, setShared, shared } from "herdr";
import { create, stacksIn, step, visit } from "./model.js";

const JUMP_EXCEPT = ["nvim", "vim", "helix", "emacs", "nano", "lazygit", "mc", "k9s", "claude"];

const STORE = "jumplist";
const TOAST = "jumplist.toast";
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
    const { jumpOnly: only, jumpExcept: except, forwardToToast = true } = props() ?? {};
    this.forwardToToast = forwardToToast;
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
          if (direction === "forward" && this.followToast()) continue;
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

  followToast() {
    const toast = this.forwardToToast && shared(TOAST);
    if (!toast) return false;
    setShared(TOAST, null);
    this.record();
    run(toast.action.name, toast.action.args ?? {});
    closeOverlay(toast.overlay);
    return true;
  }

  jump(direction) {
    this.record();
    const alive = new Set(panes().map((p) => p.pane));
    const target = step(this.state, DELTA[direction], alive);
    if (!target) return;
    this.save();
    const now = stacksIn(layout());
    for (const [stack, child] of Object.entries(target.stacks ?? {}))
      if (now[stack] && now[stack] !== child) run("layout.select", { stack, child });
    run("pane.focus", { pane: target.pane });
  }

  record() {
    if (visit(this.state, this.here(), Date.now())) this.save();
  }

  here() {
    return { pane: focused()?.pane, stacks: stacksIn(layout()) };
  }

  save() {
    localStorage.setItem(STORE, JSON.stringify(this.state));
  }

  render() {
    this.record();
    return div();
  }
}
