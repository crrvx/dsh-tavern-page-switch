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
    var touchStart = null;

    function showHint(event) {
      var button = event && event.currentTarget;
      if (!button) return;
      showTavernPageSwitchHint(button, hintText);
    }

    function hideHint() {
      hideTavernPageSwitchHint();
    }

    function onTouchStart(event) {
      touchStart = readTavernPageSwitchTouch(event, false);
    }

    function onTouchEnd(event) {
      var start = touchStart;
      touchStart = null;
      var end = readTavernPageSwitchTouch(event, true);
      if (!isTavernPageSwitchHintSwipe(start, end)) return;
      flashTavernPageSwitchHint(event && event.currentTarget, hintText);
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
      onTouchStart: onTouchStart,
      onTouchEnd: onTouchEnd,
      onContextMenu: onContextMenu
    },
      wide ? h("span", { className: "dsh-tavern-page-switch-button-label" }, snapshot.wideLabel) : null,
      h("span", { className: "dsh-tavern-page-switch-button-value", "aria-hidden": "true" }, wide ? snapshot.pageLabel : "⇄")
    );
  }

  return TavernPageSwitchButton;
}
