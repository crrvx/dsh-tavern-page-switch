// SPDX-License-Identifier: AGPL-3.0-or-later
var TAVERN_PAGE_SWITCH_HINT_ID = "dsh-tavern-page-switch-hint";
var TAVERN_PAGE_SWITCH_HINT_CLASS = "dsh-tavern-page-switch-hint";
var TAVERN_PAGE_SWITCH_HINT_HIDE_DELAY = 2500;
var TAVERN_PAGE_SWITCH_HINT_SWIPE_DISTANCE = 24;
var TAVERN_PAGE_SWITCH_HINT_SWIPE_SLOP = 48;
var tavernPageSwitchHintState = null;

function readTavernPageSwitchHintText(collapsed) {
  return collapsed
    ? "左击切换样式 · 右击展开左栏"
    : "左击切换样式 · 右击折叠左栏";
}

function clearTavernPageSwitchHintTimer(state) {
  if (!state || state.timer === null || state.timer === undefined) return;
  var win = state.window;
  if (win && typeof win.clearTimeout === "function") win.clearTimeout(state.timer);
  else if (typeof clearTimeout === "function") clearTimeout(state.timer);
  state.timer = null;
}

function scheduleTavernPageSwitchHintHide(state, delay) {
  if (!state) return;
  var win = state.window;
  var run = function () {
    state.timer = null;
    hideTavernPageSwitchHint(state.document);
  };
  if (win && typeof win.setTimeout === "function") state.timer = win.setTimeout(run, delay);
  else if (typeof setTimeout === "function") state.timer = setTimeout(run, delay);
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
    target: null,
    timer: null
  };
  return tavernPageSwitchHintState;
}

function showTavernPageSwitchHint(button, text) {
  var doc = (button && button.ownerDocument) || (typeof document !== "undefined" ? document : null);
  var state = getTavernPageSwitchHint(doc);
  if (!state) return;
  clearTavernPageSwitchHintTimer(state);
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
  clearTavernPageSwitchHintTimer(state);
  setTavernPageSwitchHintVisible(state, false);
}

function flashTavernPageSwitchHint(button, text, options) {
  options = options || {};
  var doc = options.document || (button && button.ownerDocument) || null;
  var win = options.window || (doc && doc.defaultView) || null;
  var state = getTavernPageSwitchHint(doc);
  if (!state) return;
  if (!state.window && win) state.window = win;
  showTavernPageSwitchHint(button, text);
  scheduleTavernPageSwitchHintHide(state, TAVERN_PAGE_SWITCH_HINT_HIDE_DELAY);
}

function readTavernPageSwitchTouch(event, end) {
  if (!event) return null;
  var list = null;
  var changed = event.changedTouches && event.changedTouches.length ? event.changedTouches : null;
  var active = !end && event.touches && event.touches.length ? event.touches : null;
  if (end) list = changed || (event.touches && event.touches.length ? event.touches : null);
  else list = active || changed;
  if (!list || !list.length) return null;
  var touch = list[list.length - 1] || list[0];
  if (!touch || typeof touch.clientX !== "number" || typeof touch.clientY !== "number") return null;
  return { x: touch.clientX, y: touch.clientY, pointerType: "touch" };
}

function isTavernPageSwitchHintSwipe(start, end) {
  if (!start || !end) return false;
  if (start.pointerType === "mouse") return false;
  var dy = start.y - end.y;
  var dx = Math.abs(start.x - end.x);
  return dy >= TAVERN_PAGE_SWITCH_HINT_SWIPE_DISTANCE && dx <= TAVERN_PAGE_SWITCH_HINT_SWIPE_SLOP;
}

function attachTavernPageSwitchHint(button, options) {
  options = options || {};
  var doc = options.document || (button && button.ownerDocument) || null;
  var win = options.window || (doc && doc.defaultView) || null;
  var text = options.text || "";
  var touchStart = null;
  var disposed = false;

  function show() {
    if (disposed) return;
    showTavernPageSwitchHint(button, text);
  }

  function hide() {
    if (disposed) return;
    hideTavernPageSwitchHint(doc);
  }

  function onTouchStart(event) {
    touchStart = readTavernPageSwitchTouch(event, false);
  }

  function onTouchEnd(event) {
    var start = touchStart;
    touchStart = null;
    if (disposed) return;
    if (!isTavernPageSwitchHintSwipe(start, readTavernPageSwitchTouch(event, true))) return;
    flashTavernPageSwitchHint(button, text, { document: doc, window: win });
  }

  function onTouchCancel() {
    touchStart = null;
  }

  if (!button || typeof button.addEventListener !== "function") {
    return { show: function () {}, hide: function () {}, dispose: function () {} };
  }

  button.addEventListener("mouseenter", show);
  button.addEventListener("mouseleave", hide);
  button.addEventListener("focus", show);
  button.addEventListener("blur", hide);
  button.addEventListener("touchstart", onTouchStart);
  button.addEventListener("touchend", onTouchEnd);
  button.addEventListener("touchcancel", onTouchCancel);

  return {
    show: show,
    hide: hide,
    dispose: function () {
      if (disposed) return;
      disposed = true;
      hideTavernPageSwitchHint(doc);
      touchStart = null;
      button.removeEventListener("mouseenter", show);
      button.removeEventListener("mouseleave", hide);
      button.removeEventListener("focus", show);
      button.removeEventListener("blur", hide);
      button.removeEventListener("touchstart", onTouchStart);
      button.removeEventListener("touchend", onTouchEnd);
      button.removeEventListener("touchcancel", onTouchCancel);
    }
  };
}
