const { expect } = require('@playwright/test');

// Every test starts at the same moment, on a clock the test moves by hand:
// Thursday 15 January 2026, noon UTC.
const NOON = Date.UTC(2026, 0, 15, 12);

/** Pomodoros finished on earlier days: history({ 1: 4 }) is four of 25 minutes yesterday. */
const history = (byDaysAgo) =>
  Object.entries(byDaysAgo).flatMap(([days, n]) => Array.from({ length: n }, (_, i) => ({ at: NOON - days * 864e5 + i * 18e5 - 36e5, min: 25 })));

/** Open the app with a stopped clock and, if given, a history from earlier days. */
async function openApp(page, { log } = {}) {
  await page.clock.install({ time: NOON });
  await page.addInitScript((entries) => {
    if (sessionStorage.getItem('seeded')) return; // seed once, so reloads keep what the app saved
    sessionStorage.setItem('seeded', '1');
    if (entries) localStorage.setItem('pomo:log', JSON.stringify(entries));
  }, log);
  await page.clock.pauseAt(NOON + 1000);
  await page.goto('/');
}

/** Let time pass, in minutes, and a moment more for the screen to catch up. */
const wait = (page, minutes) => page.clock.fastForward(minutes * 60000 + 50);

const button = (page, name) => page.getByRole('button', { name, exact: true });
const start = (page) => button(page, 'Start (Space)').click();

/** The dial: expectTimer(page, 'Focus #1', '25:00'). */
async function expectTimer(page, label, time) {
  await expect(page.getByText(label, { exact: true }).filter({ visible: true })).toBeVisible();
  await expect(page.getByText(time, { exact: true })).toBeVisible();
}

const expectHarvest = (page, text) =>
  expect(page.getByRole('region', { name: 'Today\'s harvest' }).getByRole('paragraph').first()).toHaveText(text);

/** One figure in the stats window. */
const stat = (page, label) => page.getByRole('dialog', { name: 'Your stats' }).getByRole('listitem').filter({ hasText: label });

module.exports = { history, openApp, wait, button, start, expectTimer, expectHarvest, stat };
