// e2e/chat-history.spec.ts: the history sidebar of /ask (dev, mode coming-soon).
import { test, expect } from "./fixtures";
import type { Page } from "@playwright/test";
async function say(page: Page, text: string) {
  await page.getByRole("textbox", { name: "Câu hỏi" }).fill(text);
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-role="assistant"]').last()).toHaveText("Tính năng này sắp ra mắt");
}
test("hai cuộc trò chuyện, chọn, xoá hai bước, tải lại, xoá tất cả", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/ask");
  await say(page, "Câu A");
  await page.getByRole("button", { name: "Cuộc trò chuyện mới" }).first().click();
  await say(page, "Câu B");
  const items = page.locator("[data-conversation]");
  await expect(items).toHaveText(["Câu B", "Câu A"]);
  await items.filter({ hasText: "Câu A" }).click();
  await expect(page.locator('[data-role="user"]')).toHaveText(["Câu A"]);
  const rowB = page.locator(".cu-conv").filter({ hasText: "Câu B" });
  await rowB.getByRole("button", { name: "Xoá cuộc trò chuyện" }).click();
  await rowB.getByRole("button", { name: "Xoá", exact: true }).click();
  await page.reload();
  await expect(page.locator("[data-conversation]")).toHaveText(["Câu A"]);
  await page.getByRole("button", { name: "Xoá tất cả" }).click();
  await page.getByRole("button", { name: "Xoá", exact: true }).click();
  await expect(page.locator("[data-conversation]")).toHaveCount(0);
});
test("phiên chat:v1 cũ được chuyển thành một cuộc trò chuyện", async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    sessionStorage.setItem("chat:v1", JSON.stringify({ version: 1, threadId: "t-old", messages: [
      { id: "u1", role: "user", text: "Câu cũ", citations: [], createdAt: "2026-12-01T00:00:00.000Z", status: "ok" },
      { id: "a1", role: "assistant", text: "Trả lời cũ", citations: [], createdAt: "2026-12-01T00:00:01.000Z", status: "ok" },
    ] }));
  });
  await page.goto("/ask");
  await expect(page.locator("[data-conversation]")).toHaveText(["Câu cũ"]);
  await expect(page.locator('[data-role="assistant"]')).toHaveText(["Trả lời cũ"]);
});
