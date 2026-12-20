# Pomo

A cheerful Pomodoro timer. Focus for 25 minutes, take a 5-minute break, and after
four rounds take a long one. Every finished focus session drops a tomato into today's
harvest, with a burst of confetti and a little tomato who cheers you on (and naps
during long breaks).

A fully static, offline-capable progressive web app: no server code, no build step,
no login. Settings and history live in the browser's localStorage.

## Features

- Focus, short break and long break timers, each with its own color palette that the
  whole page glides into.
- A progress ring (a styled `<progress>` element) with a glowing head.
- Accurate timing: the timer stores its end time, so it stays right in background tabs
  and survives a reload or closing the page.
- Auto-start for breaks and/or focus, a daily goal, "Today's harvest" and a stats
  dialog (today, streak, hours this week, last 7 days).
- Synthesized alert sounds (Chime, Marimba, Bell) with Web Audio, optional
  notifications, and a screen wake lock while a timer runs.
- Keyboard shortcuts: Space (start/pause), R (restart), S (skip), 1/2/3 (modes).
- Light (default), Dark or System appearance.
- English, French, Spanish and German, following the browser until you choose in Settings.

## Files

- `index.html`, `styles.css`, `app.js`: the app.
- `sound.js`: alert sounds. `confetti.js`: the celebration.
- `languages/`: all the text, in English, French, Spanish and German. `i18n.js` puts it on the page.
- `build/check-i18n.mjs`: finds missing or mismatched translations. Run it after changing any text.
- `sw.js`: offline cache. Bump `VERSION` whenever a cached file changes.
- `og.png`: the link-preview image for social media, rendered from
  `build/og/card.html` by `build/og/render.sh` (headless Chrome).
- `build/icons/render.sh`: renders the PNG icons from `icons/icon.svg` and
  `build/icons/full-bleed.svg` with headless Chrome.

## Where it lives

Published at https://mco.dev/pomo/. This repo is mounted in
[mco-gh/mco.dev](https://github.com/mco-gh/mco.dev) (a Hugo site) as a git submodule
at `static/pomo`, so **everything in this repo is public** at `https://mco.dev/pomo/...`.

## License

Code by Marc Cohen is licensed under the [Apache License 2.0](LICENSE). If you
redistribute it or build on it, keep the [NOTICE](NOTICE) file with your copy, as the
license requires. I'd also appreciate a credit in your README and on any website or app
you make from it, such as: *Based on [Pomo](https://github.com/mco-gh/pomo) by Marc Cohen.*
Third-party code and data keep their own licenses, as noted above and in `vendor/`.

© 2026 Marc Cohen
