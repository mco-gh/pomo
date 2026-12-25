const { test, expect } = require('@playwright/test');
const { openApp, wait, button, start, expectTimer, expectHarvest } = require('./helpers');

test('your own lengths, goal and automatic starts are used and kept', async ({ page }) => {
  await openApp(page);
  await button(page, 'Settings').click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  await settings.getByLabel('Focus', { exact: true }).fill('10');
  await settings.getByLabel('Short break').fill('3');
  await settings.getByLabel('Long break', { exact: true }).fill('20');
  await settings.getByLabel('Long break after every').fill('2');
  await settings.getByLabel('Daily goal').fill('2');
  await settings.getByText('Start breaks automatically').click(); // off
  await settings.getByText('Start focus automatically after a break').click(); // on
  await button(page, 'Done').click();

  await page.reload();
  await expectTimer(page, 'Focus #1', '10:00');
  await start(page);
  await wait(page, 10);
  await expectTimer(page, 'Short break', '03:00');
  await wait(page, 5);
  await expectTimer(page, 'Short break', '03:00'); // the break waits
  await start(page);
  await wait(page, 3);
  await expectTimer(page, 'Focus #2', '10:00');
  await wait(page, 10); // focus started by itself
  await expectTimer(page, 'Long break', '20:00');
  await expectHarvest(page, '2 of 2');
  await expect(page.getByText('Goal reached! 🎉')).toBeVisible();
});
