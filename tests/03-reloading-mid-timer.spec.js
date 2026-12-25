const { test, expect } = require('@playwright/test');
const { openApp, wait, button, start, expectTimer, expectHarvest } = require('./helpers');

test('a running timer keeps counting through a reload', async ({ page }) => {
  await openApp(page);
  await start(page);
  await wait(page, 10);
  await page.reload();
  await expectTimer(page, 'Focus #1', '15:00');
  await expect(button(page, 'Pause (Space)')).toBeVisible();
});

test('a timer that ran out while the page was closed still counts', async ({ page }) => {
  await openApp(page);
  await start(page);
  await page.goto('about:blank');
  await wait(page, 30);
  await page.goto('/');
  await expectHarvest(page, '1 of 8');
  await expectTimer(page, 'Short break', '05:00');
});

test('a paused timer is still paused after a reload', async ({ page }) => {
  await openApp(page);
  await start(page);
  await wait(page, 5);
  await button(page, 'Pause (Space)').click();
  await wait(page, 60);
  await page.reload();
  await expectTimer(page, 'Focus #1', '20:00');
  await expect(button(page, 'Resume (Space)')).toBeVisible();
});
