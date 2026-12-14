// e2e/chat-embed.spec.ts: chat-embed.js on a page that is not the site (dev serves public/chat-ui/).
import { test, expect } from "./fixtures";
test("demo.html: một thẻ script thêm bubble trong shadow DOM", async ({ page }) => {
  await page.goto("/chat-ui/demo.html");
  await expect(page.locator("chat-ui-widget")).toHaveCount(1);
  await page.getByRole("button", { name: "Hỏi AI" }).click();
  const dlg = page.getByRole("dialog", { name: "Trợ lý AI" });
  await dlg.getByRole("textbox", { name: "Nhập câu hỏi" }).fill("Xin chào");
  await page.keyboard.press("Enter");
  await expect(dlg.locator('[data-role="assistant"]').last()).toHaveText("Tính năng này sắp ra mắt");
});
test("demo-full.html: màn toàn màn hình", async ({ page }) => {
  await page.goto("/chat-ui/demo-full.html");
  await expect(page.locator('[data-chat-view="full"]')).toBeVisible();
});
