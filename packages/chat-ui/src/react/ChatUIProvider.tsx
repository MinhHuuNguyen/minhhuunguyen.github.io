import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Banner, ChatContext, ChatLang, ChatMessage, ChatMode, ConversationMeta, StatusBody } from "../core/index.mjs";

// The core (transport, store, status, strings) loads in a chunk of its own once the page is idle, so a
// site that only shows the launcher pays for the provider alone.
type Core = typeof import("../core/index.mjs");
let corePromise: Promise<Core> | null = null;
const loadCore = () => (corePromise ??= import("../core/index.mjs"));
const NONE: Banner = { kind: "none" };
const WARMING_AFTER_MS = 2500;

export const MAX_CHARS = 2000;

export interface ChatUIConfig {
  mode?: ChatMode;
  apiUrl?: string;
  locale?: ChatLang;
  messages?: Partial<Record<ChatLang, Record<string, string>>>;
  suggestions?: string[];
  storageKey?: string;
  maxConversations?: number;
  onEvent?: (name: string, props?: Record<string, unknown>) => void;
  bubbleOffset?: () => number;
  onExpand?: (id: string | null) => void;
  onMinimize?: () => void;
  backHref?: string;
}

export interface OpenOptions {
  context?: ChatContext;
  message?: string;
  location?: string;
}

export interface ChatUIValue {
  config: ChatUIConfig;
  lang: ChatLang;
  mode: ChatMode;
  isOpen: boolean;
  view: "bubble" | "full";
  open(opts?: OpenOptions): void;
  close(): void;
  expand(): void;
  minimize(): void;
  send(text: string): void;
  retry(): void;
  newConversation(): void;
  select(id: string): void;
  remove(id: string): void;
  clearAll(): void;
  setContext(c: ChatContext | null): void;
  clearContext(): void;
  banner: Banner;
  blocked: boolean;
  limits: StatusBody["rate_limit"] | null;
  refreshStatus(): void;
  checkStatus(): void;
  conversations: ConversationMeta[];
  activeId: string | null;
  messages: ChatMessage[];
  pending: boolean;
  context: ChatContext | null;
  text(key: string, vars?: Record<string, string | number>): string;
  bannerLine: string;
  now: number;
}

const Ctx = createContext<ChatUIValue | null>(null);
const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
type Store = ReturnType<Core["createConversationStore"]>;

export function ChatUIProvider({ config, children }: { config: ChatUIConfig; children: ReactNode }) {
  const lang: ChatLang = config.locale === "en" ? "en" : "vi";
  const configRef = useRef(config);
  configRef.current = config;
  const [core, setCore] = useState<Core | null>(null);
  // open() and checkStatus() may come before the core chunk: the status check and a first message wait for it.
  const queued = useRef<{ status: boolean; message?: string; context?: ChatContext | null } | null>(null);
  useEffect(() => {
    let live = true;
    const start = () => void loadCore().then((c) => live && setCore(c));
    const idle = (window as unknown as { requestIdleCallback?: (fn: () => void) => number }).requestIdleCallback;
    if (idle) idle(start);
    else setTimeout(start, 200);
    return () => {
      live = false;
    };
  }, []);
  const transport = useMemo(
    () => (core ? core.createTransport({ mode: config.mode ?? "coming-soon", apiUrl: config.apiUrl }) : null),
    [core, config.mode, config.apiUrl],
  );
  const [store, setStore] = useState<Store | null>(null);
  const [tick, setTick] = useState(0);
  const [isOpen, setOpen] = useState(false);
  const [view, setView] = useState<"bubble" | "full">("bubble");
  const [pending, setPending] = useState(false);
  const [context, setContextState] = useState<ChatContext | null>(null);
  const [banner, setBanner] = useState<Banner>(NONE);
  const [limits, setLimits] = useState<StatusBody["rate_limit"] | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const pendingRef = useRef(false);
  const contextRef = useRef<ChatContext | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const langRef = useRef(lang);
  langRef.current = lang;
  const emit = useCallback((name: string, props?: Record<string, unknown>) => configRef.current.onEvent?.(name, props), []);

  useEffect(() => {
    if (!core) return;
    const s = core.createConversationStore({ storageKey: config.storageKey, maxConversations: config.maxConversations, language: langRef.current });
    setStore(s);
    return s.subscribe(() => setTick((n) => n + 1));
  }, [core, config.storageKey, config.maxConversations]);

  const conversations = useMemo(() => (store ? store.list() : []), [store, tick]);
  const activeId = store ? store.activeId() : null;
  const messages = useMemo(
    () => (store && activeId ? (store.get(activeId)?.messages ?? []).filter((m) => m.status !== "pending") : []),
    [store, activeId, tick],
  );

  const setContext = useCallback((c: ChatContext | null) => {
    contextRef.current = c;
    setContextState(c);
  }, []);

  const refreshStatus = useCallback(() => {
    if (!transport || !core) return;
    let done = false;
    const warm = setTimeout(() => {
      if (!done) setBanner((b) => (b.kind === "none" ? { kind: "warming", until: null } : b));
    }, WARMING_AFTER_MS);
    transport
      .status()
      .then((s) => {
        setLimits(s?.rate_limit ?? null);
        setBanner(core.fromStatus(s, Date.now()));
      })
      .catch((e) => setBanner(core.fromError(e, Date.now()) ?? NONE))
      .finally(() => {
        done = true;
        clearTimeout(warm);
        setNow(Date.now());
      });
  }, [transport, core]);

  useEffect(() => {
    if (banner.until == null) return;
    const wait = Math.max(250, banner.until - Date.now());
    const timer = setTimeout(() => {
      setNow(Date.now());
      if (banner.until != null && banner.until <= Date.now()) refreshStatus();
    }, wait);
    return () => clearTimeout(timer);
  }, [banner, refreshStatus]);

  useEffect(() => {
    if (banner.kind === "none" || banner.until == null) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [banner]);

  const doSend = useCallback(
    async (text: string, ctxOverride?: ChatContext | null) => {
      const message = text.trim();
      if (!store || !core || !transport || !message || message.length > MAX_CHARS || pendingRef.current) return;
      if (core.composerBlocked(bannerRef.current, Date.now())) return;
      const ctx = ctxOverride === undefined ? contextRef.current : ctxOverride;
      const language = langRef.current;
      const id = store.activeId() ?? store.create();
      const stamp = () => new Date().toISOString();
      store.append(id, { id: uid(), role: "user", text: message, citations: [], createdAt: stamp(), status: "ok", ...(ctx ? { context: ctx } : {}) });
      pendingRef.current = true;
      setPending(true);
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      emit("chat_send", { mode: transport.mode, has_context: !!ctx });
      let reply: ChatMessage;
      let threadId = store.get(id)?.threadId ?? null;
      try {
        const r = await transport.send({ message, threadId, language, context: ctx }, ctrl.signal);
        threadId = r.threadId ?? threadId;
        reply = { id: uid(), role: "assistant", text: r.text, citations: r.citations, createdAt: stamp(), status: "ok" };
        setBanner((b) => (b.kind === "down" || b.kind === "warming" ? NONE : b));
      } catch (e) {
        const err = e instanceof core.ChatError ? e : new core.ChatError("network");
        const next = core.fromError(err, Date.now());
        if (next) {
          setBanner(next);
          emit("chat_banner", { kind: next.kind });
        }
        reply = { id: uid(), role: "assistant", text: core.errorMessage(err.code, language, err), citations: [], createdAt: stamp(), status: "error", errorCode: err.code };
      }
      if (abortRef.current !== ctrl) return;
      abortRef.current = null;
      store.append(id, reply);
      store.setThread(id, threadId);
      pendingRef.current = false;
      setPending(false);
      setNow(Date.now());
    },
    [store, core, transport, emit],
  );
  const bannerRef = useRef(banner);
  bannerRef.current = banner;

  const open = useCallback(
    (opts?: OpenOptions) => {
      if (opts?.context) setContext(opts.context);
      setOpen(true);
      emit("chat_open", { location: opts?.location ?? "launcher" });
      queued.current = { status: true, message: opts?.message, context: opts?.context };
      void loadCore().then(setCore);
      setTick((n) => n + 1);
    },
    [setContext, emit],
  );
  useEffect(() => {
    const q = queued.current;
    if (!q || !store || !transport) return;
    queued.current = null;
    if (q.status) refreshStatus();
    if (q.message) void doSend(q.message, q.context);
  }, [store, transport, tick, refreshStatus, doSend]);
  const checkStatus = useCallback(() => {
    queued.current = { ...queued.current, status: true };
    void loadCore().then(setCore);
    setTick((n) => n + 1);
  }, []);
  const close = useCallback(() => {
    setOpen(false);
    setView("bubble");
  }, []);
  const expand = useCallback(() => {
    emit("chat_expand");
    if (configRef.current.onExpand) configRef.current.onExpand(store?.activeId() ?? null);
    else setView("full");
  }, [emit, store]);
  const minimize = useCallback(() => {
    emit("chat_minimize");
    if (configRef.current.onMinimize) configRef.current.onMinimize();
    else setView("bubble");
  }, [emit]);

  const abortPending = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    pendingRef.current = false;
    setPending(false);
  }, []);

  const retry = useCallback(() => {
    if (!store || pendingRef.current) return;
    const id = store.activeId();
    const list = id ? (store.get(id)?.messages ?? []) : [];
    const last = list[list.length - 1];
    const asked = list[list.length - 2];
    if (!id || last?.status !== "error" || asked?.role !== "user") return;
    store.replace(id, list.slice(0, -2));
    void doSend(asked.text, asked.context ?? null);
  }, [store, doSend]);

  const newConversation = useCallback(() => {
    if (!store) return;
    abortPending();
    store.create();
    emit("chat_new");
  }, [store, abortPending, emit]);
  const select = useCallback(
    (id: string) => {
      if (!store || id === store.activeId()) return;
      abortPending();
      store.setActive(id);
      emit("chat_select");
    },
    [store, abortPending, emit],
  );
  const remove = useCallback(
    (id: string) => {
      if (!store) return;
      if (id === store.activeId()) abortPending();
      store.remove(id);
      emit("chat_delete");
    },
    [store, abortPending, emit],
  );
  const clearAll = useCallback(() => {
    if (!store) return;
    abortPending();
    store.clearAll();
    emit("chat_clear_all");
  }, [store, abortPending, emit]);

  const text = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      if (core) return core.t(lang, key, vars, config.messages);
      const own = config.messages?.[lang]?.[key] ?? key;
      return own.replace(/\{(\w+)}/g, (_, name) => String(vars?.[name] ?? `{${name}}`));
    },
    [core, lang, config.messages],
  );

  const value = useMemo<ChatUIValue>(
    () => ({
      config, lang, mode: transport?.mode ?? config.mode ?? "coming-soon", isOpen, view, open, close, expand, minimize,
      send: (t: string) => void doSend(t), retry, newConversation, select, remove, clearAll, setContext,
      clearContext: () => setContext(null), banner, blocked: core ? core.composerBlocked(banner, now) : false, limits, refreshStatus, checkStatus,
      conversations, activeId, messages, pending, context, text, now,
      bannerLine: core && banner.kind !== "none" ? core.bannerText(banner, lang, now, limits) : "",
    }),
    [config, lang, transport, core, isOpen, view, open, close, expand, minimize, doSend, retry, newConversation, select, remove, clearAll, setContext, banner, now, limits, refreshStatus, checkStatus, conversations, activeId, messages, pending, context, text],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useChatUI(): ChatUIValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useChatUI must be used within a ChatUIProvider");
  return v;
}
