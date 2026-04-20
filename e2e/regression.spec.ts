import { test, expect } from '@playwright/test';

/**
 * 回归测试清单：每次重大变更后必须跑通
 */
test.describe('回归测试', () => {
  test('最小闭环：首页 → 创建项目 → 项目页可访问', async ({ page }) => {
    await page.goto('/');
    await page.getByPlaceholder('描述你的研究目标...').fill('回归测试');
    await page.getByRole('button', { name: '开始' }).click();
    await expect(page).toHaveURL(/\/projects\/.+/);
    await expect(page.getByPlaceholder('你还有其他的想法可以在这里告诉我')).toBeVisible();
  });

  test('刷新后项目不丢失', async ({ page }) => {
    await page.goto('/');
    await page.getByPlaceholder('描述你的研究目标...').fill('持久化测试');
    await page.getByRole('button', { name: '开始' }).click();
    await expect(page).toHaveURL(/\/projects\/.+/);

    await page.reload();
    await expect(page.getByPlaceholder('你还有其他的想法可以在这里告诉我')).toBeVisible();
  });
});
