import assert from "node:assert/strict";
import test from "node:test";
import { loadClientContext, makeDomDocument, makeWindow } from "./helpers.mjs";

async function setup(options) {
  options = options || {};
  const doc = makeDomDocument();
  const win = makeWindow();
  const context = await loadClientContext({ doc, win, nativeToggle: true });
  const service = context.createTavernPageSwitchStore({ document: doc, window: win });
  if (options.available !== false) service.setAvailable(true);
  let toggle = null;
  if (options.toggle !== false) {
    toggle = doc.createElement("button");
    toggle.setAttribute("data-sidebar-toggle", "");
    toggle.setAttribute("aria-label", "收起侧边栏");
    const icon = doc.createElement("span");
    toggle.appendChild(icon);
    doc.body.appendChild(toggle);
  }
  const controller = context.createTavernPageSwitchNativeToggle({ document: doc, window: win, service });
  return { context, doc, win, service, toggle, controller };
}

test("host sidebar toggle keeps its display and switches style on right click", async () => {
  const { service, toggle, controller } = await setup();
  const beforeClass = toggle.className;
  let prevented = 0;
  let stopped = 0;
  toggle.dispatchEvent({
    type: "contextmenu",
    preventDefault() { prevented += 1; },
    stopPropagation() { stopped += 1; }
  });
  assert.equal(prevented, 1);
  assert.equal(stopped, 1);
  assert.equal(service.getMode(), "native");
  assert.equal(toggle.className, beforeClass);
  assert.equal(toggle.children.length, 1);
  assert.equal(toggle.getAttribute("aria-label"), "收起侧边栏");
  toggle.dispatchEvent({ type: "contextmenu", preventDefault() {}, stopPropagation() {} });
  assert.equal(service.getMode(), "tavern");
  controller.dispose();
});

test("left click on the host toggle stays with the host handler", async () => {
  const { service, toggle, controller } = await setup();
  let hostClicks = 0;
  toggle.addEventListener("click", () => { hostClicks += 1; });
  toggle.click();
  assert.equal(hostClicks, 1);
  assert.equal(service.getMode(), "tavern");
  controller.dispose();
});

test("unavailable pages keep right click on the host toggle inert", async () => {
  const { service, toggle, controller } = await setup({ available: false });
  let prevented = 0;
  toggle.dispatchEvent({ type: "contextmenu", preventDefault() { prevented += 1; }, stopPropagation() {} });
  assert.equal(prevented, 1);
  assert.equal(service.getMode(), "tavern");
  controller.dispose();
});

test("a re-rendered host toggle is rebound and dispose detaches it", async () => {
  const { doc, service, toggle, controller } = await setup();
  const replacement = doc.createElement("button");
  replacement.setAttribute("data-sidebar-toggle", "");
  doc.body.removeChild(toggle);
  doc.body.appendChild(replacement);
  controller.sync();
  assert.equal(controller.getAttachedCount(), 1);
  toggle.dispatchEvent({ type: "contextmenu", preventDefault() {}, stopPropagation() {} });
  assert.equal(service.getMode(), "tavern");
  replacement.dispatchEvent({ type: "contextmenu", preventDefault() {}, stopPropagation() {} });
  assert.equal(service.getMode(), "native");
  controller.dispose();
  replacement.dispatchEvent({ type: "contextmenu", preventDefault() {}, stopPropagation() {} });
  assert.equal(service.getMode(), "native");
  assert.equal(controller.getAttachedCount(), 0);
});
