import { randomUUID } from 'node:crypto';
import { test, expect } from '@playwright/test';

// The page fixture creates an isolated context with no saved session or storage.
test('public diary saves an entry across a page reload', async ({ page }) => {
  const name = `Вымышленная Луна ${randomUUID()}`;
  const text = `Smoke: мой уникальный день ${randomUUID()}`;
  await page.goto('./');
  await page.getByRole('textbox', { name: 'Твоё имя', exact: true }).fill(name);
  await page.getByRole('button', { name: 'Войти', exact: true }).click();
  await expect(page.getByRole('heading', { name: `Привет, ${name}!`, exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Создать запись', exact: true }).click();
  await page.getByRole('textbox', { name: 'Свободная запись', exact: true }).fill(text);
  await page.getByRole('button', { name: 'Сохранить', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Запись сохранена в этом браузере.');
  await page.getByRole('link').filter({ hasText: text }).click();
  await expect(page.getByText(text, { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Свободная запись', exact: true })).toBeVisible();
  await expect(page.getByText(text, { exact: true })).toBeVisible();
});
