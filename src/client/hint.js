// SPDX-License-Identifier: AGPL-3.0-or-later
var TAVERN_PAGE_SWITCH_HINT_ID = "dsh-tavern-page-switch-hint";
var TAVERN_PAGE_SWITCH_HINT_CLASS = "dsh-tavern-page-switch-hint";
var tavernPageSwitchHintState = null;

function readTavernPageSwitchHintText(collapsed) {
  return collapsed
    ? "左击展开左栏 · 右击切换样式"
    : "左击折叠左栏 · 右击切换样式";
}

function detachTavernPageSwitchHintTarget(state) {
  if (!state) return;
  var target = state.target;
  state.target = null;
  if (target && typeof target.removeAttribute === "function") target.removeAttribute("aria-describedby");
}

function setTavernPageSwitchHintVisible(state, visible) {
  if (!state || !state.node) return;
  var node = state.node;
  node.setAttribute("data-visible", visible ? "true" : "false");
  node.setAttribute("aria-hidden", visible ? "false" : "true");
  if (!visible) detachTavernPageSwitchHintTarget(state);
}

function placeTavernPageSwitchHint(state, button) {
  var node = state && state.node;
  if (!node || !node.style || typeof node.style !== "object") return;
  if (!button || typeof button.getBoundingClientRect !== "function") return;
  var rect = button.getBoundingClientRect();
  if (!rect) return;
  var width = typeof rect.width === "number" ? rect.width : 0;
  var top = typeof rect.top === "number" ? rect.top : 0;
  var left = (typeof rect.left === "number" ? rect.left : 0) + width / 2;
  var placement = "above";
  var hintTop = top - 8;
  if (top < 44) {
    placement = "below";
    hintTop = (typeof rect.bottom === "number" ? rect.bottom : 0) + 8;
  }
  var win = state.window || (state.document && state.document.defaultView) || null;
  if (win && typeof win.innerWidth === "number" && win.innerWidth > 0) {
    var hintWidth = typeof node.offsetWidth === "number" ? node.offsetWidth : 0;
    var edge = 8 + hintWidth / 2;
    if (edge * 2 > win.innerWidth) left = win.innerWidth / 2;
    else left = Math.max(edge, Math.min(win.innerWidth - edge, left));
  }
  node.setAttribute("data-placement", placement);
  node.style.left = left + "px";
  node.style.top = hintTop + "px";
}

function getTavernPageSwitchHint(doc) {
  if (!doc || !doc.body || typeof doc.createElement !== "function") return null;
  if (typeof doc.body.appendChild !== "function") return null;
  if (tavernPageSwitchHintState && tavernPageSwitchHintState.document === doc) return tavernPageSwitchHintState;
  var node = doc.createElement("div");
  node.id = TAVERN_PAGE_SWITCH_HINT_ID;
  node.className = TAVERN_PAGE_SWITCH_HINT_CLASS;
  node.setAttribute("role", "tooltip");
  node.setAttribute("data-dsh-tavern-page-switch-hint", "true");
  node.setAttribute("data-visible", "false");
  node.setAttribute("data-placement", "above");
  node.setAttribute("aria-hidden", "true");
  doc.body.appendChild(node);
  tavernPageSwitchHintState = {
    document: doc,
    window: doc.defaultView || (typeof window !== "undefined" ? window : null),
    node: node,
    target: null
  };
  return tavernPageSwitchHintState;
}

function showTavernPageSwitchHint(button, text) {
  var doc = (button && button.ownerDocument) || (typeof document !== "undefined" ? document : null);
  var state = getTavernPageSwitchHint(doc);
  if (!state) return;
  var node = state.node;
  var content = text === undefined || text === null ? "" : String(text);
  if (node.textContent !== content) node.textContent = content;
  detachTavernPageSwitchHintTarget(state);
  state.target = button || null;
  if (button && typeof button.setAttribute === "function") button.setAttribute("aria-describedby", TAVERN_PAGE_SWITCH_HINT_ID);
  placeTavernPageSwitchHint(state, button);
  setTavernPageSwitchHintVisible(state, true);
}

function hideTavernPageSwitchHint(doc) {
  var state = tavernPageSwitchHintState;
  if (!state) return;
  if (doc && state.document !== doc) return;
  setTavernPageSwitchHintVisible(state, false);
}

function attachTavernPageSwitchHint(button, options) {
  options = options || {};
  var doc = options.document || (button && button.ownerDocument) || null;
  var text = options.text || "";
  var disposed = false;

  function show() {
    if (disposed) return;
    showTavernPageSwitchHint(button, text);
  }

  function hide() {
    if (disposed) return;
    hideTavernPageSwitchHint(doc);
  }

  if (!button || typeof button.addEventListener !== "function") {
    return { show: function () {}, hide: function () {}, dispose: function () {} };
  }

  button.addEventListener("mouseenter", show);
  button.addEventListener("mouseleave", hide);
  button.addEventListener("focus", show);
  button.addEventListener("blur", hide);

  return {
    show: show,
    hide: hide,
    dispose: function () {
      if (disposed) return;
      disposed = true;
      hideTavernPageSwitchHint(doc);
      button.removeEventListener("mouseenter", show);
      button.removeEventListener("mouseleave", hide);
      button.removeEventListener("focus", show);
      button.removeEventListener("blur", hide);
    }
  };
}
