<p align="center">
  <img src="./dist/icon.svg" width="96" alt="dsh-tavern-page-switch icon">
</p>

<h1 align="center">dsh-tavern-page-switch</h1>

<p align="center"><strong>Switches only the left sidebar page; conversation, composer and right panels stay as they are</strong></p>

<p align="center">
  <a href="https://github.com/crrvx/dsh-tavern-page-switch"><img src="https://img.shields.io/badge/version-v0.4.0-8AB4FF?labelColor=1B1C20" alt="version v0.4.0"></a>
  <img src="https://img.shields.io/badge/platform-DSH%20Web-2F2A22?labelColor=1B1C20" alt="platform DSH Web">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0-F0F1F5?labelColor=1B1C20" alt="license AGPL-3.0"></a>
</p>

<p align="center">
  <img src="docs/preview.svg" width="640" alt="Sidebar button: left click collapses or expands, right click switches style, hover shows a hint">
</p>

[中文](README.md) | English

A client plugin that switches the Tavern left sidebar to the native DeepSeek Harness sidebar and back, without changing, patching or rebuilding Tavern.

## Features

- **Left sidebar button**:
  - Buttons: the top native collapse button and the new bottom button (`原生` / `酒馆`);
  - Actions: left click collapses or expands the left sidebar, right click switches the left-sidebar style;
  - Hint: hover or focus shows the hint.
- **dsh-web-mobile adaptation**: under the dsh-web-mobile layout, the bottom button only switches the left-sidebar style on click; it prefers the Tavern mobile sidebar bottom action row, falling back to the drawer footer; the left-sidebar, rail and footer buttons are hidden on narrow screens.
- **Tavern / native style**: Tavern style by default; switching shows the host native sidebar. State is stored in `localStorage` and synced across tabs.
- **Safe fallback**: if a page or slot is missing the button falls back to the footer or hides; only the left column changes, conversation and right panels keep running.

## Install

### Marketplace (recommended)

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
node --test tests/      # 60 tests
```

`lib/client.js` is generated; source lives in `src/client/`.

## Limits

Only the left column changes; it relies on the host `sidebar.workspaces`, Tavern `tavern.sidebar.chrome` and related slot structures. Left-click collapse needs `layout.toggleSidebar`; touch devices have no right click; dsh-web-mobile placement relies on dsh-web-mobile and the Tavern mobile sidebar structure.

**License**: `AGPL-3.0-or-later`, see [LICENSE](LICENSE). 0.2.0 and earlier were MIT; 0.2.1 and later are AGPL.
