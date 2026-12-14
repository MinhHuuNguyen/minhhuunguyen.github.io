// e2e/chat.spec.ts: bubble and full screen of @minhhuunguyen/chat-ui on the dev server (mode coming-soon).
import { test, expect } from "./fixtures";
test("nút Hỏi AI mở bubble không phủ trang; gửi câu hỏi nhận 'Tính năng này sắp ra mắt'", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Hỏi AI" }).click();
  const dlg = page.getByRole("dialog", { name: "Hỏi AI về bài giảng" });
  await expect(dlg).toHaveAttribute("data-chat-view", "bubble");
  await expect(dlg.locator("[data-suggestion]")).toHaveCount(3);
  const box = dlg.getByRole("textbox", { name: "Câu hỏi" });
  await box.fill("Attention là gì?");
  await box.press("Enter");
  await expect(dlg.locator('[data-role="user"]').last()).toHaveText("Attention là gì?");
  await expect(dlg.locator('[data-role="assistant"]').last()).toHaveText("Tính năng này sắp ra mắt");
  // trang phía sau vẫn click được
  await page.getByRole("link", { name: /Blog/ }).first().click();
  await expect(page).toHaveURL(/\/blog/);
});
test("Mở toàn màn hình tới /ask?c=…, không có header của site, cùng tin nhắn; Thu nhỏ quay lại", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Hỏi AI" }).click();
  const dlg = page.getByRole("dialog");
  await dlg.getByRole("textbox", { name: "Câu hỏi" }).fill("Xin chào");
  await page.keyboard.press("Enter");
  await expect(dlg.locator('[data-role="assistant"]')).toHaveCount(1);
  await dlg.getByRole("button", { name: "Mở toàn màn hình" }).click();
  await expect(page).toHaveURL(/\/ask\?c=c_/);
  await expect(page.locator('[data-chat-view="full"]')).toBeVisible();
  await expect(page.getByText("Bỏ qua tới nội dung")).toHaveCount(0);
  await expect(page.locator('[data-role="user"]')).toHaveText(["Xin chào"]);
  await page.getByRole("button", { name: "Cuộc trò chuyện mới" }).first().click();
  await page.getByRole("textbox", { name: "Câu hỏi" }).fill("Câu mới");
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-role="user"]')).toHaveText(["Câu mới"]);
  await expect(page.locator("[data-conversation]")).toHaveText(["Câu mới", "Xin chào"]);
  await page.getByRole("button", { name: "Thu nhỏ" }).click();
  await expect(page).not.toHaveURL(/\/ask/);
});
test("tiếng Anh trả 'This feature is coming soon'", async ({ page }) => {
  await page.goto("/en/ask");
  await page.getByRole("textbox", { name: "Question" }).fill("What is attention?");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.locator('[data-role="assistant"]').last()).toHaveText("This feature is coming soon");
});
test("Shift+Enter xuống dòng, quá 2000 ký tự thì khoá nút gửi", async ({ page }) => {
  await page.goto("/ask");
  const box = page.getByRole("textbox", { name: "Câu hỏi" });
  await box.press("a"); await box.press("Shift+Enter"); await box.press("b");
  await expect(box).toHaveValue("a\nb");
  await box.fill("x".repeat(2001));
  await expect(page.getByRole("button", { name: "Gửi" })).toBeDisabled();
  await expect(page.locator("[data-char-count]")).toHaveText("2001/2000");
});
test("Hỏi về bài này: có chip ngữ cảnh mang tên bài", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/blog/" + process.env.E2E_SLUG_LONG);
  const title = await page.getByRole("heading", { level: 1 }).textContent();
  await page.getByRole("button", { name: "Hỏi về bài này" }).first().click();
  await expect(page.getByRole("dialog").locator("[data-context-chip]")).toContainText(title!.trim());
});
test("localStorage bị chặn: chat vẫn trả lời", async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(window, "localStorage", { get() { throw new Error("SecurityError"); } }); });
  await page.goto("/ask");
  await page.getByRole("textbox", { name: "Câu hỏi" }).fill("Hi");
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-role="assistant"]').last()).toHaveText("Tính năng này sắp ra mắt");
});
test("mobile: bubble chiếm toàn màn hình", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await page.getByRole("button", { name: "Hỏi AI" }).click();
  const box = await page.getByRole("dialog").boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(374);
});
