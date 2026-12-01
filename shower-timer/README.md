# Shower Timer

A single-device PWA for timing showers. Designed for two people (adult + kid) sharing one phone, with a clocktower-style chime system and logged history.

## Features

- **Clocktower chimes** — at each interval, it sounds like a clock striking the hour: one deep **bong** per 5 minutes elapsed, plus one lighter **chime** per remaining minute. At 7 minutes: *BONG… ding ding*. At 10 minutes: *BONG… BONG*. You know exactly how long you've been in without looking at the screen.
- **Start chime** — a single soft chime confirms the timer started
- **Configurable interval** — default 2 minutes, adjustable 1–15 min in Settings
- **Multi-user** — tap your name to start. Each person gets their own color, history, and stats. Add/remove people in Settings.
- **Pause vs. Finish** — the big button pauses and resumes (safe to fumble; pausing never creates a new entry). A separate **Finish shower** button ends the shower deliberately. One shower is always exactly one history entry, no matter how many times it's paused and resumed.
- **Finish summary** — finishing jumps straight to the history screen and shows how the shower compared to that person's average ("🎉 3:30 — 3:00 faster than average!").
- **History & trends** — last 30 sessions per person shown as a bar chart, with a dashed average-time line overlaid on every bar so you can see at a glance which showers ran long or short. Each row is labeled with the date and a compact `(A)`/`(P)` morning/afternoon marker (in the device's local time zone), so morning and evening showers on the same day are easy to tell apart. Average, shortest, and longest times also displayed as stat cards.
- **Wake Lock** — on iOS 18.4+ (as a PWA added to Home Screen), the screen stays on automatically during the shower
- **Optional voice** — speech synthesis (off by default) can announce elapsed time after the chimes

## PWA / iOS considerations

| Capability | Status |
|---|---|
| Works in Safari tab | ✅ screen-on only |
| Add to Home Screen | ✅ recommended for Wake Lock |
| Wake Lock (screen stays on) | ✅ iOS 18.4+ |
| Audio when screen locked | ❌ iOS limitation — use Wake Lock |
| Offline use | ✅ once loaded, no network needed |

**Setup for best results on iPhone:**
1. Open the URL in Safari
2. Tap Share → "Add to Home Screen"
3. Launch from the Home Screen icon
4. Turn up volume and make sure the mute switch is off

## Clocktower chime system

At each interval (default every 2 minutes), the number of elapsed minutes is expressed as a clocktower sequence:

```
 2 min  →  ding ding
 4 min  →  ding ding ding ding
 5 min  →  BONG
 6 min  →  BONG ding
 8 min  →  BONG ding ding ding
10 min  →  BONG BONG
12 min  →  BONG BONG ding ding
15 min  →  BONG BONG BONG
```

Bongs (deep, ~1s resonance) mark 5-minute groups. Chimes (bright, ~400ms) mark individual minutes. Both are synthesized via the Web Audio API — no audio files needed.

## Files

```
index.html      Single-file PWA (~41 KB)
manifest.json   Web app manifest for Home Screen install
icon-192.png    PWA icon (192×192, generated with pure Python)
notes.md        Development log
```

## Technical notes

- No build step, no dependencies — serve `index.html` directly over HTTPS
- State stored in `localStorage` under key `shower_timer` (users, settings, sessions)
- Timer uses `setInterval` at 250ms resolution (not `requestAnimationFrame`) for better background reliability
- Audio synthesized with Web Audio API: C4+G4 bongs, A5+C#6 chimes
- Wake Lock re-requested on `visibilitychange` so it reactivates if the app is backgrounded and returned to
- Each shower is one record keyed by a `currentSessionId`; pausing and finishing *upsert* that record (never append), so pause→resume→finish yields a single history entry. Recorded only if duration > 10 seconds (avoids logging accidental taps)

## What's not here (native app would add)

- Background audio when screen locks (requires native iOS `AVAudioSession` with `.playback` category)
- Home screen widget showing last session time
- Push notifications (possible with iOS 16.4+ PWA, but requires a server)
