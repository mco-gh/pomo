const { test, expect } = require('@playwright/test');
const { history, openApp, wait, button, start, expectHarvest, stat } = require('./helpers');

const clear = async (page, name, title, answer) => {
  await button(page, name).click();
  const confirm = page.getByRole('dialog', { name: title });
  await confirm.getByRole('button', { name: answer, exact: true }).click();
  await expect(confirm).toBeHidden();
};

test('the numbers match the history, and can be cleared', async ({ page }) => {
  // The gap on day 3 ends the streak; day 9 is outside this week.
  await openApp(page, { log: history({ 1: 4, 2: 1, 4: 2, 9: 3 }) });
  await start(page);
  await wait(page, 25);
  await button(page, 'Your stats').click();
  await expect(stat(page, 'today').first()).toHaveText('1today');
  await expect(stat(page, 'day streak')).toHaveText('3day streak');
  await expect(stat(page, 'focused this week')).toHaveText('3.3hfocused this week'); // 8 × 25 minutes
  await expect(stat(page, 'all time')).toHaveText('11all time');
  await expect(page.getByRole('listitem', { name: 'Wednesday, January 14: 4 pomodoros' })).toBeVisible();
  await expect(page.getByRole('listitem', { name: 'Thursday, January 15: 1 pomodoro' })).toBeVisible();
  await button(page, 'Close').click();

  await button(page, 'Settings').click();
  await clear(page, 'Clear today', 'Clear today?', 'Cancel');
  await clear(page, 'Clear today', 'Clear today?', 'Clear');
  await button(page, 'Done').click();
  await expectHarvest(page, '0 of 8');
  await button(page, 'Your stats').click();
  await expect(stat(page, 'all time')).toHaveText('10all time');
  await expect(stat(page, 'day streak')).toHaveText('2day streak'); // today isn't over yet
  await button(page, 'Close').click();

  await button(page, 'Settings').click();
  await clear(page, 'Clear all history', 'Clear all history?', 'Clear');
  await button(page, 'Done').click();
  for (const again of [false, true]) {
    if (again) await page.reload();
    await button(page, 'Your stats').click();
    await expect(stat(page, 'all time')).toHaveText('0all time');
  }
});
