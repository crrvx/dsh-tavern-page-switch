// SPDX-License-Identifier: AGPL-3.0-or-later
var TAVERN_PAGE_SWITCH_MOBILE_ACTIVE_CLASS = "dsh-tavern-page-switch-mobile-row-active";
var TAVERN_PAGE_SWITCH_MOBILE_BUTTON_CLASS = "dsh-tavern-page-switch-mobile-button";
var TAVERN_PAGE_SWITCH_MOBILE_ROW_SELECTOR = '[data-mobile-nav="drawer-actions"]';

function createTavernPageSwitchMobileRow(options) {
  options = options || {};
  var doc = options.document;
  var win = options.window || (doc && doc.defaultView);
  var service = options.service;
  var button = null;
  var labelNode = null;
  var valueNode = null;
  var active = false;
  var disposed = false;
  var started = false;
  var unsubscribe = null;
  var observer = null;
  var hint = null;

  function readSnapshot() {
    return readTavernPageSwitchSnapshot(service);
  }

  function setActive(next) {
    if (!doc || !doc.body || !doc.body.classList) return;
    var has = doc.body.classList.contains(TAVERN_PAGE_SWITCH_MOBILE_ACTIVE_CLASS);
    if (next && !has) doc.body.classList.add(TAVERN_PAGE_SWITCH_MOBILE_ACTIVE_CLASS);
    if (!next && has) doc.body.classList.remove(TAVERN_PAGE_SWITCH_MOBILE_ACTIVE_CLASS);
    active = Boolean(next);
  }

  function applySnapshot(element, snapshot) {
    element.setAttribute("data-dsh-tavern-page-switch", snapshot.mode);
    element.setAttribute("aria-label", snapshot.label);
    setTavernPageSwitchText(labelNode, snapshot.wideLabel);
    setTavernPageSwitchText(valueNode, snapshot.pageLabel);
  }

  function handleClick() {
    if (typeof options.onToggleCollapse !== "function") return;
    if (hint && typeof hint.hide === "function") hint.hide();
    options.onToggleCollapse();
  }

  function handleContextMenu(event) {
    if (event && typeof event.preventDefault === "function") event.preventDefault();
    if (event && typeof event.stopPropagation === "function") event.stopPropagation();
    if (hint && typeof hint.hide === "function") hint.hide();
    var snapshot = readSnapshot();
    if (!snapshot.available) return;
    service.setMode(snapshot.native ? "tavern" : "native");
    sync();
  }

  function createButton() {
    var element = doc.createElement("button");
    element.type = "button";
    element.className = "dsh-tavern-page-switch-button " + TAVERN_PAGE_SWITCH_MOBILE_BUTTON_CLASS;
    element.setAttribute("data-dsh-tavern-page-switch-surface", "mobile-row");
    labelNode = doc.createElement("span");
    labelNode.className = "dsh-tavern-page-switch-button-label";
    valueNode = doc.createElement("span");
    valueNode.className = "dsh-tavern-page-switch-button-value";
    valueNode.setAttribute("aria-hidden", "true");
    element.appendChild(labelNode);
    element.appendChild(valueNode);
    element.addEventListener("click", handleClick);
    element.addEventListener("contextmenu", handleContextMenu);
    hint = attachTavernPageSwitchHint(element, {
      document: doc,
      window: win,
      text: readTavernPageSwitchHintText(false)
    });
    return element;
  }

  function removeButton() {
    if (hint && typeof hint.dispose === "function") hint.dispose();
    hint = null;
    if (button && button.parentNode) button.parentNode.removeChild(button);
    button = null;
    labelNode = null;
    valueNode = null;
    setActive(false);
  }

  function sync() {
    if (disposed) return;
    var snapshot = readSnapshot();
    var row = doc.querySelector ? doc.querySelector(TAVERN_PAGE_SWITCH_MOBILE_ROW_SELECTOR) : null;
    if (!row || !snapshot.available) {
      removeButton();
      return;
    }
    if (!button) button = createButton();
    var last = row.lastElementChild || (row.children && row.children[row.children.length - 1]) || null;
    if (button.parentNode !== row || button !== last) {
      row.appendChild(button);
    }
    applySnapshot(button, snapshot);
    setActive(true);
  }

  function start() {
    if (started || disposed) return;
    started = true;
    if (service && typeof service.subscribe === "function") {
      unsubscribe = service.subscribe(function () { sync(); });
    }
    if (win && typeof win.MutationObserver === "function" && doc.body) {
      observer = new win.MutationObserver(function () { sync(); });
      observer.observe(doc.body, { childList: true, subtree: true });
    }
    sync();
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    setActive(false);
    if (typeof unsubscribe === "function") unsubscribe();
    unsubscribe = null;
    if (observer && typeof observer.disconnect === "function") observer.disconnect();
    observer = null;
    removeButton();
  }

  if (!doc || !doc.body || typeof doc.createElement !== "function" || typeof doc.querySelector !== "function") {
    return { start: function () {}, sync: function () {}, dispose: function () {}, getButton: function () { return null; }, isActive: function () { return false; } };
  }

  start();
  return {
    start: start,
    sync: sync,
    dispose: dispose,
    getButton: function () { return button; },
    isActive: function () { return active; }
  };
}
