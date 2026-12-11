import { ChatError } from "./errors.mjs";

export const COMING_SOON = { vi: "Tính năng này sắp ra mắt", en: "This feature is coming soon" };
export const safeUrl = (u) => (typeof u === "string" && /^(https?:\/\/|\/(?!\/))/.test(u) ? u : null);
const sleep = (ms, signal) => new Promise((res, rej) => {
  const t = setTimeout(res, ms);
  signal?.addEventListener("abort", () => { clearTimeout(t); rej(new ChatError("timeout")); }, { once: true });
});

function bounded(signal, ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(new ChatError("timeout")), ms);
  signal?.addEventListener("abort", () => ctrl.abort(), { once: true });
  return { signal: ctrl.signal, done: () => clearTimeout(timer) };
}
const failure = (signal) => (signal.reason instanceof ChatError ? signal.reason : new ChatError(signal.aborted ? "timeout" : "network"));

async function readDetail(res) {
  try {
    const d = (await res.json())?.detail;
    if (!d || typeof d !== "object") return {};
    const ra = Number(d.retry_after);
    return {
      code: typeof d.code === "string" ? d.code : null,
      service: typeof d.service === "string" ? d.service : null,
      scope: d.scope === "minute" || d.scope === "day" ? d.scope : null,
      retryAfter: d.retry_after != null && Number.isFinite(ra) && ra > 0 ? ra : null,
    };
  } catch { return {}; }
}

export function mapAgentTurn(turn) {
  if (typeof turn?.answer !== "string" || typeof turn?.thread_id !== "string") throw new ChatError("bad_response");
  const ev = new Map((turn.evidence ?? []).map((e) => [e.id, e]));
  return { text: turn.answer, threadId: turn.thread_id,
    citations: (turn.citations ?? []).map((c) => ({ index: c.index, label: c.label, url: safeUrl(ev.get(c.evidence_id)?.metadata?.url) })) };
}

function agent({ apiUrl, fetchImpl, timeoutMs, statusTimeoutMs }) {
  const base = apiUrl.replace(/\/+$/, "");
  return {
    mode: "agent",
    async send(req, signal) {
      const b = bounded(signal, timeoutMs);
      let res;
      try {
        res = await fetchImpl(`${base}/chat`, { method: "POST", headers: { "content-type": "application/json" }, signal: b.signal,
          body: JSON.stringify({ message: req.message, thread_id: req.threadId ?? undefined, language: req.language, context: req.context ?? undefined, include_trace: false }) });
      } catch { throw failure(b.signal); } finally { b.done(); }
      if (res.status === 429 || res.status >= 500) {
        const d = await readDetail(res);
        if (["quota_exhausted", "service_paused", "rate_limited"].includes(d.code)) throw new ChatError(d.code, res.status, d);
        if (d.code === "turn_timeout") throw new ChatError("timeout", res.status);
        throw new ChatError(res.status === 429 ? "rate_limited" : "server", res.status);
      }
      if (!res.ok) throw new ChatError("bad_request", res.status);
      let json;
      try { json = await res.json(); } catch { throw new ChatError("bad_response", res.status); }
      return mapAgentTurn(json);
    },
    async status(signal) {
      const b = bounded(signal, statusTimeoutMs);
      let res;
      try { res = await fetchImpl(`${base}/status`, { cache: "no-store", signal: b.signal }); }
      catch { throw failure(b.signal); } finally { b.done(); }
      if (res.status === 404) return null;            // a chat server older than /status
      if (!res.ok) throw new ChatError("server", res.status);
      try { return await res.json(); } catch { throw new ChatError("bad_response", res.status); }
    },
  };
}

function mock(fixtures) {
  return { mode: "mock",
    async send(req, signal) {
      await sleep(500, signal);
      const text = req.language === "en" ? `(mock) You asked: "${req.message}".` : `(mock) Bạn hỏi: "${req.message}".`;
      return { text, threadId: req.threadId ?? "mock-thread", citations: fixtures.slice(0, 2).map((f, i) => ({ index: i + 1, label: f.label, url: safeUrl(f.url) })) };
    },
    async status() { return { status: "ok", services: { llm: { state: "ok" }, database: { state: "ok" }, vector: { state: "ok" } } }; } };
}

function comingSoon() {
  return { mode: "coming-soon",
    async send(req, signal) { await sleep(300, signal); return { text: COMING_SOON[req.language] ?? COMING_SOON.vi, threadId: req.threadId, citations: [] }; },
    async status() { return null; } };
}

export function createTransport({ mode = "coming-soon", apiUrl, fetchImpl = globalThis.fetch?.bind(globalThis), timeoutMs = 110000, statusTimeoutMs = 10000, mockFixtures = [] } = {}) {
  if (mode === "agent" && apiUrl) return agent({ apiUrl, fetchImpl, timeoutMs, statusTimeoutMs });
  if (mode === "mock") return mock(mockFixtures);
  return comingSoon();
}
