import { test, expect } from '@playwright/test';

test.describe('项目工作台', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.getByPlaceholder('描述你的研究目标...').fill('E2E 测试项目');
    await page.getByRole('button', { name: '开始' }).click();
    await expect(page).toHaveURL(/\/projects\/.+/);
  });

  test('应显示聊天面板和输入框', async ({ page }) => {
    await expect(page.getByPlaceholder('你还有其他的想法可以在这里告诉我')).toBeVisible();
  });

  test('发送消息后 AI 应流式回复', async ({ page }) => {
    const input = page.getByPlaceholder('你还有其他的想法可以在这里告诉我');
    await input.fill('我想做一个包装测试');
    await input.press('Enter');

    // 等待 AI 回复出现（最长 30 秒）
    await expect(page.locator('[class*="bg-[#191a1b]"]').first()).toBeVisible({ timeout: 30000 });
  });
});
