// e2e/chat-quota.spec.ts: chạy trên dev server chế độ agent (project "chat-agent"); API chat được giả lập bằng route interception.
import { test, expect } from "./fixtures";
import type { Page } from "@playwright/test";
const BASE = "https://chat.e2e.test";
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type" };
const OK_STATUS = { status: "ok", services: { llm: { state: "ok" }, database: { state: "ok" }, vector: { state: "ok" } }, rate_limit: { per_minute: 10, per_day: 100 } };
async function mockStatus(page: Page, status: number, body: unknown, delayMs = 0) {
  await page.route(`${BASE}/status`, async (route) => {
    if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
    return route.fulfill({ status, headers: CORS, contentType: "application/json", body: JSON.stringify(body) });
  });
}
async function mockChat(page: Page, status: number, detail: unknown) {
  await page.route(`${BASE}/chat`, (route) => {
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    return route.fulfill({ status, headers: CORS, contentType: "application/json", body: JSON.stringify({ detail }) });
  });
}
async function ask(page: Page, lang: "vi" | "en") {
  await page.goto(lang === "en" ? "/en/ask" : "/ask");
  if (lang === "en") {
    await page.getByRole("textbox", { name: "Question" }).fill("What is attention?");
    await page.getByRole("button", { name: "Send" }).click();
  } else {
    await page.getByRole("textbox", { name: "Câu hỏi" }).fill("Attention là gì?");
    await page.getByRole("button", { name: "Gửi" }).click();
  }
  return page.locator('[data-role="assistant"]').last();
}
const cases = [
  { name: "429 quota_exhausted llm, có retry_after", status: 429, detail: { code: "quota_exhausted", service: "llm", scope: "day", retry_after: 120 },
    vi: "Trợ lý AI đã dùng hết lượt miễn phí. Thử lại sau khoảng 2 phút.", en: "The AI assistant has used up its free quota. Try again in about 2 minutes." },
  { name: "429 quota_exhausted llm, retry_after null", status: 429, detail: { code: "quota_exhausted", service: "llm", retry_after: null },
    vi: "Trợ lý AI đã dùng hết lượt miễn phí. Thử lại sau.", en: "The AI assistant has used up its free quota. Try again later." },
  { name: "503 quota_exhausted database", status: 503, detail: { code: "quota_exhausted", service: "database" },
    vi: "Cơ sở dữ liệu của trợ lý đã hết hạn mức miễn phí. Thử lại sau.", en: "The assistant's database has reached its free quota. Try again later." },
  { name: "503 service_paused vector", status: 503, detail: { code: "service_paused", service: "vector" },
    vi: "Một phần dữ liệu của trợ lý đang tạm dừng. Thử lại sau ít phút.", en: "Part of the assistant's data service is paused. Try again in a few minutes." },
  { name: "429 không có code (Cloud Run hết instance) vẫn là rate_limited", status: 429, detail: undefined,
    vi: "Bạn hỏi hơi nhanh. Gửi lại sau 1 phút.", en: "You're asking a bit fast. Send again in 1 minute." },
  { name: "504 turn_timeout", status: 504, detail: { code: "turn_timeout" },
    vi: "Câu hỏi mất quá lâu để trả lời. Thử hỏi ngắn hơn hoặc thử lại.", en: "The question took too long to answer. Try a shorter one or try again." },
];
for (const c of cases) for (const lang of ["vi", "en"] as const) {
  test(`${c.name} (${lang})`, async ({ page }) => {
    await mockStatus(page, 200, OK_STATUS);
    await mockChat(page, c.status, c.detail);
    const reply = await ask(page, lang);
    await expect(reply).toHaveText(c[lang]);
    await expect(reply).toHaveAttribute("data-status", "error");
  });
}
test("/status hết quota llm: banner quota nêu giờ mở lại và khoá ô nhập", async ({ page }) => {
  await mockStatus(page, 200, { status: "degraded", services: { llm: { state: "quota_exhausted", retry_after: 3600 }, database: { state: "ok" }, vector: { state: "ok" } } });
  await page.goto("/ask");
  const banner = page.locator('[data-banner="quota"]');
  await expect(banner).toContainText("hết lượt miễn phí");
  await expect(banner).toContainText("lúc");
  await expect(page.getByRole("textbox", { name: "Câu hỏi" })).toBeDisabled();
});
test("/status chậm: banner warming rồi biến mất", async ({ page }) => {
  await mockStatus(page, 200, OK_STATUS, 3500);
  await page.goto("/ask");
  await expect(page.locator('[data-banner="warming"]')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator("[data-banner]")).toHaveCount(0, { timeout: 10_000 });
});
test("/chat 429 rate_limited minute: banner rate nêu số giây", async ({ page }) => {
  await mockStatus(page, 200, OK_STATUS);
  await mockChat(page, 429, { code: "rate_limited", scope: "minute", retry_after: 42 });
  await ask(page, "vi");
  await expect(page.locator('[data-banner="rate"]')).toContainText("giây");
});
test("/chat bị abort: banner down có nút Thử lại", async ({ page }) => {
  await mockStatus(page, 200, OK_STATUS);
  await page.route(`${BASE}/chat`, (route) => route.abort());
  await ask(page, "vi");
  const banner = page.locator('[data-banner="down"]');
  await expect(banner).toBeVisible();
  await expect(banner.getByRole("button", { name: "Thử lại" })).toBeVisible();
});
test("/status 404 (server cũ): không có banner", async ({ page }) => {
  await mockStatus(page, 404, {});
  await page.goto("/ask");
  await page.waitForTimeout(3000);
  await expect(page.locator("[data-banner]")).toHaveCount(0);
});
