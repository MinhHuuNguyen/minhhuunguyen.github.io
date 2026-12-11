import test from "node:test";
import assert from "node:assert/strict";
import { fromStatus, fromError, composerBlocked, bannerText, NONE, ChatError, clockText } from "../src/core/index.mjs";

const now = 1_800_000_000_000;
const quota = { status: "degraded", services: { llm: { state: "quota_exhausted", retry_after: 60 }, database: { state: "ok" }, vector: { state: "ok" } } };

test("quota blocks the composer until it ends", () => {
  const banner = fromStatus(quota, now);
  assert.equal(banner.kind, "quota");
  assert.equal(composerBlocked(banner, now), true);
  assert.equal(composerBlocked(banner, now + 61_000), false);
});

test("an ok or missing status leaves no banner", () => {
  assert.equal(fromStatus(null, now), NONE);
  assert.equal(fromStatus({ status: "ok", services: { llm: { state: "ok" } } }, now).kind, "none");
});

test("a per-minute quota is busy, not quota", () => {
  const banner = fromStatus({ services: { llm: { state: "quota_exhausted", scope: "minute", retry_after: 20 } } }, now);
  assert.equal(banner.kind, "busy");
  assert.equal(fromError(new ChatError("quota_exhausted", 429, { scope: "minute" }), now).kind, "busy");
});

test("down for network, timeout and server", () => {
  for (const code of ["network", "timeout", "server"]) assert.equal(fromError(new ChatError(code), now).kind, "down");
});

test("bad_request leaves no banner", () => {
  assert.equal(fromError(new ChatError("bad_request", 422), now), null);
});

test("a rate limit blocks by scope", () => {
  const minute = fromError(new ChatError("rate_limited", 429, { scope: "minute", retryAfter: 30 }), now);
  assert.deepEqual([minute.kind, minute.scope, composerBlocked(minute, now)], ["rate", "minute", true]);
  assert.match(bannerText(minute, "vi", now, { per_minute: 10 }), /tối đa 10 câu\/phút/);
  const day = fromError(new ChatError("rate_limited", 429, { scope: "day", retryAfter: 3600 }), now);
  assert.match(bannerText(day, "vi", now, { per_day: 100 }), /100 câu hôm nay/);
});

test("texts name the clock time", () => {
  const banner = fromStatus(quota, now);
  assert.ok(bannerText(banner, "vi", now).includes(`mở lại lúc ${clockText(banner.until)}`));
  assert.ok(bannerText(banner, "en", now).includes(`reopens at ${clockText(banner.until)}`));
});

test("a paused vector service does not block", () => {
  const banner = fromStatus({ services: { vector: { state: "service_paused" } } }, now);
  assert.deepEqual([banner.kind, composerBlocked(banner, now)], ["paused", false]);
});
