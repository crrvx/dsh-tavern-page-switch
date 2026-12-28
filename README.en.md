<p align="center">
  <img src="./dist/icon.svg" width="96" alt="dsh-tavern-page-switch icon">
</p>

<h1 align="center">dsh-tavern-page-switch</h1>

<p align="center"><strong>Switches only the left sidebar page; conversation, composer and right panels stay as they are</strong></p>

<p align="center">
  <a href="https://github.com/crrvx/dsh-tavern-page-switch"><img src="https://img.shields.io/badge/version-v0.4.1-8AB4FF?labelColor=1B1C20" alt="version v0.4.1"></a>
  <img src="https://img.shields.io/badge/platform-DSH%20Web-2F2A22?labelColor=1B1C20" alt="platform DSH Web">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0-F0F1F5?labelColor=1B1C20" alt="license AGPL-3.0"></a>
</p>

<p align="center">
  <img src="docs/preview.svg" width="640" alt="Sidebar button: left click collapses or expands, right click switches style, hover shows a hint">
</p>

[中文](README.md) | English

A client plugin that switches the Tavern left sidebar to the native DeepSeek Harness sidebar and back, without changing, patching or rebuilding Tavern.

## Why this plugin

The host's native left sidebar can hold many plugin entries: some are shortcuts, and some are the only entry point. Switch to the native style to use them, then switch back to Tavern when you are done.

<p align="center">
  <img src="./dist/dsh.left.native.png" width="260" alt="Host native left sidebar: multiple plugin entries, which may be shortcuts or the only entry">
</p>

## Preview

Desktop: the left-sidebar button shows the current page (`酒馆` / `原生`), hover shows the hint, left click collapses or expands, right click switches the style.

<p align="center">
  <img src="./dist/switch.desktop.png" width="720" alt="Desktop Tavern left sidebar: bottom button shows 酒馆, hover hint reads 左击折叠左栏 · 右击切换样式, top native collapse button and bottom button highlighted">
</p>

## Features

- **Left sidebar button**:
  - Buttons: the top native collapse button and the new bottom button (`原生` / `酒馆`); the bottom button is not shown on mobile;
  - Actions: left click collapses or expands the left sidebar, right click switches the left-sidebar style; on mobile a tap on 收起 still collapses the sidebar and a long press switches the style;
  - Hint: hover or focus shows the hint.
- **dsh-web-mobile adaptation**: on mobile the left-sidebar, rail and footer buttons are hidden; a tap on Tavern's 收起 collapses the sidebar as before, and a long press switches between Tavern and native styles; in the native style a long press on the host sidebar collapse button switches back.
- **Tavern / native style**: Tavern style by default; switching shows the host native sidebar. State is stored in `localStorage` and synced across tabs.
- **Safe fallback**: if a page or slot is missing the button falls back to the footer or hides; only the left column changes, conversation and right panels keep running.

## Install

### dsh-tavern plugins (recommended)

1. Open Tavern settings -> Tavern plugins.
2. Paste `https://github.com/crrvx/dsh-tavern-page-switch` and install.
3. Enable it and refresh Tavern; restart Tavern if it does not appear.

### Profile bundle (manual)

Add the dependency and bundle to the target profile's `package.json`, then run `pnpm install` and restart:

```json
{
  "dependencies": {
    "dsh-tavern-page-switch": "link:/absolute/path/to/dsh-tavern-page-switch"
  },
  "dsh": {
    "profile": {
      "bundles": ["dsh-tavern-page-switch"]
    }
  }
}
```

Keep existing bundles and append only this one.

## Development

```sh
node build.mjs          # rebuild lib/client.js
node build.mjs --check  # fail if stale
node --test tests/      # 72 tests
```

`lib/client.js` is generated; source lives in `src/client/`.

## License

`AGPL-3.0-or-later`, see [LICENSE](LICENSE). 0.2.0 and earlier were MIT; 0.2.1 and later are AGPL.
