import { t } from "./messages.mjs";

export const MAX_CONVERSATIONS = 20;
export const MAX_MESSAGES = 50;
const TITLE_CHARS = 60;

const memoryStorage = () => {
  const data = new Map();
  return { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => void data.set(k, String(v)), removeItem: (k) => void data.delete(k) };
};

function pickStorage(storage) {
  try {
    const s = storage ?? globalThis.localStorage;
    if (!s) return memoryStorage();
    s.getItem("chat-ui:probe");
    return s;
  } catch {
    return memoryStorage();
  }
}

const isQuotaError = (e) => e && (e.name === "QuotaExceededError" || e.code === 22 || e.code === 1014);
let lastStamp = 0;
const stamp = () => {
  lastStamp = Math.max(Date.now(), lastStamp + 1);
  return new Date(lastStamp).toISOString();
};
const makeId = () => `c_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export const titleOf = (messages, lang = "vi") => {
  const first = messages.find((m) => m.role === "user");
  if (!first) return t(lang, "untitled");
  const text = first.text.replace(/\s+/g, " ").trim();
  return text.length > TITLE_CHARS ? `${text.slice(0, TITLE_CHARS)}…` : text;
};

export function createConversationStore({ storageKey = "chat-ui", storage, maxConversations = MAX_CONVERSATIONS, language = "vi", legacySession = typeof sessionStorage === "undefined" ? null : sessionStorage } = {}) {
  let store = pickStorage(storage);
  const memory = memoryStorage();
  const key = (suffix) => `${storageKey}:v2:${suffix}`;
  const listeners = new Set();
  const emit = () => listeners.forEach((fn) => fn());

  const read = (k) => {
    try { return JSON.parse(store.getItem(k) ?? "null"); } catch { return null; }
  };
  const write = (k, value, retries = 3) => {
    const text = JSON.stringify(value);
    try { store.setItem(k, text); return; } catch (e) {
      if (isQuotaError(e) && retries > 0 && dropOldest(k)) return write(k, value, retries - 1);
      store = memory;
      store.setItem(k, text);
    }
  };
  const readIndex = () => {
    const raw = read(key("index"));
    if (raw && raw.v === 2 && Array.isArray(raw.items)) return raw;
    return { v: 2, active: null, items: [] };
  };
  const writeIndex = (index) => write(key("index"), index);
  function dropOldest(skipKey) {
    const index = readIndex();
    const victim = [...index.items].filter((i) => i.id !== index.active).sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))[0];
    if (!victim || key(`c:${victim.id}`) === skipKey) return false;
    try { store.removeItem(key(`c:${victim.id}`)); } catch { /* ignore */ }
    index.items = index.items.filter((i) => i.id !== victim.id);
    try { store.setItem(key("index"), JSON.stringify(index)); } catch { /* ignore */ }
    return true;
  }
  const readConversation = (id) => {
    const c = read(key(`c:${id}`));
    return c && c.id === id && Array.isArray(c.messages) ? c : null;
  };

  function migrate() {
    try {
      if (store.getItem(key("migrated")) === "1" || !legacySession) return;
      const raw = JSON.parse(legacySession.getItem("chat:v1") ?? "null");
      store.setItem(key("migrated"), "1");
      if (raw?.version === 1 && Array.isArray(raw.messages) && raw.messages.length) {
        const id = create();
        replace(id, raw.messages.slice(-MAX_MESSAGES));
        setThread(id, typeof raw.threadId === "string" ? raw.threadId : null);
      }
      legacySession.removeItem("chat:v1");
    } catch { /* an unreadable legacy session is ignored */ }
  }

  function create() {
    const index = readIndex();
    const now = stamp();
    const id = makeId();
    index.items.unshift({ id, title: titleOf([], language), threadId: null, createdAt: now, updatedAt: now, count: 0 });
    index.active = id;
    while (index.items.length > maxConversations) {
      const victim = [...index.items].filter((i) => i.id !== index.active).sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))[0];
      if (!victim) break;
      index.items = index.items.filter((i) => i.id !== victim.id);
      try { store.removeItem(key(`c:${victim.id}`)); } catch { /* ignore */ }
    }
    write(key(`c:${id}`), { v: 2, id, threadId: null, messages: [] });
    writeIndex(index);
    emit();
    return id;
  }
  function touch(id, mutate) {
    const conversation = readConversation(id);
    if (!conversation) return null;
    mutate(conversation);
    conversation.messages = conversation.messages.slice(-MAX_MESSAGES);
    write(key(`c:${id}`), conversation);
    const index = readIndex();
    const item = index.items.find((i) => i.id === id);
    if (item) {
      item.updatedAt = stamp();
      item.count = conversation.messages.length;
      item.threadId = conversation.threadId;
      item.title = titleOf(conversation.messages, language);
      index.items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      writeIndex(index);
    }
    emit();
    return conversation;
  }
  function append(id, message) { return touch(id, (c) => c.messages.push(message)); }
  function replace(id, messages) { return touch(id, (c) => { c.messages = [...messages]; }); }
  function setThread(id, threadId) { return touch(id, (c) => { c.threadId = threadId; }); }
  function remove(id) {
    const index = readIndex();
    index.items = index.items.filter((i) => i.id !== id);
    if (index.active === id) index.active = index.items[0]?.id ?? null;
    try { store.removeItem(key(`c:${id}`)); } catch { /* ignore */ }
    writeIndex(index);
    emit();
  }
  function clearAll() {
    for (const item of readIndex().items) { try { store.removeItem(key(`c:${item.id}`)); } catch { /* ignore */ } }
    writeIndex({ v: 2, active: null, items: [] });
    emit();
  }
  function setActive(id) {
    const index = readIndex();
    if (!index.items.some((i) => i.id === id)) return;
    index.active = id;
    writeIndex(index);
    emit();
  }
  function subscribe(fn) {
    listeners.add(fn);
    const onStorage = (e) => { if (!e.key || e.key.startsWith(`${storageKey}:v2:`)) fn(); };
    globalThis.addEventListener?.("storage", onStorage);
    return () => { listeners.delete(fn); globalThis.removeEventListener?.("storage", onStorage); };
  }

  migrate();
  return {
    list: () => [...readIndex().items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    activeId: () => readIndex().active,
    get: readConversation,
    create, setActive, append, replace, setThread, remove, clearAll, subscribe,
  };
}
