import { t, waitText, clockText } from "./messages.mjs";

export const WARMING_AFTER_MS = 2500;
export const NONE = Object.freeze({ kind: "none" });
const at = (now, seconds) => (seconds ? now + seconds * 1000 : null);

export function fromStatus(s, now) {
  const svc = s && typeof s === "object" ? s.services : null;
  if (!svc) return NONE;
  if (svc.llm?.state === "quota_exhausted" && svc.llm.scope === "minute") return { kind: "busy", until: at(now, svc.llm.retry_after ?? 60) };
  if (svc.llm?.state === "quota_exhausted") return { kind: "quota", service: "llm", until: at(now, svc.llm.retry_after) };
  if (svc.database?.state === "quota_exhausted") return { kind: "quota", service: "database", until: at(now, svc.database.retry_after) };
  if (svc.vector?.state === "service_paused") return { kind: "paused", until: at(now, svc.vector.retry_after) };
  return NONE;
}

export function fromError(e, now) {
  switch (e?.code) {
    case "quota_exhausted":
      if (e.scope === "minute") return { kind: "busy", until: at(now, e.retryAfter ?? 60) };   // Gemini per-minute limit (T2.10 (d))
      return { kind: "quota", service: e.service ?? "llm", until: at(now, e.retryAfter) };
    case "service_paused": return { kind: "paused", until: at(now, e.retryAfter) };
    case "rate_limited": return { kind: "rate", scope: e.scope ?? "minute", until: at(now, e.retryAfter ?? 60) };
    case "network": case "timeout": case "server": return { kind: "down", until: null };
    default: return null;                          // bad_request, bad_response: inline message only
  }
}

export const expired = (b, now) => b.until != null && b.until <= now;
export const composerBlocked = (b, now) => ["quota", "rate", "busy"].includes(b.kind) && b.until != null && b.until > now;

export function bannerText(b, lang, now, limits) {
  const wait = b.until ? waitText((b.until - now) / 1000, lang) : null;
  const clock = b.until ? clockText(b.until, lang) : null;
  switch (b.kind) {
    case "warming": return t(lang, "banner.warming");
    case "quota": return t(lang, `banner.quota.${b.service === "database" ? "database" : "llm"}`) + (clock ? t(lang, "banner.reopensAt", { clock, wait }) : t(lang, "banner.later"));
    case "busy": return t(lang, "banner.busy", { wait });   // "Trợ lý đang quá tải. Thử lại sau {wait}."
    case "paused": return t(lang, "banner.paused");
    case "down": return t(lang, "banner.down");
    case "rate": return b.scope === "day" ? t(lang, "banner.rateDay", { n: limits?.per_day ?? 100 }) : t(lang, "banner.rateMinute", { n: limits?.per_minute ?? 10, wait });
    default: return "";
  }
}
