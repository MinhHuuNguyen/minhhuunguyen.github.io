import test from "node:test";
import assert from "node:assert/strict";
import { MESSAGES, errorMessage, t } from "../src/core/index.mjs";

test("vi and en have the same keys", () => {
  assert.deepEqual(Object.keys(MESSAGES.vi).sort(), Object.keys(MESSAGES.en).sort());
});

test("a site may override a string and a variable is filled", () => {
  assert.equal(t("vi", "title", {}, { vi: { title: "Hỏi bài giảng" } }), "Hỏi bài giảng");
  assert.match(t("en", "banner.busy", { wait: "20 seconds" }), /20 seconds/);
});

test("error messages carry the wait", () => {
  assert.match(errorMessage("quota_exhausted", "vi", { service: "llm", retryAfter: 10800 }), /hết lượt miễn phí.*3 giờ/);
  assert.match(errorMessage("rate_limited", "vi", { scope: "minute", retryAfter: 42 }), /42 giây/);
  assert.match(errorMessage("rate_limited", "en", { scope: "day" }), /today/);
  assert.match(errorMessage("timeout", "vi"), /quá lâu/);
});
