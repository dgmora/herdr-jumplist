# Jumplist for Herdr.app

A [Herdr.app](https://herdr.dev) mod that goes back and forward through the panes you focused, like `ctrl-o` and `ctrl-i` in Vim. It works across tabs and spaces.

- A pane counts as visited once focus stays on it for half a second, so walking past panes leaves no trail.
- Closed panes are skipped.
- Jumping back and then focusing a new pane drops the forward entries, as a browser does.
- The list holds the last 100 panes and survives restarts.

## Install

```sh
git clone https://github.com/dgmora/herdr-jumplist
cp -R herdr-jumplist/mods/jumplist ~/.config/herdr-app/mods/
herdr-app check ~/.config/herdr-app/mods/jumplist
```

The mod draws nothing. The first time Herdr sees it, it docks one invisible copy at the bottom of the layout that is showing. That copy records focus and receives the key commands. In another layout, or to place it yourself, add the block anywhere in the tree:

```json
{
  "id": "jumplist",
  "type": "block",
  "size": { "px": 0 },
  "content": { "mod": "jumplist" }
}
```

## Keys

The mod binds no keys. Merge the repo's `keys.json` into `~/.config/herdr-app/keys.json`, or add your own. Recommended:

```json
{
  "global": {
    "ctrl-o": "jumplist.back",
    "ctrl-i": "jumplist.forward",
    "ctrl-s o": "jumplist.cross-back",
    "ctrl-s i": "jumplist.cross-forward"
  }
}
```

| Command                                          | What it does                                                                                              |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| `jumplist.back` / `jumplist.forward`             | Jumps, except in editors and TUIs that use these keys (Neovim, Vim, Helix, Emacs, nano, lazygit, Midnight Commander, k9s, Claude Code), where the key goes to the program.|
| `jumplist.cross-back` / `jumplist.cross-forward` | Always jumps.                                                                                             |

So in Vim, `ctrl-o` and `ctrl-i` keep moving through Vim's own jumplist, and the `cross-` chord leaves it.

`ctrl-s` here is a prefix, as in tmux: press it, let go, then press `o` or `i`. Herdr has no fixed prefix, so use whichever key you already use for that, or any key you like.

To change where the plain commands jump, set one of these in the block's props. Both take program keys from Herdr's program table (`shell`, `claude`, `nvim`, ...).

- `jumpExcept`: jumps everywhere except these programs, which get the key. Defaults to `["nvim", "vim", "helix", "emacs", "nano", "lazygit", "mc", "k9s", "claude"]`.
- `jumpOnly`: jumps only in these programs; everywhere else gets the key. When set, `jumpExcept` is ignored.

```json
"content": { "mod": "jumplist", "props": { "jumpExcept": ["nvim", "lazygit"] } }
```

### Forward to a notification

While a notification is on screen (such as "Claude Code finished"), `forward` and `cross-forward` do what clicking it does and close it, from any program. The pane you leave stays in the list, so `back` returns. Herdr gives mods no way to see its notifications, so this needs the `jumplist-toast` mod, a copy of Herdr's own `toast` that reports the one showing. Install it and set it at the root of your layout:

```sh
cp -R herdr-jumplist/mods/jumplist-toast ~/.config/herdr-app/mods/
```

```json
{ "toast": "jumplist-toast", ... }
```

To turn it off, set `"forwardToToast": false` in the jumplist block's props.

### What the recommended keys take

- `ctrl-i`: terminals send it as Tab, so programs only lose it if they tell the two apart. The Tab key itself still works.
- `ctrl-o` in a shell: bash's `operate-and-get-next`.
- `ctrl-o` in Claude Code: the transcript toggle. That is why `claude` is in the default `jumpExcept`. To jump from Claude Code too, give the transcript another key in `~/.claude/keybindings.json`:

  ```json
  {
    "bindings": [
      {
        "context": "Global",
        "bindings": { "ctrl+x o": "app:toggleTranscript" }
      }
    ]
  }
  ```

  Then set `jumpExcept` to the default list without `claude`:

  ```json
  "content": {
    "mod": "jumplist",
    "props": { "jumpExcept": ["nvim", "vim", "helix", "emacs", "nano", "lazygit", "mc", "k9s"] }
  }
  ```

If you would rather keep a program's own `ctrl-o`, either bind `jumplist.back` and `jumplist.forward` to other keys, or add the program to `jumpExcept` and use the `cross-` chord there.

## Limits

- The Herdr board and other layout panels are not panes, so they are not recorded.
- Forwarding a key needs `terminal.send_key` (Herdr.app 0.1.19 or later).

## Development

```sh
node --test mods/jumplist/*.test.mjs
```

`mods/jumplist/model.js` holds the list logic and has no Herdr imports. `mods/jumplist/main.js` records focus, stores the list and runs the commands.

## License

MIT
