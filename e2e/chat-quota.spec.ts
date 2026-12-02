// e2e/chat-quota.spec.ts: chạy trên dev server chế độ agent (project "chat-agent"); API chat được giả lập bằng route interception.
import { test, expect } from "./fixtures";
import type { Page } from "@playwright/test";
const API = "https://chat.e2e.test/chat";
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type" };
async function mockChat(page: Page, status: number, detail: unknown) {
  await page.route(API, (route) => {
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    return route.fulfill({ status, headers: CORS, contentType: "application/json", body: JSON.stringify({ detail }) });
  });
}
async function ask(page: Page, lang: "vi" | "en") {
  await page.goto("/ask");
  if (lang === "en") {
    await page.getByRole("button", { name: "Đổi ngôn ngữ" }).click();
    await page.getByRole("textbox", { name: "Question" }).fill("What is attention?");
    await page.getByRole("button", { name: "Send" }).click();
  } else {
    await page.getByRole("textbox", { name: "Câu hỏi" }).fill("Attention là gì?");
    await page.getByRole("button", { name: "Gửi" }).click();
  }
  return page.locator('[data-role="assistant"]').last();
}
const cases = [
  { name: "429 quota_exhausted llm, có retry_after", status: 429, detail: { code: "quota_exhausted", service: "llm", retry_after: 120 },
    vi: "Trợ lý AI đã dùng hết lượt miễn phí. Thử lại sau khoảng 2 phút.", en: "The AI assistant has used up its free quota. Try again in about 2 minutes." },
  { name: "429 quota_exhausted llm, retry_after null", status: 429, detail: { code: "quota_exhausted", service: "llm", retry_after: null },
    vi: "Trợ lý AI đã dùng hết lượt miễn phí. Thử lại sau.", en: "The AI assistant has used up its free quota. Try again later." },
  { name: "503 quota_exhausted database", status: 503, detail: { code: "quota_exhausted", service: "database" },
    vi: "Cơ sở dữ liệu của trợ lý đã hết hạn mức miễn phí. Thử lại sau.", en: "The assistant's database has reached its free quota. Try again later." },
  { name: "503 service_paused vector", status: 503, detail: { code: "service_paused", service: "vector" },
    vi: "Một phần dữ liệu của trợ lý đang tạm dừng. Thử lại sau ít phút.", en: "Part of the assistant's data service is paused. Try again in a few minutes." },
  { name: "429 không có code (Cloud Run hết instance) vẫn là rate_limited", status: 429, detail: undefined,
    vi: "Bạn hỏi hơi nhanh. Đợi một chút rồi thử lại.", en: "You're asking a bit fast. Wait a moment and try again." },
];
for (const c of cases) for (const lang of ["vi", "en"] as const) {
  test(`${c.name} (${lang})`, async ({ page }) => {
    await mockChat(page, c.status, c.detail);
    const reply = await ask(page, lang);
    await expect(reply).toHaveText(c[lang]);
    await expect(reply).toHaveAttribute("data-status", "error");
  });
}
