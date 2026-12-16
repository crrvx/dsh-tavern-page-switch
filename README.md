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

## 功能

- **左栏按钮**：
  - 按钮：顶部原生折叠按钮，底部新增按钮（`原生` / `酒馆`）；
  - 操作：左击折叠展开左栏，右击切换左栏样式；
  - 提示：悬浮或聚焦，显示操作提示。
- **dsh-web-mobile 适配**：在 dsh-web-mobile 布局下，底部按钮只负责点击切换左栏样式；优先放在 Tavern 手机侧栏底部更新操作行，没有该行时放抽屉底部；窄屏隐藏左栏、折叠栏和 footer 的按钮。
- **酒馆 / 原生样式**：默认酒馆样式；切换后显示宿主原生侧栏。状态存入 `localStorage`，多标签同步。
- **安全降级**：页面或槽位缺失时按钮退回 footer 或隐藏；只切换左栏，对话与右侧面板继续运行。

## 安装

### 插件市场（推荐）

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
node --test tests/      # 60 个测试
```

`lib/client.js` 是生成文件，源码在 `src/client/`。

## 限制

只切换左栏；依赖宿主 `sidebar.workspaces`、Tavern `tavern.sidebar.chrome` 与相关槽位结构。左击折叠依赖 `layout.toggleSidebar`；触摸设备没有右击；dsh-web-mobile 布局的定位依赖 dsh-web-mobile 与 Tavern 手机侧栏结构。

**许可**：`AGPL-3.0-or-later`，见 [LICENSE](LICENSE)。0.2.0 及更早为 MIT，0.2.1 起为 AGPL。
