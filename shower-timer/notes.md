# Shower Timer — Dev Notes

## Goal
Single-device PWA for timing showers. Two users (adult + kid). Clocktower-style escalating chimes at configurable intervals. Wake Lock keeps screen on. History + simple trend bars.

## Key iOS/PWA findings
- Wake Lock (`navigator.wakeLock`) available iOS 18.4+ — keeps screen on, prerequisite for reliable audio
- Web Audio API stops when screen locks → Wake Lock is the fix
- Speech synthesis works but getVoices() returns [] on iOS; decided speech off by default since clocktower chimes convey elapsed time
- setInterval more reliable than RAF when backgrounded (moot with Wake Lock)
- PWA meta tags: apple-mobile-web-app-capable + apple-touch-icon needed for home screen install
- Physical mute switch silences Web Audio on iOS — need to warn users

## Architecture
- Single `index.html` + `manifest.json` in `shower-timer/`
- All logic inline (no build step, like round-timer)
- localStorage key: `shower_timer` — stores users, settings, sessions

## Clocktower audio design
- Start: single soft chime (A5, gain 0.4)
- At each interval: sequence of bongs (one per 5 min) + chimes (one per remaining min)
- Big bong: C4 (262 Hz), gain 0.85, decay ~900ms
- Regular chime: A5 (880 Hz), gain 0.55, decay ~350ms  
- 200ms gap between strokes
- Speech optional, off by default

## Sessions (decisions log)
- 2026-05-12: Chose clocktower pattern over simple double-ding; speech made optional since chimes already encode elapsed time
- 2026-05-12: Start ding added at user request
- 2026-07-01: Added an average-time reference line to the history bar chart
- 2026-07-14: Fixed duplicate-session bug + added a Finish flow (see
  `../shower-timer-duplicate-fix/`). Root cause: `stopTimer` always pushed a NEW session
  and Resume kept the accumulated clock, so pause→resume→stop logged two overlapping rows
  (a stray double-tap on the single Stop/Resume button was enough). Fix: one shower = one
  record via `currentSessionId` + `commitSession` upsert; the big button is now
  Pause/Resume and a separate green "Finish shower" button is the deliberate end.
  Finishing jumps to History with a summary comparing the shower to the person's average.

## Average line on history bars (2026-07-01)
- Request: draw a line on the history page showing the average shower time
- Since bar widths are already scaled as `duration / maxDur`, the average position as a % of track width (`avg / maxDur`) is the same for every row — computed once in `renderHistoryContent()` and applied to each `.bar-track` via an absolutely-positioned `.avg-line` div (`position:relative` on the track, dashed red line via `repeating-linear-gradient`)
- Added a small legend (dashed swatch + "avg <time>") next to the "Last N showers" title so the line's meaning is clear without extra explanation text
- Verified with Playwright: seeded `localStorage` with synthetic sessions, took a screenshot of the history screen — line lines up correctly across all bars and the legend shows the same average as the existing "Average" stat card
- Bug found in review: when a bar's fill is short, its duration label renders in `.bar-dur-outside` *outside* the track instead of inside the fill, which shrinks that row's `.bar-track` (it's `flex:1`) relative to rows where no outside label is present. Since the avg line is positioned as a `%` of its own track's width, the line landed at a different absolute x than on other rows — most visible on the shortest bar. First fix attempt: always render the `.bar-dur-outside` span with a fixed `width: 34px` reserved column so every track is the same width — this worked but was called out as ugly (a floating disconnected label off to the right).
- Better fix: dropped the reserved-width column entirely. `.bar-dur-outside` is now absolutely positioned *inside* `.bar-track` (`left: calc(<pct>% + 8px)`), right next to the end of the short fill, instead of living in a separate flex column outside the track. Removed `overflow: hidden` from `.bar-track` so the label isn't clipped near the fill edge. This also incidentally keeps every row's track width identical (no more variable sibling), so the avg line alignment fix falls out for free.

## AM/PM in history (2026-07-20)
- Request: mark AM/PM in the history so you can tell a morning shower from an evening one — "watch out for time zones."
- History rows previously showed only a date (`Today` / `Yest.` / `M/D`). With two people sharing the phone and often two showers a day, same-day entries were indistinguishable.
- First attempt stacked a full `7:12 AM` time on a second line under the date. Rejected: the extra line made every history row (and its bar) taller. Reverted.
- Final: a compact `(A)`/`(P)` marker appended to the date on the same line (`Today (A)`, `7/18 (P)`). Keeps rows single-line so bar thickness is unchanged; still answers the only question that matters here (morning vs evening). `fmtAmPm(iso)` is a one-liner returning `'A'`/`'P'`; rendered in a `.bar-ampm` span at 0.7 opacity so it reads as secondary to the date.
- **Time-zone care (the "watch out"):** sessions are stored as `startedAt = new Date(...).toISOString()`, i.e. UTC. The bug would be reading it back with `getUTCHours()` — a 7am shower would display as `P` depending on offset. Instead `fmtAmPm` uses local `getHours()`, so the marker reflects when the shower actually happened in the device's zone. This stays consistent with `fmtDate`, which already uses local `toDateString()`/`getDate()` — so the date label and the A/P never disagree (e.g. a 12:30 AM shower shows the right day *and* `A`).
- Verified with Playwright across `TZ=America/New_York`, `America/Los_Angeles`, `Asia/Kolkata`: UTC-stored timestamps resolve to local A/P (a 04:30 UTC timestamp is `A` in New York but `P` in LA). Screenshot confirms rows stay single-line with the marker beside the date.

## Rendering a screenshot of the app (local Playwright recipe)
This container has Chromium + Playwright pre-installed but the obvious paths are wrong; recipe that actually works:
- **Playwright module** is a global CommonJS install — `require('/opt/node22/lib/node_modules/playwright')`. `import 'playwright'` / `file://.../index.js` ESM resolution fails. Use a `.cjs` script (or `require`).
- **Chromium executable** — `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`, but `/opt/pw-browsers/chromium` is a *directory*, not the binary. The real binary is `/opt/pw-browsers/chromium-1194/chrome-linux/chrome` (version-suffixed). Pass it as `launch({ executablePath })`. Do **not** run `playwright install`.
- **Load the page** from `file://` + absolute path to `index.html` (no server needed — it's a single-file PWA).
- **Seed state before load:** this app reads `localStorage['shower_timer']` on boot, so inject it with `page.addInitScript((s)=>localStorage.setItem('shower_timer', JSON.stringify(s)), seed)` *before* `page.goto`.
- **Drive to the right screen:** the history screen only renders for a selected user. After load, `page.evaluate(() => { currentUserId='u1'; openHistory(); historyUserId='u1'; renderHistoryTabs(); renderHistoryContent(); })`, then `waitForTimeout(300)` before `screenshot`.
- **Time-zone testing:** set `TZ` in the environment for the whole node process (`TZ=America/Los_Angeles node shot.cjs …`) — Node reads it once at startup, so run the process once per zone rather than trying to change it mid-run.
- Working script kept at `shot.cjs` in this folder.
