<p align="center">
  <img src="./dist/icon.svg" width="96" alt="dsh-tavern-page-switch 图标">
</p>

<h1 align="center">dsh-tavern-page-switch</h1>

<p align="center"><strong>只换左栏页面，对话、输入框和右侧面板保持原样</strong></p>

<p align="center">
  <a href="https://github.com/crrvx/dsh-tavern-page-switch"><img src="https://img.shields.io/badge/version-v0.4.1-8AB4FF?labelColor=1B1C20" alt="版本 v0.4.1"></a>
  <img src="https://img.shields.io/badge/platform-DSH%20Web-2F2A22?labelColor=1B1C20" alt="平台 DSH Web">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0-F0F1F5?labelColor=1B1C20" alt="许可证 AGPL-3.0"></a>
</p>

<p align="center">
  <img src="docs/preview.svg" width="640" alt="左栏按钮：左击折叠或展开，右击切换样式，悬浮查看提示">
</p>

中文 | [English](./README.en.md)

把 Tavern 左栏换成 DeepSeek Harness 原生侧栏、再换回来的客户端插件。不改 Tavern、不打补丁、不重建。

## 为什么用这个插件

原生左栏可能有多个插件入口：它们可能是快捷入口，也可能是唯一入口。切到原生样式即可使用这些入口，用完再切回酒馆样式。

<p align="center">
  <img src="./dist/dsh.left.native.png" width="260" alt="宿主原生左栏：多个插件入口，可能是快捷入口，也可能是唯一入口">
</p>

## 预览

桌面端：左栏按钮显示当前页面（`酒馆` / `原生`），悬浮显示操作提示，左击折叠或展开，右击切换样式。

<p align="center">
  <img src="./dist/switch.desktop.png" width="720" alt="桌面端 Tavern 左栏：底部按钮显示“酒馆”，悬浮提示“左击折叠左栏 · 右击切换样式”，顶部原生折叠按钮与底部按钮高亮">
</p>

## 功能

- **左栏按钮**：
  - 按钮：顶部原生折叠按钮，底部新增按钮（`原生` / `酒馆`）；手机端不显示底部按钮；
  - 操作：左击折叠展开左栏，右击切换左栏样式；手机端点按「收起」仍折叠侧栏，长按切换样式；
  - 提示：悬浮或聚焦，显示操作提示。
- **dsh-web-mobile 适配**：手机端隐藏左栏、折叠栏和 footer 的按钮；点按 Tavern 侧栏「收起」按原逻辑折叠，长按切换酒馆/原生样式；切到原生样式后，长按宿主侧栏折叠按钮切回。
- **酒馆 / 原生样式**：默认酒馆样式；切换后显示宿主原生侧栏。状态存入 `localStorage`，多标签同步。
- **安全降级**：页面或槽位缺失时按钮退回 footer 或隐藏；只切换左栏，对话与右侧面板继续运行。

## 安装

### dsh-tavern 插件（推荐）

1. 打开 Tavern 设置 → 酒馆插件。
2. 粘贴 `https://github.com/crrvx/dsh-tavern-page-switch` 并安装。
3. 启用并刷新 Tavern；未出现时重启 Tavern。

### profile bundle（手动）

在目标 profile 的 `package.json` 中加入依赖与 bundle，再执行 `pnpm install` 并重启：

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

保留原有 bundles，只追加本插件。

## 开发

```sh
node build.mjs          # 重建 lib/client.js
node build.mjs --check  # 过期则失败
node --test tests/      # 72 个测试
```

`lib/client.js` 是生成文件，源码在 `src/client/`。

## 许可证

`AGPL-3.0-or-later`，见 [LICENSE](LICENSE)。0.2.0 及更早为 MIT，0.2.1 起为 AGPL。
