import { unlock, play, pop } from './sound.js';
import { burst } from './confetti.js';

const $ = (id) => document.getElementById(id);
const KEYS = { settings: 'pomo:settings', state: 'pomo:state', log: 'pomo:log', task: 'pomo:task', scheme: 'pomo:scheme' };
const MODES = {
  focus: { label: 'Focus', title: 'Focus' },
  short: { label: 'Short break', title: 'Break' },
  long: { label: 'Long break', title: 'Long break' },
};
const COLORS = {
  focus: ['#ff4d4f', '#ff8f3c', '#ffcf3f', '#ff7eb6', '#2fb36d'],
  short: ['#12b886', '#22c3e6', '#b5e86a', '#ffcf3f', '#ff7eb6'],
  long: ['#7c4dff', '#4aa8ff', '#ff7eb6', '#ffcf3f', '#22c3e6'],
};
const DEFAULTS = {
  focus: 25, short: 5, long: 15, interval: 4, goal: 8,
  autoBreak: true, autoFocus: false,
  sound: 'chime', volume: 0.6, notify: false, wake: true,
};

const load = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const save = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
};

const settings = { ...DEFAULTS, ...load(KEYS.settings, {}) };
let log = load(KEYS.log, []); // [{ at: epoch ms, min: minutes }]
// status: idle | running | paused. endAt is set while running; left (ms) otherwise.
let state = { mode: 'focus', status: 'idle', endAt: 0, left: settings.focus * 60000, cycle: 0, ...load(KEYS.state, {}) };

const duration = (mode = state.mode) => settings[mode] * 60000;
const remaining = () => (state.status === 'running' ? Math.max(0, state.endAt - Date.now()) : state.left);
const persist = () => save(KEYS.state, state);

// ---- Dates and history ----
const dayKey = (t) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const todayCount = () => { const k = dayKey(Date.now()); return log.filter((e) => dayKey(e.at) === k).length; };
function streak() {
  const days = new Set(log.map((e) => dayKey(e.at)));
  const d = new Date();
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1); // today isn't over yet
  let n = 0;
  while (days.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// ---- Rendering ----
const dial = $('dial');
const ring = $('ring');
const fmt = (ms) => {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

const MESSAGES = {
  focus: {
    idle: ['Ready when you are.', 'One thing at a time. Pick it, then press Start.', 'Small steps, big harvest.'],
    running: ["Deep focus. You've got this.", 'Stay with it. Distractions can wait.', 'In the zone. 🍅', 'Every minute counts.'],
    paused: ['Paused. Take a breath, then dive back in.'],
  },
  short: {
    idle: ['Nice work! Time for a little break.'],
    running: ['Stretch, sip some water, look out a window.', 'Roll your shoulders. Blink a few times.', 'Breathe in… and out.'],
    paused: ['Break paused.'],
  },
  long: {
    idle: ['You earned a long break. 🌴'],
    running: ['Go for a walk. Grab a snack. Rest your eyes.', 'Recharge. Your brain is filing everything away.'],
    paused: ['Long break paused.'],
  },
};
let messageKey = '';
function updateMessage() {
  const key = `${state.mode}:${state.status}`;
  if (key === messageKey) return;
  messageKey = key;
  const options = MESSAGES[state.mode][state.status];
  $('message').textContent = options[Math.floor(Math.random() * options.length)];
}

function renderTime() {
  const left = remaining();
  const total = duration();
  const done = total ? Math.min(1000, Math.round((1 - left / total) * 1000)) : 0;
  const time = fmt(left);
  $('time').textContent = time;
  ring.value = done;
  ring.setAttribute('aria-valuetext', `${time} left`);
  dial.style.setProperty('--value', done);
  document.title = state.status === 'idle' ? 'Pomo — a cheerful Pomodoro timer' : `${time} · ${MODES[state.mode].title}${state.status === 'paused' ? ' (paused)' : ''}`;
}

const TOMATO = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 8.5c-6.6 0-12 4.4-12 10.4S9.4 29 16 29s12-4.1 12-10.1S22.6 8.5 16 8.5Z" fill="#ff4d4f"/><path d="M16 6v4.2M16 9.5c-2.2-2.4-5.3-2.6-7-1.6 2 .4 3.6 1.6 4.4 3M16 9.5c2.2-2.4 5.3-2.6 7-1.6-2 .4-3.6 1.6-4.4 3" fill="none" stroke="#2fb36d" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="10.5" cy="15.5" rx="2.4" ry="1.4" fill="#fff" opacity=".55" transform="rotate(-30 10.5 15.5)"/></svg>';
let shown = -1;
function renderHarvest(fresh = false) {
  const count = todayCount();
  $('today-count').textContent = count;
  $('goal').textContent = settings.goal;
  if (count !== shown) {
    const slots = Math.max(settings.goal, count);
    $('basket').innerHTML = Array.from({ length: slots }, (_, i) => {
      const cls = i >= count ? 'empty' : `${i >= settings.goal ? 'bonus' : ''} ${fresh && i === count - 1 ? 'fresh' : ''}`;
      return `<li class="${cls.trim()}">${TOMATO}</li>`;
    }).join('');
    shown = count;
  }
  const n = settings.interval;
  const inCycle = state.cycle % n;
  const dots = Array.from({ length: n }, (_, i) => `<i class="${i < inCycle ? 'on' : ''}"></i>`).join('');
  const toGo = n - inCycle;
  const goalText = count >= settings.goal ? ` · Goal reached! 🎉` : '';
  $('cycle-text').innerHTML = `<span class="dots" aria-hidden="true">${dots}</span><span>${toGo === 1 ? 'Long break after this one' : `${toGo} more until a long break`}${goalText}</span>`;
}

function render() {
  document.body.dataset.mode = state.mode;
  document.body.dataset.status = state.status;
  for (const input of document.querySelectorAll('input[name="mode"]')) input.checked = input.value === state.mode;
  const focusNo = (state.cycle % settings.interval) + 1;
  $('label').textContent = state.mode === 'focus' ? `Focus #${focusNo}` : MODES[state.mode].label;
  $('go-text').textContent = state.status === 'running' ? 'Pause' : state.status === 'paused' ? 'Resume' : 'Start';
  $('go').setAttribute('aria-label', `${$('go-text').textContent} (Space)`);
  updateMessage();
  renderTime();
  renderHarvest();
}

// ---- Timer ----
let finishTimer = 0;
let loop = 0;

function schedule() {
  clearTimeout(finishTimer);
  cancelAnimationFrame(loop);
  if (state.status !== 'running') return;
  finishTimer = setTimeout(() => finish(), Math.max(0, state.endAt - Date.now()) + 20);
  const frame = () => {
    if (state.status !== 'running') return;
    if (Date.now() >= state.endAt) return finish();
    renderTime();
    loop = requestAnimationFrame(frame);
  };
  loop = requestAnimationFrame(frame);
}
// Animation frames stop in hidden tabs; keep the tab title ticking anyway.
setInterval(() => {
  if (state.status !== 'running') return;
  if (Date.now() >= state.endAt) finish(); else if (document.hidden) renderTime();
}, 1000);

function start() {
  unlock();
  if (state.status === 'running') return;
  state.endAt = Date.now() + state.left;
  state.status = 'running';
  persist();
  pop(settings.sound === 'off' ? 0 : settings.volume);
  wake(true);
  render();
  schedule();
}

function pause() {
  if (state.status !== 'running') return;
  state.left = remaining();
  state.status = 'paused';
  persist();
  wake(false);
  render();
  schedule();
}

function setMode(mode, { autostart = false } = {}) {
  state.mode = mode;
  state.status = 'idle';
  state.left = duration(mode);
  persist();
  if (autostart) start();
  else { wake(false); render(); schedule(); }
}

function restart() {
  const running = state.status === 'running';
  state.status = 'idle';
  state.left = duration();
  persist();
  if (running) start(); else { render(); schedule(); }
}

function next({ completed }) {
  if (state.mode === 'focus') {
    if (completed) state.cycle++;
    const long = state.cycle > 0 && state.cycle % settings.interval === 0;
    setMode(long ? 'long' : 'short', { autostart: completed && settings.autoBreak });
  } else {
    if (state.mode === 'long') state.cycle = 0;
    setMode('focus', { autostart: completed && settings.autoFocus });
  }
}

let cheerTimer = 0;
function finish({ quiet = false } = {}) {
  if (state.status !== 'running') return;
  const wasFocus = state.mode === 'focus';
  state.status = 'idle';
  if (wasFocus) {
    log.push({ at: state.endAt, min: settings.focus, task: ($('task').value || '').trim() || undefined });
    const cutoff = Date.now() - 400 * 864e5;
    log = log.filter((e) => e.at > cutoff);
    save(KEYS.log, log);
  }
  const finishedMode = state.mode;
  next({ completed: true });

  if (quiet) return;
  play(settings.sound, settings.volume);
  notify(finishedMode);
  if (wasFocus) {
    renderHarvest(true);
    const r = dial.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, COLORS.focus);
  }
  const mascot = $('mascot');
  mascot.classList.add('cheer');
  clearTimeout(cheerTimer);
  cheerTimer = setTimeout(() => mascot.classList.remove('cheer'), 2200);
  if (navigator.vibrate) navigator.vibrate([120, 80, 120]);
}

// ---- Notifications ----
async function notify(finishedMode) {
  if (!settings.notify || !('Notification' in window) || Notification.permission !== 'granted') return;
  if (!document.hidden && document.hasFocus()) return;
  const title = finishedMode === 'focus' ? '🍅 Focus session done!' : '⏰ Break is over';
  const body = finishedMode === 'focus'
    ? `Time for a ${state.mode === 'long' ? 'long ' : ''}break. ${todayCount()} today.`
    : 'Ready for another round of focus?';
  const options = { body, icon: './icons/icon-192.png', badge: './icons/icon-192.png', tag: 'pomo', renotify: true };
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) reg.showNotification(title, options); else new Notification(title, options);
  } catch {}
}

// ---- Screen wake lock ----
let lock = null;
async function wake(on) {
  if (!('wakeLock' in navigator)) return;
  if (on && settings.wake && state.status === 'running' && !document.hidden) {
    if (lock) return;
    try {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => { lock = null; });
    } catch { lock = null; }
  } else if (lock) {
    lock.release().catch(() => {});
    lock = null;
  }
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { wake(true); renderTime(); schedule(); }
});

// ---- Controls ----
$('go').addEventListener('click', () => (state.status === 'running' ? pause() : start()));
$('reset').addEventListener('click', restart);
// The whole dial is a big start/pause target too (the Start button covers keyboard users).
dial.addEventListener('click', () => $('go').click());
$('skip').addEventListener('click', () => { unlock(); next({ completed: false }); });
$('modes').addEventListener('change', (e) => setMode(e.target.value));

const task = $('task');
task.value = load(KEYS.task, '');
task.addEventListener('input', () => save(KEYS.task, task.value));
task.addEventListener('keydown', (e) => { if (e.key === 'Enter') task.blur(); });

document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
  if (e.target.closest('input, textarea, select, [contenteditable]')) return;
  const key = e.key.toLowerCase();
  if (key === ' ') { e.preventDefault(); if (!e.target.closest('button')) $('go').click(); }
  else if (key === 'r') restart();
  else if (key === 's') { unlock(); next({ completed: false }); }
  else if (key in { 1: 1, 2: 1, 3: 1 }) setMode(['focus', 'short', 'long'][key - 1]);
});

// ---- Dialogs ----
const hasClosedBy = 'closedBy' in HTMLDialogElement.prototype;
for (const dialog of document.querySelectorAll('dialog')) {
  if (hasClosedBy) continue;
  // Light-dismiss fallback where closedby isn't supported.
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (r.top <= e.clientY && e.clientY <= r.bottom && r.left <= e.clientX && e.clientX <= r.right) return;
    dialog.close();
  });
}
$('open-about').addEventListener('click', () => $('about').showModal());
$('open-stats').addEventListener('click', () => { renderStats(); $('stats').showModal(); });
$('open-settings').addEventListener('click', () => { fillSettings(); $('settings').showModal(); });

function confirmBox(title, text) {
  const dialog = $('confirm');
  $('confirm-title').textContent = title;
  $('confirm-text').textContent = text;
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise((resolve) => dialog.addEventListener('close', () => resolve(dialog.returnValue === 'ok'), { once: true }));
}

// ---- Stats ----
function renderStats() {
  const now = new Date();
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const k = dayKey(d);
    days.push({ d, n: log.filter((e) => dayKey(e.at) === k).length, today: i === 0 });
  }
  const weekMin = log.filter((e) => e.at >= days[0].d.getTime()).reduce((sum, e) => sum + e.min, 0);
  $('st-today').textContent = todayCount();
  $('st-streak').textContent = streak();
  $('st-week').textContent = weekMin >= 60 ? `${(weekMin / 60).toFixed(weekMin % 60 ? 1 : 0)}h` : `${weekMin}m`;
  $('st-total').textContent = log.length;
  const max = Math.max(settings.goal, ...days.map((x) => x.n));
  $('bars').innerHTML = days.map(({ d, n, today }) => {
    const label = today ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'short' });
    const full = d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
    return `<li class="${today ? 'today' : ''}" aria-label="${full}: ${n} pomodoro${n === 1 ? '' : 's'}">
      <span class="n" aria-hidden="true">${n}</span>
      <span class="bar" style="block-size:${(n / max) * 100}%" aria-hidden="true"></span>
      <span class="d" aria-hidden="true">${label}</span></li>`;
  }).join('');
}

// ---- Settings ----
const NUMS = { focus: [1, 180], short: [1, 60], long: [1, 90], interval: [2, 12], goal: [1, 30] };
const CHECKS = ['autoBreak', 'autoFocus', 'notify', 'wake'];
function fillSettings() {
  for (const k of Object.keys(NUMS)) $(`s-${k}`).value = settings[k];
  for (const k of CHECKS) $(`s-${k}`).checked = settings[k];
  for (const input of document.querySelectorAll('input[name="sound"]')) input.checked = input.value === settings.sound;
  $('s-volume').value = settings.volume;
  $('s-volume').disabled = settings.sound === 'off';
  syncScheme();
  updateNotifyHelp();
}
const saveSettings = () => save(KEYS.settings, settings);

for (const [k, [min, max]] of Object.entries(NUMS)) {
  $(`s-${k}`).addEventListener('change', (e) => {
    const v = Math.round(Number(e.target.value));
    settings[k] = Number.isFinite(v) && v > 0 ? Math.min(max, Math.max(min, v)) : DEFAULTS[k];
    e.target.value = settings[k];
    saveSettings();
    if (k in MODES && state.status === 'idle' && state.mode === k) state.left = duration();
    persist();
    shown = -1;
    render();
  });
}
for (const k of CHECKS) {
  $(`s-${k}`).addEventListener('change', async (e) => {
    settings[k] = e.target.checked;
    if (k === 'notify' && settings.notify && 'Notification' in window && Notification.permission === 'default') {
      const result = await Notification.requestPermission();
      if (result !== 'granted') { settings.notify = false; e.target.checked = false; }
    }
    if (k === 'wake') wake(settings.wake);
    saveSettings();
    updateNotifyHelp();
  });
}
function updateNotifyHelp() {
  const help = $('notify-help');
  if (!('Notification' in window)) { help.textContent = "This browser can't show notifications."; help.hidden = false; $('s-notify').disabled = true; return; }
  help.hidden = Notification.permission !== 'denied';
  help.textContent = 'Notifications are blocked for this site. Allow them in your browser settings to turn this on.';
  $('s-notify').disabled = Notification.permission === 'denied';
}
$('s-sound').addEventListener('change', (e) => {
  settings.sound = e.target.value;
  $('s-volume').disabled = settings.sound === 'off';
  saveSettings();
  unlock();
  play(settings.sound, settings.volume);
});
$('s-volume').addEventListener('change', (e) => {
  settings.volume = Number(e.target.value);
  saveSettings();
  unlock();
  play(settings.sound, settings.volume);
});

$('reset-today').addEventListener('click', async () => {
  if (!(await confirmBox('Clear today?', "This removes today's tomatoes from your history."))) return;
  const k = dayKey(Date.now());
  log = log.filter((e) => dayKey(e.at) !== k);
  save(KEYS.log, log);
  shown = -1;
  render();
});
$('reset-all').addEventListener('click', async () => {
  if (!(await confirmBox('Clear all history?', 'Every tomato, streak and stat will be gone for good.'))) return;
  log = [];
  save(KEYS.log, log);
  state.cycle = 0;
  persist();
  shown = -1;
  render();
});

// ---- Appearance ----
const schemeMeta = document.querySelector('meta[name="color-scheme"]');
const darkQuery = matchMedia('(prefers-color-scheme: dark)');
function setScheme(value) {
  schemeMeta.content = value;
  save(KEYS.scheme, value);
  syncScheme();
}
function syncScheme() {
  const value = ['light', 'dark'].includes(schemeMeta.content) ? schemeMeta.content : 'light dark';
  for (const input of document.querySelectorAll('input[name="scheme"]')) input.checked = input.value === value;
  $('scheme-system').textContent = `System (${darkQuery.matches ? 'dark' : 'light'})`;
}
$('scheme').addEventListener('change', (e) => setScheme(e.target.value));
darkQuery.addEventListener('change', syncScheme);

addEventListener('storage', (e) => {
  if (e.key === KEYS.scheme) {
    try { schemeMeta.content = JSON.parse(e.newValue) ?? 'light'; } catch { schemeMeta.content = 'light'; }
  }
});

// iPhone and iPad: Safari has no install API, so the Install button never appears there.
// Show how to install by hand instead (Share, then Add to Home Screen).
{
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches) {
    document.getElementById('install-tip').hidden = false;
    const field = document.getElementById('install-field');
    if (field) { field.hidden = false; document.getElementById('install').parentElement.hidden = true; }
  }
}

// ---- Install ----
let installEvent = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; $('install').hidden = false; });
$('install').addEventListener('click', async () => {
  if (!installEvent) return;
  installEvent.prompt();
  await installEvent.userChoice;
  installEvent = null;
  $('install').hidden = true;
});
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// ---- Boot ----
if (!MODES[state.mode]) state.mode = 'focus';
if (state.status === 'running' && Date.now() >= state.endAt) {
  // The timer ran out while the page was closed: count it, quietly.
  finish({ quiet: Date.now() - state.endAt > 60000 });
} else if (state.status === 'idle') {
  state.left = duration();
}
render();
schedule();
wake(true);
requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove('preload')));
