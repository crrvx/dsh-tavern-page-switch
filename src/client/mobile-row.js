// SPDX-License-Identifier: AGPL-3.0-or-later
var TAVERN_PAGE_SWITCH_MOBILE_ACTIVE_CLASS = "dsh-tavern-page-switch-mobile-row-active";
var TAVERN_PAGE_SWITCH_MOBILE_BUTTON_CLASS = "dsh-tavern-page-switch-mobile-button";
var TAVERN_PAGE_SWITCH_MOBILE_LEGACY_ROW_SELECTOR = '[data-mobile-nav="drawer-actions"]';
var TAVERN_PAGE_SWITCH_MOBILE_FRAME_SELECTOR = '[data-mobile-nav="frame"]';
var TAVERN_PAGE_SWITCH_MOBILE_UPDATE_ACTIONS_SELECTOR = ".dsh-tavern-update-actions";
var TAVERN_PAGE_SWITCH_MOBILE_FOOTER_ROW_SELECTOR = '[class*="sidebarCol"] [class*="triggerRow"]';

function findTavernPageSwitchMobileRow(doc) {
  if (!doc || typeof doc.querySelector !== "function") return null;
  var legacy = doc.querySelector(TAVERN_PAGE_SWITCH_MOBILE_LEGACY_ROW_SELECTOR);
  if (legacy) return legacy;
  if (!doc.querySelector(TAVERN_PAGE_SWITCH_MOBILE_FRAME_SELECTOR)) return null;
  var actions = doc.querySelector(TAVERN_PAGE_SWITCH_MOBILE_UPDATE_ACTIONS_SELECTOR);
  if (actions) return actions;
  return doc.querySelector(TAVERN_PAGE_SWITCH_MOBILE_FOOTER_ROW_SELECTOR);
}

function readTavernPageSwitchMobileLabel(snapshot) {
  return snapshot.native
    ? "当前“原生”，点击切换到“酒馆”"
    : "当前“酒馆”，点击切换到“原生”";
}

function createTavernPageSwitchMobileRow(options) {
  options = options || {};
  var doc = options.document;
  var win = options.window || (doc && doc.defaultView);
  var service = options.service;
  var button = null;
  var iconNode = null;
  var active = false;
  var disposed = false;
  var started = false;
  var unsubscribe = null;
  var observer = null;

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
    element.setAttribute("aria-label", readTavernPageSwitchMobileLabel(snapshot));
  }

  function handleClick() {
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
    iconNode = createTavernPageSwitchNativeIcon(doc);
    element.appendChild(iconNode);
    element.addEventListener("click", handleClick);
    return element;
  }

  function removeButton() {
    if (button && button.parentNode) button.parentNode.removeChild(button);
    button = null;
    iconNode = null;
    setActive(false);
  }

  function sync() {
    if (disposed) return;
    var snapshot = readSnapshot();
    var row = findTavernPageSwitchMobileRow(doc);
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
