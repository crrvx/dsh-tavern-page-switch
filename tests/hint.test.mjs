import assert from "node:assert/strict";
import test from "node:test";
import { loadClientContext, makeDomDocument, makeWindow } from "./helpers.mjs";

function makeButton(doc) {
  const button = doc.createElement("button");
  button.setAttribute("type", "button");
  doc.body.appendChild(button);
  return button;
}

test("one hint node follows the active button and hides again", async () => {
  const doc = makeDomDocument();
  const context = await loadClientContext({ doc, hint: true });
  const button = makeButton(doc);
  context.showTavernPageSwitchHint(button, "左击折叠左栏 · 右击切换样式");
  const hint = doc.getElementById("dsh-tavern-page-switch-hint");
  assert.ok(hint);
  assert.equal(hint.getAttribute("role"), "tooltip");
  assert.equal(hint.getAttribute("data-visible"), "true");
  assert.equal(hint.getAttribute("aria-hidden"), "false");
  assert.equal(hint.textContent, "左击折叠左栏 · 右击切换样式");
  assert.equal(button.getAttribute("aria-describedby"), "dsh-tavern-page-switch-hint");
  assert.equal(doc.querySelectorAll("[data-dsh-tavern-page-switch-hint]").length, 1);

  const other = makeButton(doc);
  context.showTavernPageSwitchHint(other, "左击展开左栏 · 右击切换样式");
  assert.equal(doc.querySelectorAll("[data-dsh-tavern-page-switch-hint]").length, 1);
  assert.equal(button.getAttribute("aria-describedby"), null);
  assert.equal(other.getAttribute("aria-describedby"), "dsh-tavern-page-switch-hint");
  assert.match(hint.textContent, /左击展开左栏/);

  context.hideTavernPageSwitchHint();
  assert.equal(hint.getAttribute("data-visible"), "false");
  assert.equal(hint.getAttribute("aria-hidden"), "true");
  assert.equal(other.getAttribute("aria-describedby"), null);
});

test("hover and focus show the hint", async () => {
  const doc = makeDomDocument();
  const win = makeWindow();
  const context = await loadClientContext({ doc, win, hint: true });
  const button = makeButton(doc);
  const handle = context.attachTavernPageSwitchHint(button, {
    document: doc,
    window: win,
    text: "左击折叠左栏 · 右击切换样式"
  });
  assert.equal(doc.getElementById("dsh-tavern-page-switch-hint"), null);

  button.dispatchEvent({ type: "mouseenter" });
  const hint = doc.getElementById("dsh-tavern-page-switch-hint");
  assert.equal(hint.getAttribute("data-visible"), "true");
  button.dispatchEvent({ type: "mouseleave" });
  assert.equal(hint.getAttribute("data-visible"), "false");

  button.dispatchEvent({ type: "focus" });
  assert.equal(hint.getAttribute("data-visible"), "true");
  button.dispatchEvent({ type: "blur" });
  assert.equal(hint.getAttribute("data-visible"), "false");

  handle.dispose();
  button.dispatchEvent({ type: "mouseenter" });
  assert.equal(hint.getAttribute("data-visible"), "false");
});

test("an upward swipe no longer shows the hint", async () => {
  const doc = makeDomDocument();
  const context = await loadClientContext({ doc, hint: true });
  const button = makeButton(doc);
  const handle = context.attachTavernPageSwitchHint(button, { document: doc, text: "提示" });
  button.dispatchEvent({ type: "touchstart", touches: [{ clientX: 100, clientY: 200 }] });
  button.dispatchEvent({ type: "touchend", changedTouches: [{ clientX: 102, clientY: 170 }] });
  assert.equal(doc.getElementById("dsh-tavern-page-switch-hint"), null);
  assert.equal(typeof context.flashTavernPageSwitchHint, "undefined");
  assert.equal(typeof context.isTavernPageSwitchHintSwipe, "undefined");
  assert.equal(typeof context.readTavernPageSwitchTouch, "undefined");
  handle.dispose();
});

test("hint is placed above the button and flips below near the viewport top", async () => {
  const doc = makeDomDocument();
  const win = makeWindow();
  win.innerWidth = 340;
  const context = await loadClientContext({ doc, win, hint: true });
  const button = makeButton(doc);
  let rect = { width: 30, height: 28, left: 100, top: 200, right: 130, bottom: 228 };
  button.getBoundingClientRect = () => rect;
  context.showTavernPageSwitchHint(button, "提示");
  const hint = doc.getElementById("dsh-tavern-page-switch-hint");
  hint.style = {};
  context.showTavernPageSwitchHint(button, "提示");
  assert.equal(hint.getAttribute("data-placement"), "above");
  assert.equal(hint.style.left, "115px");
  assert.equal(hint.style.top, "192px");

  rect = { width: 30, height: 28, left: 100, top: 10, right: 130, bottom: 38 };
  context.showTavernPageSwitchHint(button, "提示");
  assert.equal(hint.getAttribute("data-placement"), "below");
  assert.equal(hint.style.top, "46px");

  hint.offsetWidth = 200;
  win.innerWidth = 150;
  context.showTavernPageSwitchHint(button, "提示");
  assert.equal(hint.style.left, "75px", "narrow viewports center the hint instead of clipping it");
});
