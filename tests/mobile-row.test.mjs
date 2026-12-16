import assert from "node:assert/strict";
import test from "node:test";
import { loadClientContext, makeDomDocument, makeWindow } from "./helpers.mjs";

async function setup(options) {
  options = options || {};
  const doc = makeDomDocument();
  const win = makeWindow();
  const context = await loadClientContext({ doc, win, mobileRow: true });
  const service = context.createTavernPageSwitchStore({ document: doc, window: win });
  if (options.available !== false) service.setAvailable(true);
  let row = null;
  if (options.kind === "drawer-actions") {
    row = doc.createElement("div");
    row.setAttribute("data-mobile-nav", "drawer-actions");
    const sessionLog = doc.createElement("button");
    sessionLog.setAttribute("data-mobile-nav", "session-log");
    row.appendChild(sessionLog);
    doc.body.appendChild(row);
  } else if (options.kind === "update-actions") {
    const frame = doc.createElement("div");
    frame.setAttribute("data-mobile-nav", "frame");
    row = doc.createElement("div");
    row.className = "dsh-tavern-update-actions";
    const off = doc.createElement("button");
    row.appendChild(off);
    frame.appendChild(row);
    doc.body.appendChild(frame);
  }
  const controller = context.createTavernPageSwitchMobileRow({
    document: doc,
    window: win,
    service,
    onToggleCollapse: options.onToggleCollapse
  });
  return { context, doc, win, service, row, controller };
}

test("mobile drawer actions row gets a click-only icon switch", async () => {
  let collapsed = 0;
  const { doc, service, row, controller } = await setup({ kind: "drawer-actions", onToggleCollapse: () => { collapsed += 1; } });
  const button = controller.getButton();
  assert.ok(button);
  assert.equal(button.parentNode, row);
  assert.equal(row.children[row.children.length - 1], button);
  assert.equal(button.getAttribute("data-dsh-tavern-page-switch-surface"), "mobile-row");
  assert.match(button.className, /dsh-tavern-page-switch-mobile-button/);
  assert.equal(doc.body.classList.contains("dsh-tavern-page-switch-mobile-row-active"), true);
  assert.equal(button.children.length, 1);
  assert.equal(button.children[0].tagName, "SVG");
  assert.equal(button.children[0].getAttribute("data-icon"), "dsw-icon-panel-left-outline-regular");
  assert.equal(button.getAttribute("aria-label"), "当前“酒馆”，点击切换到“原生”");

  button.click();
  assert.equal(service.getMode(), "native");
  assert.equal(collapsed, 0);
  assert.equal(button.getAttribute("data-dsh-tavern-page-switch"), "native");
  assert.match(button.getAttribute("aria-label"), /原生/);
  button.click();
  assert.equal(service.getMode(), "tavern");
  assert.equal(collapsed, 0);

  const hint = doc.getElementById("dsh-tavern-page-switch-hint");
  assert.equal(hint, null, "no hint is attached to the mobile switch");
  let prevented = 0;
  button.dispatchEvent({ type: "contextmenu", preventDefault() { prevented += 1; }, stopPropagation() {} });
  assert.equal(prevented, 0);
  assert.equal(service.getMode(), "tavern");

  controller.dispose();
  assert.equal(controller.getButton(), null);
  assert.equal(doc.body.classList.contains("dsh-tavern-page-switch-mobile-row-active"), false);
});

test("dsh-web-mobile bottom row mounts the switch in the update actions row", async () => {
  const { doc, service, row, controller } = await setup({ kind: "update-actions" });
  const button = controller.getButton();
  assert.ok(button);
  assert.equal(button.parentNode, row);
  assert.equal(row.children[row.children.length - 1], button);
  assert.equal(doc.body.classList.contains("dsh-tavern-page-switch-mobile-row-active"), true);
  button.click();
  assert.equal(service.getMode(), "native");
  button.click();
  assert.equal(service.getMode(), "tavern");
  controller.dispose();
});

test("mobile switch is inert without a mobile row or availability", async () => {
  const noRow = await setup({});
  assert.equal(noRow.controller.getButton(), null);
  assert.equal(noRow.doc.body.classList.contains("dsh-tavern-page-switch-mobile-row-active"), false);

  const unavailable = await setup({ kind: "drawer-actions", available: false });
  assert.equal(unavailable.controller.getButton(), null);
  unavailable.service.setAvailable(true);
  unavailable.controller.sync();
  assert.ok(unavailable.controller.getButton());
  unavailable.service.setAvailable(false);
  unavailable.controller.sync();
  assert.equal(unavailable.controller.getButton(), null);
});

test("mobile switch returns to the row end and never duplicates", async () => {
  const { doc, row, controller } = await setup({ kind: "drawer-actions" });
  const button = controller.getButton();
  const late = doc.createElement("button");
  row.appendChild(late);
  controller.sync();
  controller.sync();
  assert.equal(row.children[row.children.length - 1], button);
  assert.equal(row.querySelectorAll('[data-dsh-tavern-page-switch-surface="mobile-row"]').length, 1);
  assert.equal(doc.body.classList.contains("dsh-tavern-page-switch-mobile-row-active"), true);
});
