const { test, expect } = require('@playwright/test');
const { openApp, wait, button, start, expectTimer, expectHarvest } = require('./helpers');

test('a finished focus session is harvested and a break begins', async ({ page }) => {
  await openApp(page);
  await expectTimer(page, 'Focus #1', '25:00');
  await expectHarvest(page, '0 of 8');
  await page.getByRole('textbox', { name: 'What are you working on?' }).fill('Write the report');
  await start(page);
  await wait(page, 24);
  await expectTimer(page, 'Focus #1', '01:00');
  await expect(page).toHaveTitle('01:00 · Focus');
  await expectHarvest(page, '0 of 8');

  await wait(page, 1);
  await expectTimer(page, 'Short break', '05:00'); // running already
  await expect(button(page, 'Pause (Space)')).toBeVisible();
  await expectHarvest(page, '1 of 8');
  await expect(page.getByText('3 more until a long break')).toBeVisible();

  await wait(page, 5);
  await expectTimer(page, 'Focus #2', '25:00'); // waits for you
  await expect(button(page, 'Start (Space)')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'What are you working on?' })).toHaveValue('Write the report');
});
