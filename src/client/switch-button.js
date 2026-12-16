// SPDX-License-Identifier: AGPL-3.0-or-later
function readTavernPageSwitchSnapshot(service) {
  var snapshot = service && typeof service.getSnapshot === "function" ? service.getSnapshot() : null;
  var available = Boolean(snapshot && snapshot.available);
  var mode = snapshot && snapshot.mode === "native" ? "native" : "tavern";
  var native = mode === "native";
  var label = native
    ? "当前“原生”，右击切换到“酒馆”"
    : "当前“酒馆”，右击切换到“原生”";
  var pageLabel = native ? "原生" : "酒馆";
  return {
    available: available,
    mode: mode,
    native: native,
    label: label,
    wideLabel: "左栏",
    pageLabel: pageLabel
  };
}

var TAVERN_PAGE_SWITCH_NATIVE_ICON_ID = "dsw-icon-panel-left-outline-regular";

function createTavernPageSwitchNativeIcon(doc) {
  var namespace = "http://www.w3.org/2000/svg";
  var svg = doc && typeof doc.createElementNS === "function" ? doc.createElementNS(namespace, "svg") : doc.createElement("svg");
  svg.setAttribute("width", "16");
  svg.setAttribute("height", "16");
  svg.setAttribute("class", "dsh-tavern-page-switch-native-icon");
  svg.setAttribute("data-icon", TAVERN_PAGE_SWITCH_NATIVE_ICON_ID);
  svg.setAttribute("aria-hidden", "true");
  var use = doc && typeof doc.createElementNS === "function" ? doc.createElementNS(namespace, "use") : doc.createElement("use");
  use.setAttribute("href", "#" + TAVERN_PAGE_SWITCH_NATIVE_ICON_ID);
  svg.appendChild(use);
  return svg;
}

function renderTavernPageSwitchNativeIcon() {
  return h("svg", {
    width: 16,
    height: 16,
    className: "dsh-tavern-page-switch-native-icon",
    "data-icon": TAVERN_PAGE_SWITCH_NATIVE_ICON_ID,
    "aria-hidden": "true"
  }, h("use", { href: "#" + TAVERN_PAGE_SWITCH_NATIVE_ICON_ID }));
}

function createTavernPageSwitchButton(service, options) {
  options = options || {};
  function readSnapshot() {
    return service.getSnapshot();
  }

  function useSnapshot() {
    if (typeof React.useSyncExternalStore === "function") {
      return React.useSyncExternalStore(service.subscribe, readSnapshot, readSnapshot);
    }
    var state = React.useState(readSnapshot());
    var snapshot = state[0];
    var setSnapshot = state[1];
    React.useEffect(function () {
      setSnapshot(readSnapshot());
      return service.subscribe(function (next) { setSnapshot(next); });
    }, []);
    return snapshot;
  }

  function TavernPageSwitchButton(props) {
    useSnapshot();
    var snapshot = readTavernPageSwitchSnapshot(service);
    if (!snapshot.available) return null;
    var wide = Boolean(props && props.wide);
    var hintText = readTavernPageSwitchHintText(!wide);

    function showHint(event) {
      var button = event && event.currentTarget;
      if (!button) return;
      showTavernPageSwitchHint(button, hintText);
    }

    function hideHint() {
      hideTavernPageSwitchHint();
    }

    function onToggleCollapse() {
      if (typeof options.onToggleCollapse !== "function") return;
      hideTavernPageSwitchHint();
      options.onToggleCollapse();
    }

    function onContextMenu(event) {
      if (event && typeof event.preventDefault === "function") event.preventDefault();
      if (event && typeof event.stopPropagation === "function") event.stopPropagation();
      hideTavernPageSwitchHint();
      var current = readTavernPageSwitchSnapshot(service);
      if (!current.available) return;
      service.setMode(current.native ? "tavern" : "native");
    }

    return h("button", {
      type: "button",
      className: "dsh-tavern-page-switch-button dsh-tavern-page-switch-footer",
      "aria-label": snapshot.label,
      "data-dsh-tavern-page-switch": snapshot.mode,
      "data-dsh-tavern-page-switch-surface": "footer",
      onClick: onToggleCollapse,
      onMouseEnter: showHint,
      onMouseLeave: hideHint,
      onFocus: showHint,
      onBlur: hideHint,
      onContextMenu: onContextMenu
    },
      wide ? renderTavernPageSwitchNativeIcon() : null,
      h("span", { className: "dsh-tavern-page-switch-button-value", "aria-hidden": "true" }, wide ? snapshot.pageLabel : "⇄")
    );
  }

  return TavernPageSwitchButton;
}
