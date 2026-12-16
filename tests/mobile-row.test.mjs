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
  if (options.row !== false) {
    row = doc.createElement("div");
    row.setAttribute("data-mobile-nav", "drawer-actions");
    const explorer = doc.createElement("button");
    explorer.setAttribute("data-mobile-nav", "explorer");
    const sessionLog = doc.createElement("button");
    sessionLog.setAttribute("data-mobile-nav", "session-log");
    row.appendChild(explorer);
    row.appendChild(sessionLog);
    doc.body.appendChild(row);
  }
  const controller = context.createTavernPageSwitchMobileRow({
    document: doc,
    window: win,
    service,
    onToggleCollapse: options.onToggleCollapse
  });
  return { context, doc, win, service, row, controller };
}

test("mobile drawer actions row gets the switch after the session log button", async () => {
  let collapsed = 0;
  const { doc, service, row, controller } = await setup({ onToggleCollapse: () => { collapsed += 1; } });
  const button = controller.getButton();
  assert.ok(button);
  assert.equal(button.parentNode, row);
  assert.equal(row.children[row.children.length - 1], button);
  assert.equal(button.getAttribute("data-dsh-tavern-page-switch-surface"), "mobile-row");
  assert.match(button.className, /dsh-tavern-page-switch-mobile-button/);
  assert.equal(doc.body.classList.contains("dsh-tavern-page-switch-mobile-row-active"), true);
  assert.equal(button.children[0].tagName, "SVG");
  assert.equal(button.children[0].getAttribute("data-icon"), "dsw-icon-panel-left-outline-regular");
  assert.equal(button.children[0].children[0].getAttribute("href"), "#dsw-icon-panel-left-outline-regular");
  assert.equal(button.children[1].textContent, "酒馆");

  button.click();
  assert.equal(collapsed, 1);
  assert.equal(service.getMode(), "tavern");

  let prevented = 0;
  let stopped = 0;
  button.dispatchEvent({
    type: "contextmenu",
    preventDefault() { prevented += 1; },
    stopPropagation() { stopped += 1; }
  });
  assert.equal(service.getMode(), "native");
  assert.equal(prevented, 1);
  assert.equal(stopped, 1);
  assert.equal(button.children[1].textContent, "原生");
  assert.match(button.getAttribute("aria-label"), /原生/);

  controller.dispose();
  assert.equal(controller.getButton(), null);
  assert.equal(doc.body.classList.contains("dsh-tavern-page-switch-mobile-row-active"), false);
});

test("mobile switch is inert without the drawer actions row or availability", async () => {
  const noRow = await setup({ row: false });
  assert.equal(noRow.controller.getButton(), null);
  assert.equal(noRow.doc.body.classList.contains("dsh-tavern-page-switch-mobile-row-active"), false);

  const unavailable = await setup({ available: false });
  assert.equal(unavailable.controller.getButton(), null);
  unavailable.service.setAvailable(true);
  unavailable.controller.sync();
  assert.ok(unavailable.controller.getButton());
  unavailable.service.setAvailable(false);
  unavailable.controller.sync();
  assert.equal(unavailable.controller.getButton(), null);
});

test("mobile switch returns to the row end and never duplicates", async () => {
  const { doc, row, controller } = await setup();
  const button = controller.getButton();
  const late = doc.createElement("button");
  row.appendChild(late);
  controller.sync();
  controller.sync();
  assert.equal(row.children[row.children.length - 1], button);
  assert.equal(row.querySelectorAll('[data-dsh-tavern-page-switch-surface="mobile-row"]').length, 1);
  assert.equal(doc.body.classList.contains("dsh-tavern-page-switch-mobile-row-active"), true);
});

test("mobile switch collapses on left click and switches style on right click", async () => {
  let collapsed = 0;
  const { doc, service, controller } = await setup({ onToggleCollapse: () => { collapsed += 1; } });
  const button = controller.getButton();
  button.dispatchEvent({ type: "mouseenter" });
  const hint = doc.getElementById("dsh-tavern-page-switch-hint");
  assert.ok(hint);
  assert.match(hint.textContent, /左击折叠左栏/);
  assert.match(hint.textContent, /右击切换样式/);
  button.click();
  assert.equal(collapsed, 1);
  assert.equal(service.getMode(), "tavern");
  button.dispatchEvent({ type: "contextmenu", preventDefault() {}, stopPropagation() {} });
  assert.equal(service.getMode(), "native");
  controller.dispose();
});
