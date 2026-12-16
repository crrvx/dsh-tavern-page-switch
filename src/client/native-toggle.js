// SPDX-License-Identifier: AGPL-3.0-or-later
var TAVERN_PAGE_SWITCH_NATIVE_TOGGLE_SELECTOR = "[data-sidebar-toggle]";

function createTavernPageSwitchNativeToggle(options) {
  options = options || {};
  var doc = options.document;
  var service = options.service;
  var attached = [];
  var disposed = false;
  var started = false;
  var observer = null;

  function readSnapshot() {
    return readTavernPageSwitchSnapshot(service);
  }

  function handleContextMenu(event) {
    if (event && typeof event.preventDefault === "function") event.preventDefault();
    if (event && typeof event.stopPropagation === "function") event.stopPropagation();
    var snapshot = readSnapshot();
    if (!snapshot.available) return;
    service.setMode(snapshot.native ? "tavern" : "native");
  }

  function detachStale(nodes) {
    var next = [];
    for (var index = 0; index < attached.length; index += 1) {
      var record = attached[index];
      if (nodes.indexOf(record.element) !== -1) {
        next.push(record);
        continue;
      }
      if (typeof record.element.removeEventListener === "function") {
        record.element.removeEventListener("contextmenu", record.handler);
      }
    }
    attached = next;
  }

  function hasElement(element) {
    for (var index = 0; index < attached.length; index += 1) {
      if (attached[index].element === element) return true;
    }
    return false;
  }

  function sync() {
    if (disposed || !doc || typeof doc.querySelectorAll !== "function") return;
    var found = doc.querySelectorAll(TAVERN_PAGE_SWITCH_NATIVE_TOGGLE_SELECTOR);
    var nodes = [];
    for (var index = 0; index < found.length; index += 1) nodes.push(found[index]);
    detachStale(nodes);
    for (var position = 0; position < nodes.length; position += 1) {
      var element = nodes[position];
      if (!element || hasElement(element) || typeof element.addEventListener !== "function") continue;
      element.addEventListener("contextmenu", handleContextMenu);
      attached.push({ element: element, handler: handleContextMenu });
    }
  }

  function start() {
    if (started || disposed) return;
    started = true;
    if (win && typeof win.MutationObserver === "function" && doc && doc.body) {
      observer = new win.MutationObserver(function () { sync(); });
      observer.observe(doc.body, { childList: true, subtree: true });
    }
    sync();
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (observer && typeof observer.disconnect === "function") observer.disconnect();
    observer = null;
    for (var index = 0; index < attached.length; index += 1) {
      var record = attached[index];
      if (typeof record.element.removeEventListener === "function") {
        record.element.removeEventListener("contextmenu", record.handler);
      }
    }
    attached = [];
  }

  if (!doc || !doc.body || typeof doc.querySelectorAll !== "function") {
    return { start: function () {}, sync: function () {}, dispose: function () {}, getAttachedCount: function () { return 0; } };
  }

  var win = options.window || (doc && doc.defaultView);
  start();
  return {
    start: start,
    sync: sync,
    dispose: dispose,
    getAttachedCount: function () { return attached.length; }
  };
}
