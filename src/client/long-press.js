// SPDX-License-Identifier: AGPL-3.0-or-later
var TAVERN_PAGE_SWITCH_LONG_PRESS_SELECTORS = [".dsh-tavern-side-collapse", "[data-sidebar-toggle]"];
var TAVERN_PAGE_SWITCH_LONG_PRESS_DELAY = 400;
var TAVERN_PAGE_SWITCH_LONG_PRESS_SLOP = 10;
var TAVERN_PAGE_SWITCH_TOUCH_SLOP = 24;
var TAVERN_PAGE_SWITCH_CLICK_MUTE_MS = 800;
var TAVERN_PAGE_SWITCH_CONTEXT_MENU_MUTE_MS = 1500;
var TAVERN_PAGE_SWITCH_NOTICE_MS = 1800;

function findTavernPageSwitchLongPressTarget(node) {
  if (!node) return null;
  var index;
  if (typeof node.closest === "function") {
    for (index = 0; index < TAVERN_PAGE_SWITCH_LONG_PRESS_SELECTORS.length; index += 1) {
      var hit = node.closest(TAVERN_PAGE_SWITCH_LONG_PRESS_SELECTORS[index]);
      if (hit) return hit;
    }
    return null;
  }
  var current = node;
  while (current) {
    if (typeof current.matches === "function") {
      for (index = 0; index < TAVERN_PAGE_SWITCH_LONG_PRESS_SELECTORS.length; index += 1) {
        if (current.matches(TAVERN_PAGE_SWITCH_LONG_PRESS_SELECTORS[index])) return current;
      }
    }
    current = current.parentNode;
  }
  return null;
}

function createTavernPageSwitchLongPress(options) {
  options = options || {};
  var doc = options.document;
  var win = options.window || (doc && doc.defaultView);
  var service = options.service;
  var host = win && typeof win.addEventListener === "function" ? win : doc;
  // Touch-capable devices use native TouchEvent as the primary channel for touches:
  // the system long-press or a host gesture can cancel PointerEvent early while the finger is still down,
  // which would otherwise abort the timer. Pointer events remain for mouse and pen (and for no-TouchEvent fallback).
  var nativeTouch = Boolean(win && "ontouchstart" in win);
  var disposed = false;
  var started = false;
  var activePress = null;
  var suppressClick = false;
  var suppressClickTimer = null;
  var contextMenuGuardUntil = 0;
  var contextMenuTarget = null;
  var gestureSwitched = false;
  var notice = null;
  var noticeTimer = null;

  function readSnapshot() {
    var snapshot = service && typeof service.getSnapshot === "function" ? service.getSnapshot() : null;
    var available = Boolean(snapshot && snapshot.available);
    var mode = snapshot && snapshot.mode === "native" ? "native" : "tavern";
    return { available: available, mode: mode, native: mode === "native" };
  }

  function readNow() {
    if (win && win.performance && typeof win.performance.now === "function") return win.performance.now();
    return Date.now();
  }

  function schedule(callback, delay) {
    if (win && typeof win.setTimeout === "function") return win.setTimeout(callback, delay);
    if (typeof setTimeout === "function") return setTimeout(callback, delay);
    return null;
  }

  function unschedule(id) {
    if (id === null || id === undefined) return;
    if (win && typeof win.clearTimeout === "function") win.clearTimeout(id);
    else if (typeof clearTimeout === "function") clearTimeout(id);
  }

  function blockEvent(event) {
    if (!event) return;
    if (typeof event.preventDefault === "function") event.preventDefault();
    if (typeof event.stopPropagation === "function") event.stopPropagation();
    if (typeof event.stopImmediatePropagation === "function") event.stopImmediatePropagation();
  }

  function clearSuppressClickTimer() {
    if (suppressClickTimer === null) return;
    unschedule(suppressClickTimer);
    suppressClickTimer = null;
  }

  function clearPressTimer(press) {
    if (!press || press.timer === null || press.timer === undefined) return;
    unschedule(press.timer);
    press.timer = null;
  }

  function cancelActivePress() {
    if (!activePress) return;
    clearPressTimer(activePress);
    activePress = null;
  }

  function clearGestureState() {
    cancelActivePress();
    suppressClick = false;
    clearSuppressClickTimer();
    contextMenuGuardUntil = 0;
    contextMenuTarget = null;
    gestureSwitched = false;
  }

  function muteFollowingClick() {
    suppressClick = true;
    clearSuppressClickTimer();
    suppressClickTimer = schedule(function () {
      suppressClickTimer = null;
      suppressClick = false;
    }, TAVERN_PAGE_SWITCH_CLICK_MUTE_MS);
  }

  function showSwitchUnavailable() {
    if (!doc || !doc.body || typeof doc.createElement !== "function") return;
    if (!notice) {
      notice = doc.createElement("div");
      notice.id = "dsh-tavern-page-switch-notice";
      notice.className = "dsh-tavern-page-switch-notice";
      if (typeof notice.setAttribute === "function") {
        notice.setAttribute("role", "status");
        notice.setAttribute("aria-live", "polite");
        notice.setAttribute("data-visible", "false");
      }
      doc.body.appendChild(notice);
    }
    notice.textContent = "当前无法切换样式";
    if (typeof notice.setAttribute === "function") notice.setAttribute("data-visible", "true");
    if (noticeTimer !== null) unschedule(noticeTimer);
    noticeTimer = schedule(function () {
      noticeTimer = null;
      if (notice && typeof notice.setAttribute === "function") notice.setAttribute("data-visible", "false");
    }, TAVERN_PAGE_SWITCH_NOTICE_MS);
  }

  function switchStyle() {
    var snapshot = readSnapshot();
    if (!snapshot.available) return false;
    service.setMode(snapshot.native ? "tavern" : "native");
    gestureSwitched = true;
    suppressClick = true;
    return true;
  }

  function triggerPress(press) {
    if (!press || press.triggered) return;
    press.triggered = true;
    clearPressTimer(press);
    if (activePress === press) activePress = null;
    if (!switchStyle()) {
      if (typeof console !== "undefined" && console.warn) {
        console.warn("[dsh-tavern-page-switch] long press cannot switch style: sidebar entries are unavailable");
      }
      showSwitchUnavailable();
    }
  }

  function findTouch(list, id) {
    if (!list) return null;
    for (var index = 0; index < list.length; index += 1) {
      if (list[index].identifier === id) return list[index];
    }
    return null;
  }

  function startPress(source, id, pointerType, target, x, y) {
    cancelActivePress();
    suppressClick = false;
    clearSuppressClickTimer();
    contextMenuGuardUntil = readNow() + TAVERN_PAGE_SWITCH_CONTEXT_MENU_MUTE_MS;
    contextMenuTarget = target;
    gestureSwitched = false;
    var press = {
      source: source,
      id: id,
      pointerType: pointerType,
      target: target,
      startX: x,
      startY: y,
      startedAt: readNow(),
      moved: false,
      triggered: false,
      timer: null
    };
    activePress = press;
    press.timer = schedule(function () {
      if (activePress !== press || press.moved) return;
      triggerPress(press);
    }, TAVERN_PAGE_SWITCH_LONG_PRESS_DELAY);
  }

  function onPointerDown(event) {
    if (!event) return;
    if (nativeTouch && event.pointerType === "touch") return;
    if (event.isPrimary === false) {
      if (activePress) clearGestureState();
      return;
    }
    if (event.pointerType === "mouse") {
      clearGestureState();
      return;
    }
    var target = findTavernPageSwitchLongPressTarget(event.target);
    if (!target) {
      clearGestureState();
      return;
    }
    startPress(
      "pointer",
      event.pointerId,
      event.pointerType || "",
      target,
      typeof event.clientX === "number" ? event.clientX : 0,
      typeof event.clientY === "number" ? event.clientY : 0
    );
  }

  function onPointerMove(event) {
    if (!event || !activePress || activePress.source !== "pointer" || event.pointerId !== activePress.id || activePress.triggered) return;
    var x = typeof event.clientX === "number" ? event.clientX : 0;
    var y = typeof event.clientY === "number" ? event.clientY : 0;
    var dx = x - activePress.startX;
    var dy = y - activePress.startY;
    if (dx * dx + dy * dy > TAVERN_PAGE_SWITCH_LONG_PRESS_SLOP * TAVERN_PAGE_SWITCH_LONG_PRESS_SLOP) {
      activePress.moved = true;
      clearPressTimer(activePress);
    }
  }

  function onPointerUp(event) {
    if (!event || !activePress || activePress.source !== "pointer" || event.pointerId !== activePress.id) return;
    var press = activePress;
    clearPressTimer(press);
    activePress = null;
    if (!press.triggered && !press.moved && readNow() - press.startedAt >= TAVERN_PAGE_SWITCH_LONG_PRESS_DELAY) {
      triggerPress(press);
      return;
    }
    if (!press.triggered) suppressClick = false;
  }

  function onTouchStart(event) {
    if (!event) return;
    var changed = event.changedTouches;
    if (!changed || changed.length !== 1) return;
    if (event.touches && event.touches.length > 1) {
      cancelActivePress();
      return;
    }
    var touch = changed[0];
    var target = findTavernPageSwitchLongPressTarget(event.target);
    if (!target) {
      clearGestureState();
      return;
    }
    startPress(
      "touch",
      touch.identifier,
      "touch",
      target,
      typeof touch.clientX === "number" ? touch.clientX : 0,
      typeof touch.clientY === "number" ? touch.clientY : 0
    );
  }

  function onTouchMove(event) {
    if (!event || !activePress || activePress.source !== "touch") return;
    var touch = findTouch(event.touches, activePress.id) || findTouch(event.changedTouches, activePress.id);
    if (!touch) return;
    // While the press owns the finger, do not hand the gesture over to page scrolling.
    if (event.cancelable) event.preventDefault();
    if (activePress.triggered) return;
    var x = typeof touch.clientX === "number" ? touch.clientX : 0;
    var y = typeof touch.clientY === "number" ? touch.clientY : 0;
    var dx = x - activePress.startX;
    var dy = y - activePress.startY;
    if (dx * dx + dy * dy > TAVERN_PAGE_SWITCH_TOUCH_SLOP * TAVERN_PAGE_SWITCH_TOUCH_SLOP) {
      activePress.moved = true;
      clearPressTimer(activePress);
    }
  }

  function onTouchEnd(event) {
    if (!event || !activePress || activePress.source !== "touch") return;
    var ended = findTouch(event.changedTouches, activePress.id)
      || (event.touches && event.touches.length === 0);
    if (!ended) return;
    var press = activePress;
    clearPressTimer(press);
    activePress = null;
    if (!press.triggered && !press.moved && readNow() - press.startedAt >= TAVERN_PAGE_SWITCH_LONG_PRESS_DELAY) {
      triggerPress(press);
      return;
    }
    if (!press.triggered) {
      suppressClick = false;
      return;
    }
    muteFollowingClick();
    if (event.cancelable) event.preventDefault();
  }

  function onClick(event) {
    if (!suppressClick) return;
    suppressClick = false;
    clearSuppressClickTimer();
    blockEvent(event);
  }

  function onContextMenu(event) {
    if (!event) return;
    var press = activePress;
    if (!press && readNow() >= contextMenuGuardUntil) return;
    blockEvent(event);
    if (press) {
      if (!press.moved && !press.triggered) triggerPress(press);
      return;
    }
    if (gestureSwitched) return;
    if (!contextMenuTarget || findTavernPageSwitchLongPressTarget(event.target) !== contextMenuTarget) return;
    if (switchStyle()) muteFollowingClick();
  }

  var handlers = [
    ["pointerdown", onPointerDown, true],
    ["pointermove", onPointerMove, true],
    ["pointerup", onPointerUp, true],
    ["click", onClick, true],
    ["contextmenu", onContextMenu, true]
  ];
  // A long press still starts when the pages are unavailable: the timer then
  // reports "cannot switch" on screen instead of silently doing nothing.
  // pointercancel/touchcancel are deliberately ignored: Android WebView and host
  // apps cancel a still-held touch when the system long-press or a native gesture
  // takes over. The timer must keep running in that case; a real end before the
  // threshold still cancels the press, and movement past the slop still aborts it.
  if (nativeTouch) {
    handlers.push(
      ["touchstart", onTouchStart, { capture: true, passive: true }],
      ["touchmove", onTouchMove, { capture: true, passive: false }],
      ["touchend", onTouchEnd, { capture: true, passive: false }]
    );
  }

  function start() {
    if (started || disposed) return;
    started = true;
    for (var index = 0; index < handlers.length; index += 1) {
      host.addEventListener(handlers[index][0], handlers[index][1], handlers[index][2]);
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    clearGestureState();
    if (noticeTimer !== null) {
      unschedule(noticeTimer);
      noticeTimer = null;
    }
    if (notice && notice.parentNode && typeof notice.parentNode.removeChild === "function") {
      try { notice.parentNode.removeChild(notice); } catch (error) {}
    }
    notice = null;
    if (started) {
      for (var index = 0; index < handlers.length; index += 1) {
        host.removeEventListener(handlers[index][0], handlers[index][1], handlers[index][2]);
      }
    }
    started = false;
  }

  if (!doc || !host || typeof host.addEventListener !== "function" || typeof host.removeEventListener !== "function") {
    return { start: function () {}, dispose: function () {}, isActive: function () { return false; } };
  }

  start();
  return {
    start: start,
    dispose: dispose,
    isActive: function () { return Boolean(activePress); }
  };
}
