const { test, expect } = require('@playwright/test');
const { openApp, wait, button, start, expectTimer } = require('./helpers');

test('the language changes without disturbing the timer', async ({ page }) => {
  await openApp(page);
  await start(page);
  await wait(page, 5);
  await button(page, 'Settings').click();
  await page.getByLabel('Language').selectOption('Français');
  await button(page, 'Terminé').click();
  await expectTimer(page, 'Concentration n° 1', '20:00');
  await expect(button(page, 'Pause (Espace)')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'La récolte du jour' })).toBeVisible();
  await expect(page.getByText('Encore 4 avant la grande pause')).toBeVisible();
});
