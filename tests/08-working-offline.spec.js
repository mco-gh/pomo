const { test, expect } = require('@playwright/test');
const { openApp, wait, button, start, expectTimer, expectHarvest } = require('./helpers');

test.use({ serviceWorkers: 'allow' });

test('after one visit the timer opens and works without a network', async ({ page, context }) => {
  await openApp(page);
  await page.evaluate(() => navigator.serviceWorker.ready); // the offline copy is saved
  await context.setOffline(true);
  await page.reload();
  await start(page);
  await wait(page, 25);
  await expectTimer(page, 'Short break', '05:00');
  await expectHarvest(page, '1 of 8');
  await button(page, 'Settings').click(); // a language never used before works too
  await page.getByLabel('Language').selectOption('Français');
  await expect(button(page, 'Terminé')).toBeVisible();
});
