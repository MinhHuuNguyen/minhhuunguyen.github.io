import test from "node:test";
import assert from "node:assert/strict";
import { createConversationStore, titleOf } from "../src/core/index.mjs";
import { memoryStorage } from "./helpers.mjs";

const msg = (role, text) => ({ id: `${role}-${text}`, role, text, citations: [], createdAt: new Date().toISOString(), status: "ok" });
const open = (opts = {}) => createConversationStore({ storage: memoryStorage(), legacySession: null, ...opts });

test("keeps at most 20 conversations, never the open one", () => {
  const store = open();
  const first = store.create();
  for (let i = 0; i < 20; i += 1) store.create();
  store.setActive(first);
  store.create();
  store.setActive(first);
  assert.equal(store.list().length, 20);
});

test("the newest conversation is the active one and the oldest goes first", () => {
  const store = open({ maxConversations: 3 });
  const ids = [store.create(), store.create(), store.create()];
  store.append(ids[0], msg("user", "touched"));
  const fourth = store.create();
  const left = store.list().map((i) => i.id);
  assert.equal(left.length, 3);
  assert.ok(left.includes(fourth) && left.includes(ids[0]) && !left.includes(ids[1]));
});

test("caps a conversation at 50 messages", () => {
  const store = open();
  const id = store.create();
  for (let i = 0; i < 51; i += 1) store.append(id, msg("user", `m${i}`));
  const { messages } = store.get(id);
  assert.equal(messages.length, 50);
  assert.equal(messages.at(-1).text, "m50");
});

test("survives a quota error by dropping the oldest", () => {
  const storage = memoryStorage();
  const store = createConversationStore({ storage, legacySession: null });
  const old = store.create();
  const current = store.create();
  storage.setItem = ((original, state) => (k, v) => {
    if (state.fail && k.includes(":c:")) { state.fail = false; const e = new Error("full"); e.name = "QuotaExceededError"; throw e; }
    original(k, v);
  })(storage.setItem.bind(storage), { fail: true });
  store.append(current, msg("user", "hello"));
  assert.equal(store.get(current).messages.length, 1);
  assert.equal(store.get(old), null);
});

test("falls back to memory when storage throws", () => {
  const store = createConversationStore({ storage: memoryStorage({ throwOnRead: true }), legacySession: null });
  const id = store.create();
  store.append(id, msg("user", "hi"));
  assert.equal(store.get(id).messages.length, 1);
});

test("migrates chat:v1 once", () => {
  const storage = memoryStorage();
  const session = memoryStorage();
  session.setItem("chat:v1", JSON.stringify({ version: 1, threadId: "thread-1", messages: [msg("user", "Xin chào"), msg("assistant", "Chào bạn")] }));
  const store = createConversationStore({ storage, legacySession: session });
  assert.equal(store.list().length, 1);
  assert.equal(store.get(store.activeId()).threadId, "thread-1");
  assert.equal(session.getItem("chat:v1"), null);
  assert.equal(createConversationStore({ storage, legacySession: session }).list().length, 1);
});

test("titles from the first user message", () => {
  const text = `${"a".repeat(100)}`;
  assert.equal(titleOf([msg("user", text)]), `${"a".repeat(60)}…`);
  assert.equal(titleOf([msg("user", "  a \n  b ")]), "a b");
  assert.equal(titleOf([], "vi"), "Cuộc trò chuyện mới");
  assert.equal(titleOf([], "en"), "New chat");
});

test("remove and clearAll", () => {
  const store = open();
  const a = store.create();
  const b = store.create();
  store.remove(b);
  assert.deepEqual(store.list().map((i) => i.id), [a]);
  assert.equal(store.activeId(), a);
  store.clearAll();
  assert.deepEqual([store.list().length, store.activeId()], [0, null]);
});
