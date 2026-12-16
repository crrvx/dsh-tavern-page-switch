import assert from "node:assert/strict";
import test from "node:test";
import { loadClientContext, makeDocument, makeDomDocument, makeReact, makeWindow } from "./helpers.mjs";

function childrenOf(tree) {
  const children = tree.props.children;
  if (Array.isArray(children)) return children.filter((child) => child !== null && child !== undefined);
  if (children === null || children === undefined) return [];
  return [children];
}

test("button renders nothing until both pages are available", async () => {
  const win = makeWindow();
  const doc = makeDocument();
  const react = makeReact();
  const context = await loadClientContext({ win, doc, react, button: true });
  const store = context.createTavernPageSwitchStore({ window: win, document: doc });
  const Button = context.createTavernPageSwitchButton(store);
  assert.equal(Button({ wide: true }), null);
  store.setAvailable(true);
  assert.notEqual(Button({ wide: true }), null);
});

test("footer button subscribes to store updates through the snapshot hook", async () => {
  const win = makeWindow();
  const doc = makeDocument();
  const react = makeReact();
  const context = await loadClientContext({ win, doc, react, button: true });
  const store = context.createTavernPageSwitchStore({ window: win, document: doc });
  store.setAvailable(true);
  const baseSubscribe = store.subscribe.bind(store);
  let subscribed = 0;
  store.subscribe = function (listener) {
    subscribed += 1;
    return baseSubscribe(listener);
  };
  let hookCalls = 0;
  react.useSyncExternalStore = function (subscribe, getSnapshot) {
    hookCalls += 1;
    subscribe(function () {});
    return getSnapshot();
  };
  const Button = context.createTavernPageSwitchButton(store);
  Button({ wide: true });
  assert.equal(hookCalls, 1);
  assert.equal(subscribed, 1);
});

test("wide button shows the current page and switches style on right click", async () => {
  const win = makeWindow();
  const doc = makeDocument();
  const react = makeReact();
  const context = await loadClientContext({ win, doc, react, button: true });
  const store = context.createTavernPageSwitchStore({ window: win, document: doc });
  store.setAvailable(true);
  let collapsed = 0;
  const Button = context.createTavernPageSwitchButton(store, { onToggleCollapse: () => { collapsed += 1; } });

  const tavernTree = Button({ wide: true });
  assert.equal(tavernTree.type, "button");
  assert.equal(tavernTree.props.className, "dsh-tavern-page-switch-button dsh-tavern-page-switch-footer");
  assert.equal(tavernTree.props["data-dsh-tavern-page-switch-surface"], "footer");
  assert.equal(tavernTree.props["data-dsh-tavern-page-switch"], "tavern");
  const tavernChildren = childrenOf(tavernTree);
  assert.equal(tavernChildren.length, 2);
  assert.equal(tavernChildren[0].type, "svg");
  assert.equal(tavernChildren[0].props["data-icon"], "dsw-icon-panel-left-outline-regular");
  assert.equal(tavernChildren[0].props.children.props.href, "#dsw-icon-panel-left-outline-regular");
  assert.equal(tavernChildren[1].props.children, "酒馆");

  tavernTree.props.onClick();
  assert.equal(collapsed, 1);
  assert.equal(store.getMode(), "tavern");

  let prevented = 0;
  let stopped = 0;
  tavernTree.props.onContextMenu({
    preventDefault() { prevented += 1; },
    stopPropagation() { stopped += 1; }
  });
  assert.equal(prevented, 1);
  assert.equal(stopped, 1);
  assert.equal(store.getMode(), "native");
  const nativeTree = Button({ wide: true });
  assert.equal(nativeTree.props["data-dsh-tavern-page-switch"], "native");
  const nativeChildren = childrenOf(nativeTree);
  assert.equal(nativeChildren[1].props.children, "原生");
  assert.match(nativeTree.props["aria-label"], /原生/);
  assert.equal(nativeTree.props.title, undefined, "the native title tooltip must be gone");

  nativeTree.props.onContextMenu({ preventDefault() {}, stopPropagation() {} });
  assert.equal(store.getMode(), "tavern");
  assert.match(Button({ wide: true }).props["aria-label"], /当前“酒馆”，右击切换到“原生”/);
  assert.equal(Button({ wide: true }).props.title, undefined);
});

test("narrow button collapses to the arrow glyph only", async () => {
  const win = makeWindow();
  const doc = makeDocument();
  const react = makeReact();
  const context = await loadClientContext({ win, doc, react, button: true });
  const store = context.createTavernPageSwitchStore({ window: win, document: doc });
  store.setAvailable(true);
  const Button = context.createTavernPageSwitchButton(store);
  const tree = Button({ wide: false });
  const children = childrenOf(tree);
  assert.equal(children.length, 1);
  assert.equal(children[0].props.children, "⇄");
});

test("legacy React without useSyncExternalStore still rerenders after a switch", async () => {
  const win = makeWindow();
  const doc = makeDocument();
  const react = makeReact({ legacy: true });
  const context = await loadClientContext({ win, doc, react, button: true });
  const store = context.createTavernPageSwitchStore({ window: win, document: doc });
  store.setAvailable(true);
  const Button = context.createTavernPageSwitchButton(store);
  const first = Button({ wide: true });
  assert.equal(first.props["data-dsh-tavern-page-switch"], "tavern");
  first.props.onContextMenu({ preventDefault() {}, stopPropagation() {} });
  assert.equal(store.getMode(), "native");
  const second = Button({ wide: true });
  assert.equal(second.props["data-dsh-tavern-page-switch"], "native");
  assert.equal(childrenOf(second)[1].props.children, "原生");
});

test("footer button collapses on left click, switches on right click and shows the hint on hover", async () => {
  const win = makeWindow();
  const doc = makeDomDocument();
  const react = makeReact();
  const context = await loadClientContext({ win, doc, react, button: true });
  const store = context.createTavernPageSwitchStore({ window: win, document: doc });
  store.setAvailable(true);
  let collapsed = 0;
  const Button = context.createTavernPageSwitchButton(store, { onToggleCollapse: () => { collapsed += 1; } });
  const tree = Button({ wide: true });
  const element = doc.createElement("button");
  doc.body.appendChild(element);

  tree.props.onMouseEnter({ currentTarget: element });
  const hint = doc.getElementById("dsh-tavern-page-switch-hint");
  assert.ok(hint);
  assert.match(hint.textContent, /左击折叠左栏/);
  assert.match(hint.textContent, /右击切换样式/);
  assert.equal(hint.getAttribute("data-visible"), "true");
  tree.props.onMouseLeave();
  assert.equal(hint.getAttribute("data-visible"), "false");

  tree.props.onClick();
  assert.equal(collapsed, 1);
  assert.equal(store.getMode(), "tavern");

  let prevented = 0;
  tree.props.onContextMenu({ preventDefault() { prevented += 1; }, stopPropagation() {} });
  assert.equal(store.getMode(), "native");
  assert.equal(prevented, 1);

  assert.equal(tree.props.onTouchStart, undefined);
  assert.equal(tree.props.onTouchEnd, undefined);
});

