const { test, expect } = require('@playwright/test');
const { openApp, wait, button, start, expectTimer, expectHarvest } = require('./helpers');

test('pausing stops the time, restarting refills it, skipping harvests nothing', async ({ page }) => {
  await openApp(page);
  await start(page);
  await wait(page, 5);
  await button(page, 'Pause (Space)').click();
  await wait(page, 10);
  await expectTimer(page, 'Focus #1', '20:00');
  await button(page, 'Resume (Space)').click();
  await wait(page, 3);
  await expectTimer(page, 'Focus #1', '17:00');

  await button(page, 'Restart this timer').click();
  await expectTimer(page, 'Focus #1', '25:00');
  await expect(button(page, 'Pause (Space)')).toBeVisible(); // still running
  await wait(page, 1);
  await expectTimer(page, 'Focus #1', '24:00');

  await button(page, 'Skip to the next timer').click();
  await expectTimer(page, 'Short break', '05:00');
  await expect(button(page, 'Start (Space)')).toBeVisible();
  await expectHarvest(page, '0 of 8');
});

test('the keyboard does it all too', async ({ page }) => {
  await openApp(page);
  await page.keyboard.press('Space');
  await wait(page, 5);
  await page.keyboard.press('Space');
  await expectTimer(page, 'Focus #1', '20:00');
  await expect(button(page, 'Resume (Space)')).toBeVisible();
  await page.keyboard.press('r');
  await expectTimer(page, 'Focus #1', '25:00');
  await page.keyboard.press('s');
  await expectTimer(page, 'Short break', '05:00');
  await page.keyboard.press('3');
  await expectTimer(page, 'Long break', '15:00');
});
