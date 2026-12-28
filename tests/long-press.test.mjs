import assert from "node:assert/strict";
import test from "node:test";
import { loadClientContext, makeDomDocument, makeWindow } from "./helpers.mjs";

function touchEvent(type, target, extra) {
  return Object.assign({
    type,
    target,
    pointerId: 1,
    pointerType: "touch",
    clientX: 10,
    clientY: 10,
    isPrimary: true,
    defaultPrevented: false,
    propagationStopped: false,
    immediateStopped: false,
    preventDefault() { this.defaultPrevented = true; },
    stopPropagation() { this.propagationStopped = true; },
    stopImmediatePropagation() { this.immediateStopped = true; }
  }, extra || {});
}

function nativeTouchEvent(type, target, extra) {
  const rest = Object.assign({}, extra || {});
  const touch = Object.assign({ identifier: 1, clientX: 10, clientY: 10 }, rest.touch || {});
  delete rest.touch;
  const changedTouches = rest.changedTouches || [touch];
  const touches = Object.prototype.hasOwnProperty.call(rest, "touches") ? rest.touches : changedTouches;
  return Object.assign({
    type,
    target,
    changedTouches,
    touches,
    cancelable: true,
    defaultPrevented: false,
    propagationStopped: false,
    immediateStopped: false,
    preventDefault() { this.defaultPrevented = true; },
    stopPropagation() { this.propagationStopped = true; },
    stopImmediatePropagation() { this.immediateStopped = true; }
  }, rest, { changedTouches, touches });
}

async function setup(options) {
  options = options || {};
  const win = makeWindow();
  if (options.touch) win.ontouchstart = null;
  const doc = makeDomDocument();
  const context = await loadClientContext({
    win,
    doc,
    longPress: true,
    nativeToggle: Boolean(options.nativeToggle)
  });
  const service = context.createTavernPageSwitchStore({ document: doc, window: win });
  service.setAvailable(true);
  if (options.mode) service.setMode(options.mode);
  const button = doc.createElement("button");
  if (options.host) button.setAttribute("data-sidebar-toggle", "");
  else button.setAttribute("class", "dsh-tavern-side-collapse");
  doc.body.appendChild(button);
  let nativeToggle = null;
  if (options.nativeToggle) {
    nativeToggle = context.createTavernPageSwitchNativeToggle({ document: doc, window: win, service });
  }
  const controller = context.createTavernPageSwitchLongPress({ document: doc, window: win, service });
  return { win, doc, service, button, controller, nativeToggle };
}

function cleanup(t, env) {
  t.after(function () {
    env.controller.dispose();
    if (env.nativeToggle) env.nativeToggle.dispose();
    env.service.dispose();
  });
}

test("long press on a child of the mobile collapse button switches style and swallows the click", async (t) => {
  const env = await setup();
  cleanup(t, env);
  const child = env.doc.createElement("span");
  env.button.appendChild(child);
  env.win.dispatchEvent(touchEvent("pointerdown", child));
  env.win.advanceTime(399);
  assert.equal(env.service.getMode(), "tavern");
  env.win.advanceTime(1);
  assert.equal(env.service.getMode(), "native");
  env.win.dispatchEvent(touchEvent("pointerup", child));
  const click = touchEvent("click", child);
  env.win.dispatchEvent(click);
  assert.equal(click.defaultPrevented, true);
  assert.equal(click.propagationStopped, true);
  assert.equal(click.immediateStopped, true);
  assert.equal(env.service.getMode(), "native");
  env.win.dispatchEvent(touchEvent("pointerdown", child, { pointerId: 2 }));
  env.win.advanceTime(100);
  env.win.dispatchEvent(touchEvent("pointerup", child, { pointerId: 2 }));
  const nextClick = touchEvent("click", child);
  env.win.dispatchEvent(nextClick);
  assert.equal(nextClick.defaultPrevented, false);
  assert.equal(env.service.getMode(), "native");
});

test("a short tap leaves the collapse button click to the host", async (t) => {
  const env = await setup();
  cleanup(t, env);
  env.win.dispatchEvent(touchEvent("pointerdown", env.button));
  env.win.advanceTime(300);
  env.win.dispatchEvent(touchEvent("pointerup", env.button));
  const click = touchEvent("click", env.button);
  env.win.dispatchEvent(click);
  assert.equal(click.defaultPrevented, false);
  assert.equal(click.propagationStopped, false);
  assert.equal(env.service.getMode(), "tavern");
});

test("moving the finger cancels the long press", async (t) => {
  const env = await setup();
  cleanup(t, env);
  env.win.dispatchEvent(touchEvent("pointerdown", env.button));
  env.win.advanceTime(100);
  env.win.dispatchEvent(touchEvent("pointermove", env.button, { clientX: 25 }));
  env.win.advanceTime(1000);
  assert.equal(env.service.getMode(), "tavern");
  env.win.dispatchEvent(touchEvent("pointerup", env.button));
  const click = touchEvent("click", env.button);
  env.win.dispatchEvent(click);
  assert.equal(click.defaultPrevented, false);
});

test("pointercancel does not abort a still-held press", async (t) => {
  const env = await setup();
  cleanup(t, env);
  env.win.dispatchEvent(touchEvent("pointerdown", env.button));
  env.win.advanceTime(300);
  env.win.dispatchEvent(touchEvent("pointercancel", env.button));
  env.win.advanceTime(100);
  assert.equal(env.service.getMode(), "native");
  env.win.advanceTime(1000);
  assert.equal(env.service.getMode(), "native");
  const click = touchEvent("click", env.button);
  env.win.dispatchEvent(click);
  assert.equal(click.defaultPrevented, true);
});

test("a cancel followed by an early release still counts as a tap", async (t) => {
  const env = await setup();
  cleanup(t, env);
  env.win.dispatchEvent(touchEvent("pointerdown", env.button));
  env.win.advanceTime(100);
  env.win.dispatchEvent(touchEvent("pointercancel", env.button));
  env.win.advanceTime(100);
  env.win.dispatchEvent(touchEvent("pointerup", env.button));
  env.win.advanceTime(1000);
  assert.equal(env.service.getMode(), "tavern");
  const click = touchEvent("click", env.button);
  env.win.dispatchEvent(click);
  assert.equal(click.defaultPrevented, false);
});

test("the host toggle's touch long press switches once even when contextmenu fires first", async (t) => {
  const env = await setup({ host: true, mode: "native", nativeToggle: true });
  cleanup(t, env);
  assert.equal(env.service.getMode(), "native");
  env.win.dispatchEvent(touchEvent("pointerdown", env.button));
  env.win.advanceTime(450);
  const menu = touchEvent("contextmenu", env.button);
  env.win.dispatchEvent(menu);
  assert.equal(menu.defaultPrevented, true);
  assert.equal(menu.propagationStopped, true);
  assert.equal(env.service.getMode(), "tavern");
  env.win.advanceTime(1000);
  assert.equal(env.service.getMode(), "tavern");
});

test("mouse presses and right clicks keep their existing behavior", async (t) => {
  const env = await setup({ host: true, mode: "native" });
  cleanup(t, env);
  env.win.dispatchEvent(touchEvent("pointerdown", env.button, { pointerType: "mouse" }));
  env.win.advanceTime(1000);
  env.win.dispatchEvent(touchEvent("pointerup", env.button, { pointerType: "mouse" }));
  assert.equal(env.service.getMode(), "native");
  const menu = touchEvent("contextmenu", env.button, { pointerType: "mouse" });
  env.win.dispatchEvent(menu);
  assert.equal(menu.defaultPrevented, false);
  assert.equal(menu.propagationStopped, false);
});

test("an unavailable page reports the failed switch on long press", async (t) => {
  const env = await setup({ mode: "native" });
  cleanup(t, env);
  env.service.setAvailable(false);
  env.win.dispatchEvent(touchEvent("pointerdown", env.button));
  env.win.advanceTime(1000);
  assert.equal(env.service.getMode(), "native");
  const notice = env.doc.getElementById("dsh-tavern-page-switch-notice");
  assert.ok(notice);
  assert.equal(notice.textContent, "当前无法切换样式");
  assert.equal(notice.getAttribute("data-visible"), "true");
  const menu = touchEvent("contextmenu", env.button);
  env.win.dispatchEvent(menu);
  assert.equal(menu.defaultPrevented, true);
});

test("a context menu after an aborted touch sequence still switches once and mutes the click", async (t) => {
  const env = await setup({ host: true, mode: "native", nativeToggle: true });
  cleanup(t, env);
  env.win.dispatchEvent(touchEvent("pointerdown", env.button));
  env.win.advanceTime(300);
  env.win.dispatchEvent(touchEvent("pointercancel", env.button));
  env.win.advanceTime(200);
  const menu = touchEvent("contextmenu", env.button);
  env.win.dispatchEvent(menu);
  assert.equal(menu.defaultPrevented, true);
  assert.equal(menu.propagationStopped, true);
  assert.equal(env.service.getMode(), "tavern");
  const second = touchEvent("contextmenu", env.button);
  env.win.dispatchEvent(second);
  assert.equal(second.defaultPrevented, true);
  assert.equal(env.service.getMode(), "tavern");
  const click = touchEvent("click", env.button);
  env.win.dispatchEvent(click);
  assert.equal(click.defaultPrevented, true);
  assert.equal(env.service.getMode(), "tavern");
});

test("a context menu after the timer long press is blocked without switching twice", async (t) => {
  const env = await setup();
  cleanup(t, env);
  env.win.dispatchEvent(touchEvent("pointerdown", env.button));
  env.win.advanceTime(500);
  env.win.dispatchEvent(touchEvent("pointerup", env.button));
  assert.equal(env.service.getMode(), "native");
  const menu = touchEvent("contextmenu", env.button);
  env.win.dispatchEvent(menu);
  assert.equal(menu.defaultPrevented, true);
  assert.equal(env.service.getMode(), "native");
});

test("native touch long press survives a pointercancel on a touch-capable device", async (t) => {
  const env = await setup({ touch: true, host: true, mode: "native" });
  cleanup(t, env);
  env.win.dispatchEvent(touchEvent("pointerdown", env.button));
  env.win.dispatchEvent(nativeTouchEvent("touchstart", env.button));
  env.win.advanceTime(300);
  env.win.dispatchEvent(touchEvent("pointercancel", env.button));
  env.win.advanceTime(200);
  assert.equal(env.service.getMode(), "tavern");
  const end = nativeTouchEvent("touchend", env.button, { touches: [] });
  env.win.dispatchEvent(end);
  const click = touchEvent("click", env.button);
  env.win.dispatchEvent(click);
  assert.equal(click.defaultPrevented, true);
  assert.equal(env.service.getMode(), "tavern");
});

test("native touch short tap leaves the collapse button click to the host", async (t) => {
  const env = await setup({ touch: true });
  cleanup(t, env);
  env.win.dispatchEvent(nativeTouchEvent("touchstart", env.button));
  env.win.advanceTime(200);
  const end = nativeTouchEvent("touchend", env.button, { touches: [] });
  env.win.dispatchEvent(end);
  assert.equal(end.defaultPrevented, false);
  const click = touchEvent("click", env.button);
  env.win.dispatchEvent(click);
  assert.equal(click.defaultPrevented, false);
  assert.equal(env.service.getMode(), "tavern");
});

test("native touch tolerates finger jitter but cancels past the touch slop", async (t) => {
  const env = await setup({ touch: true });
  cleanup(t, env);
  env.win.dispatchEvent(nativeTouchEvent("touchstart", env.button));
  env.win.advanceTime(100);
  env.win.dispatchEvent(nativeTouchEvent("touchmove", env.button, { touch: { clientX: 25 } }));
  env.win.advanceTime(400);
  assert.equal(env.service.getMode(), "native");
  env.win.dispatchEvent(nativeTouchEvent("touchend", env.button, { touches: [] }));
  env.win.advanceTime(1000);
  env.win.dispatchEvent(nativeTouchEvent("touchstart", env.button, { touch: { identifier: 2 } }));
  env.win.advanceTime(100);
  env.win.dispatchEvent(nativeTouchEvent("touchmove", env.button, { touch: { identifier: 2, clientX: 40 } }));
  env.win.advanceTime(1000);
  assert.equal(env.service.getMode(), "native");
  env.win.dispatchEvent(nativeTouchEvent("touchend", env.button, { touches: [] }));
});

test("native touch contextmenu before the timer switches once and does not fire again", async (t) => {
  const env = await setup({ touch: true, mode: "native" });
  cleanup(t, env);
  env.win.dispatchEvent(nativeTouchEvent("touchstart", env.button));
  env.win.advanceTime(450);
  const menu = touchEvent("contextmenu", env.button);
  env.win.dispatchEvent(menu);
  assert.equal(menu.defaultPrevented, true);
  assert.equal(env.service.getMode(), "tavern");
  env.win.advanceTime(1000);
  assert.equal(env.service.getMode(), "tavern");
  env.win.dispatchEvent(nativeTouchEvent("touchend", env.button, { touches: [] }));
});

test("native touchcancel does not abort a still-held press", async (t) => {
  const env = await setup({ touch: true });
  cleanup(t, env);
  env.win.dispatchEvent(nativeTouchEvent("touchstart", env.button));
  env.win.advanceTime(300);
  env.win.dispatchEvent(nativeTouchEvent("touchcancel", env.button, { touches: [] }));
  env.win.advanceTime(100);
  assert.equal(env.service.getMode(), "native");
  env.win.advanceTime(1000);
  assert.equal(env.service.getMode(), "native");
  const click = touchEvent("click", env.button);
  env.win.dispatchEvent(click);
  assert.equal(click.defaultPrevented, true);
});

test("native touchcancel followed by an early release does not switch", async (t) => {
  const env = await setup({ touch: true });
  cleanup(t, env);
  env.win.dispatchEvent(nativeTouchEvent("touchstart", env.button));
  env.win.advanceTime(100);
  env.win.dispatchEvent(nativeTouchEvent("touchcancel", env.button, { touches: [] }));
  env.win.advanceTime(100);
  env.win.dispatchEvent(nativeTouchEvent("touchend", env.button, { touches: [] }));
  env.win.advanceTime(1000);
  assert.equal(env.service.getMode(), "tavern");
});

test("a new touch after a canceled press still starts a fresh long press", async (t) => {
  const env = await setup({ touch: true });
  cleanup(t, env);
  env.win.dispatchEvent(nativeTouchEvent("touchstart", env.button, { touch: { identifier: 1 } }));
  env.win.advanceTime(100);
  env.win.dispatchEvent(nativeTouchEvent("touchcancel", env.button, { touches: [] }));
  env.win.dispatchEvent(nativeTouchEvent("touchstart", env.button, { touch: { identifier: 2 } }));
  env.win.advanceTime(400);
  assert.equal(env.service.getMode(), "native");
});

test("dispose detaches the window listeners and cancels a pending press", async (t) => {
  const env = await setup();
  t.after(function () { env.service.dispose(); });
  env.win.dispatchEvent(touchEvent("pointerdown", env.button));
  env.controller.dispose();
  env.win.advanceTime(1000);
  assert.equal(env.service.getMode(), "tavern");
  assert.equal(env.win.listenerCount("pointerdown"), 0);
  assert.equal(env.win.listenerCount("contextmenu"), 0);
  assert.equal(env.win.pendingTimerCount(), 0);
});
