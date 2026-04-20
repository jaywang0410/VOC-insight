import { test, expect } from '@playwright/test';

test.describe('首页', () => {
  test('应显示标题和输入框', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('你想研究什么？')).toBeVisible();
    await expect(page.getByPlaceholder('描述你的研究目标...')).toBeVisible();
  });

  test('输入项目名后应创建项目并跳转', async ({ page }) => {
    await page.goto('/');
    const input = page.getByPlaceholder('描述你的研究目标...');
    await input.fill('猫粮包装优化测试');
    await page.getByRole('button', { name: '开始' }).click();
    await expect(page).toHaveURL(/\/projects\/.+/);
  });
});
