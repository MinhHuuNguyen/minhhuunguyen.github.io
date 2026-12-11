import test from "node:test";
import assert from "node:assert/strict";
import { createTransport, ChatError } from "../src/core/index.mjs";
import { jsonResponse } from "./helpers.mjs";

const req = { message: "Attention là gì?", threadId: "t1", language: "vi", context: null };
const agent = (fetchImpl) => createTransport({ mode: "agent", apiUrl: "https://chat.test/", fetchImpl });
const rejects = async (promise) => { try { await promise; } catch (e) { return e; } assert.fail("did not throw"); };

test("maps a quota 429 with its wait", async () => {
  const t = agent(async () => jsonResponse(429, { detail: { code: "quota_exhausted", service: "llm", retry_after: 10800 } }));
  const e = await rejects(t.send(req));
  assert.ok(e instanceof ChatError);
  assert.deepEqual([e.code, e.service, e.retryAfter], ["quota_exhausted", "llm", 10800]);
});

test("maps a rate-limit 429 with its scope", async () => {
  const t = agent(async () => jsonResponse(429, { detail: { code: "rate_limited", scope: "minute", retry_after: 42 } }));
  const e = await rejects(t.send(req));
  assert.deepEqual([e.code, e.scope, e.retryAfter], ["rate_limited", "minute", 42]);
});

test("a quota 429 keeps its per-minute scope", async () => {
  const t = agent(async () => jsonResponse(429, { detail: { code: "quota_exhausted", service: "llm", scope: "minute", retry_after: 20 } }));
  const e = await rejects(t.send(req));
  assert.deepEqual([e.code, e.scope], ["quota_exhausted", "minute"]);
});

test("a 504 turn_timeout is a timeout", async () => {
  const t = agent(async () => jsonResponse(504, { detail: { code: "turn_timeout" } }));
  assert.equal((await rejects(t.send(req))).code, "timeout");
});

test("503 service_paused, other 5xx and 4xx", async () => {
  assert.equal((await rejects(agent(async () => jsonResponse(503, { detail: { code: "service_paused", service: "vector" } })).send(req))).code, "service_paused");
  assert.equal((await rejects(agent(async () => jsonResponse(500, {})).send(req))).code, "server");
  assert.equal((await rejects(agent(async () => jsonResponse(422, {})).send(req))).code, "bad_request");
});

test("a 404 status is null", async () => {
  assert.equal(await agent(async () => jsonResponse(404, {})).status(), null);
});

test("a status network error is a ChatError", async () => {
  const e = await rejects(agent(async () => { throw new TypeError("fetch failed"); }).status());
  assert.equal(e.code, "network");
});

test("keeps the request body of the agent API", async () => {
  let sent;
  const t = agent(async (url, init) => { sent = { url, body: JSON.parse(init.body) }; return jsonResponse(200, { answer: "ok", thread_id: "t2" }); });
  const reply = await t.send({ ...req, context: { type: "post", slug: "a", title: "A", url: "/a" } });
  assert.equal(sent.url, "https://chat.test/chat");
  assert.deepEqual(Object.keys(sent.body).sort(), ["context", "include_trace", "language", "message", "thread_id"]);
  assert.equal(sent.body.include_trace, false);
  assert.deepEqual([reply.text, reply.threadId], ["ok", "t2"]);
});

test("an agent without a url falls back to coming-soon", async () => {
  const t = createTransport({ mode: "agent" });
  assert.equal(t.mode, "coming-soon");
  assert.equal(await t.status(), null);
});

test("a mock transport reports an ok status", async () => {
  assert.equal((await createTransport({ mode: "mock" }).status()).status, "ok");
});
