const { test, expect } = require('@playwright/test');
const { openApp, wait, start, expectTimer, expectHarvest } = require('./helpers');

test('the fourth focus session earns a long break, then the round starts over', async ({ page }) => {
  await openApp(page);
  for (let n = 1; n <= 3; n++) {
    await expectTimer(page, `Focus #${n}`, '25:00');
    await start(page);
    await wait(page, 25);
    await expectTimer(page, 'Short break', '05:00');
    await wait(page, 5);
  }
  await expect(page.getByText('Long break after this one')).toBeVisible();
  await start(page);
  await wait(page, 25);
  await expectTimer(page, 'Long break', '15:00');
  await expectHarvest(page, '4 of 8');
  await wait(page, 15);
  await expectTimer(page, 'Focus #1', '25:00');
  await expect(page.getByText('4 more until a long break')).toBeVisible();
});
