<p align="center">
  <img src="icon.svg" width="96" alt="dsh-tavern-page-switch icon: a sidebar with swap arrows">
</p>

<h1 align="center">dsh-tavern-page-switch</h1>

<p align="center"><strong>Switches only the left sidebar page; conversation, composer and right panels stay as they are</strong></p>

<p align="center">
  <a href="https://github.com/crrvx/dsh-tavern-page-switch"><img src="https://img.shields.io/badge/version-v0.4.0-8AB4FF?labelColor=1B1C20" alt="version v0.4.0"></a>
  <img src="https://img.shields.io/badge/platform-DSH%20Web-2F2A22?labelColor=1B1C20" alt="platform DSH Web">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0-F0F1F5?labelColor=1B1C20" alt="license AGPL-3.0"></a>
</p>

<p align="center">
  <img src="docs/preview.svg" width="640" alt="The account-row button swaps the Tavern page for the host native sidebar: left click collapses or expands, right click switches style, hover shows a hint">
</p>

[中文](README.md) | English

A client plugin that switches the Tavern left sidebar to the native DeepSeek Harness sidebar and back, without Tavern changes, patches or rebuilds.

## Why, behaviour and limits

### Why

Tavern takes over DSH's native left sidebar. People often add more DSH plugins on top of Tavern, and many DSH pages, native plugins and third-party plugins put their shortcut — sometimes their only entry — in that native sidebar. If you cannot get back to it, those entries are missing.

![原生左栏所承载的入口](./dist/原生左栏所承载的入口.png)

### Behaviour

This plugin adds a switch button at the right of the left sidebar's account row, moving it to the bottom when the sidebar is collapsed and falling back to the footer only when the account row or slot is absent. It swaps Tavern's left column for the host's native `WorkspaceBrowser` when needed, then restores Tavern. It registers a lower-priority delegate for `sidebar.workspaces` and asks the host component to render, so Tavern's files and registrations stay untouched. The choice is stored in `localStorage`.

- **Tavern mode** (default): Tavern page, brand and chrome; identical to not installing the plugin.
- **Native mode**: host WorkspaceBrowser renders; the host brand replaces Tavern's when available; injected CSS overrides Tavern's host-chrome hiding.
- **Account-row button**: in a wide sidebar it sits at the right of the account row and shows the host native sidebar icon (same as the top collapse toggle) plus the current page (`原生` or `酒馆`), matching the sidebar currently shown; left click collapses or expands the sidebar, right click switches to the other page. A collapsed sidebar moves it to the very bottom, while a missing account row falls back to the footer, where narrow sidebars show `⇄`.
- **Left-click collapse/expand**: left-clicking asks the host layout service to collapse or expand the left sidebar without changing the current page style; without that service the click is ignored and a warning is logged once.
- **Hover hint**: hovering or focusing shows `左击折叠左栏 · 右击切换样式` (`左击展开左栏 · 右击切换样式` while collapsed).
- **Mobile adaptation**: on mobile (dsh-web-mobile) the bottom button only switches the left-sidebar style on click; it prefers the Tavern mobile sidebar bottom action row (`.dsh-tavern-update-actions`) and falls back to the drawer footer account row when that row is absent. The legacy `[data-mobile-nav="drawer-actions"]` row stays supported; on narrow screens the desktop account-row, collapsed-rail and footer buttons are hidden.
- **Host collapse toggle**: the host's top-left collapse/expand button keeps its appearance and left-click collapse/expand; right-clicking it switches the Tavern/native page style just like the switch button.
- **Safe fallback**: if a page, the account row or the expected slot shape is missing, the button falls back to the footer and finally hides; Tavern is untouched.
- **Persistence**: key `dsh-tavern-sidebar-style`, values `tavern` / `native`; storage events sync tabs.

![switch-native](./dist/switch-native.png)
![switch-tavern](./dist/switch-tavern.png)

![switch-demo](./dist/switch-demo.gif)

### Limits

Only the left column changes; conversation and right panels keep running. Detection expects the host to declare `sidebar.workspaces.directoryFlow` and Tavern to declare `tavern.sidebar.chrome`. The account-row button relies on the host's `settings.launcher` slot and the account button's `data-collapsed` marker; the collapsed placement also relies on the footer slot. If either structure changes, the button falls back to the footer. Left-click collapse needs the host layout service `layout.toggleSidebar`; touch devices have no right click, so the button cannot switch page style there. The mobile placement relies on the mobile layout's `[data-mobile-nav="frame"]` marker and the Tavern mobile sidebar's `.dsh-tavern-update-actions` row (the legacy layout uses `[data-mobile-nav="drawer-actions"]`). The host brand is replaced only on official DSH builds. Returning from native does not force-expand the column.

## Install

### Marketplace (recommended)

1. Open Tavern settings -> Tavern plugins.
2. Paste `https://github.com/crrvx/dsh-tavern-page-switch` and install.
3. Enable it and refresh Tavern; restart Tavern if the new client bundle does not appear.
4. After both pages are detected, the button appears at the right of the wide account row, or at the very bottom of the collapsed rail.

### Profile bundle (manual)

Add the link and bundle to the target profile's `package.json`, then install and restart:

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

```sh
cd /path/to/profile
pnpm install
```

Keep existing bundles and append only this one. A page refresh alone does not load a new linked bundle.

## Requirements, development and service contract

### Requirements

- DeepSeek Harness web with client plugins and the `slots` service.
- Tavern 3.4.0 (verified), or a version that registers its left page in `sidebar.workspaces` at a lower priority than the host page.
- No Tavern patch, modified files or rebuild.

### Development

```sh
node build.mjs          # rebuild lib/client.js
node build.mjs --check  # fail if stale
node --test tests/      # 60 tests
```

`lib/client.js` is generated. Source lives in `src/client/` (`core`, `shadow`, `hint`, `switch-button`, `login-row`, `rail-button`, `styles`, `main`); `build.mjs` wraps it in the DSH module loader.

### Service contract

```js
const service = ctx.get("tavernPageSwitch");
service.getMode();       // "tavern" | "native"
service.setMode(value);  // normalize, persist, apply, notify
service.isAvailable();   // both pages detected
service.getSnapshot();   // frozen { mode, available }
service.subscribe(fn);   // returns unsubscribe
```

## Other

**0.1.x is not usable**: it depended on a Tavern seam patch. 0.2.x needs none. If the old patch was applied, restore the four Tavern files from its backup or reinstall Tavern.

**Verification**: 60/60 plugin tests pass (including left-click collapse, hover hints, mobile drawer-footer placement and right-click style switching on the host collapse toggle); headless Chrome geometry checks cover the wide account row, collapsed bottom placement, missing-account-row fallback and hint placement.

**License**: `AGPL-3.0-or-later`; full text in [LICENSE](LICENSE). Source: https://github.com/crrvx/dsh-tavern-page-switch. If you run a modified copy as a network service, keep its Corresponding Source available (AGPL §13). 0.2.0 and earlier were MIT; 0.2.1 and later are AGPL.
