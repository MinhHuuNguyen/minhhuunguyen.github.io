// e2e/chat-prod.spec.ts: kiểm trên site thật. Chỉ chạy khi có PROD_BASE_URL (xem .github/workflows/chat-prod.yml).
// Tài liệu canary smoke/canary.html chứa câu "Mã kiểm thử của hệ thống là RABBIT-CANARY-7319" và được index riêng.
import { test, expect } from "./fixtures";
test.skip(!process.env.PROD_BASE_URL, "đặt PROD_BASE_URL để chạy trên production");
test("production: /ask trả lời câu canary kèm trích dẫn", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/ask");
  await page.getByRole("textbox", { name: "Câu hỏi" }).fill("Mã kiểm thử của hệ thống là gì?");
  await page.getByRole("button", { name: "Gửi" }).click();
  const reply = page.locator('[data-role="assistant"]').last();
  await expect(reply).toContainText("RABBIT-CANARY-7319", { timeout: 90_000 });
  await expect(reply).toHaveAttribute("data-status", "ok");
  await expect(reply.locator("xpath=following-sibling::ul[1]/li").first()).toBeVisible();
});
