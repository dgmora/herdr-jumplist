# Jumplist

Go back and forward through the panes you focused, like `ctrl-o` and `ctrl-i` in Vim, across tabs and spaces. The mod draws nothing: you press a key and focus moves to the pane you were in before.

![Jumplist](preview.png)

## What you see

Nothing. The mod is one block 0 px tall, docked at the bottom of the shown layout the first time Herdr sees it (`mod.json`: `{ "place": "bottom", "size": 0 }`). Its `render` returns an empty `div()`. The only visible effect is focus moving between panes, tabs and spaces.

## How it behaves

- Every render it records the focused pane. A pane focused for less than 500 ms and then left is replaced by the next one, so walking past panes leaves no trail.
- `jumplist.back` / `jumplist.forward` move one entry back or forward, skipping panes that are gone, and focus that pane with `pane.focus` (switching tab and space as needed). At either end nothing happens.
- Focusing a new pane after jumping back drops the forward entries, as a browser does.
- The list keeps the last 100 entries and is saved in the mod's `localStorage` under `jumplist`, so it survives restarts.
- In programs that use these keys themselves, `back` / `forward` send the key to the program instead of jumping. The default list (`jumpExcept`) is `nvim`, `vim`, `helix`, `emacs`, `nano`, `lazygit`, `mc`, `k9s`, `claude`. Setting `jumpOnly` instead makes it jump only in those programs.
- `jumplist.cross-back` / `jumplist.cross-forward` always jump.
- Agent status (working, blocked, done, idle) plays no part.
- Recommended keys (`keys.json`): `ctrl-o` back, `ctrl-i` forward, `ctrl-s o` / `ctrl-s i` for the cross jumps.

## Built from

- `mods/jumplist/model.js`: pure list logic with no Herdr imports. `create()`, `visit(state, pane, now)` (records, applies the 500 ms dwell and the 100 cap), `step(state, delta, alive)` (moves the index past dead panes). Tested by `model.test.mjs` with `node --test`.
- `mods/jumplist/main.js`: a `View` that calls `visit` in `render`, reads commands in a loop from `nextCommand()` inside `cx.spawn`, and saves to `localStorage`.
- Props on the block, both lists of program keys from Herdr's program table: `jumpExcept` (default above) and `jumpOnly` (overrides `jumpExcept`).
- `herdr` functions: `focused`, `panes` (`pane`, `terminal`, `program.key`), `props`, `keys`, `nextCommand`, `checking`, `run`.
- Commands: `pane.focus {pane}`, `terminal.send_key {terminal, keys}`.
- No `exec`, no network, no files outside its folder. No art.

## Watch out

- To pass a key through, the mod looks up which key is bound to the command in `keys()` and resends that chord with `terminal.send_key`. With no binding found it sends nothing.
- `terminal.send_key` needs Herdr.app 0.1.19 or later.
- Skip the command loop when `checking()` is true, or `herdr-app check` waits forever.
- Layout panels (the board, sidebars) are not panes, so they are never recorded.
- `ctrl-o` is bash's `operate-and-get-next` and Claude Code's transcript toggle; that is why `claude` is in the default `jumpExcept`. `ctrl-i` arrives as Tab in programs that don't tell them apart.
- Herdr has no prefix key; `ctrl-s` in the chords is just a suggestion.

## Done when

- `herdr-app check mods/jumplist` passes and `node --test mods/jumplist/*.test.mjs` passes.
- Focus panes A, B, C (each for over half a second); `ctrl-o` twice lands on A, then `ctrl-i` lands on B.
- With A in another tab or space, `ctrl-o` switches to it.
- In Neovim, `ctrl-o` moves through Neovim's own jumplist; `ctrl-s o` leaves the pane.
- Close B, then jump back from C: focus skips B to A.
- Restart Herdr: `ctrl-o` still goes back to the earlier panes.
