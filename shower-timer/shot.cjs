// Render a screenshot of the shower timer's history screen with seeded data.
//
// Usage:  node shot.cjs <abs-path-to-index.html> <out.png>
//   e.g.  TZ=America/Los_Angeles node shot.cjs "$(pwd)/index.html" /tmp/history.png
//
// Notes on this container's Playwright setup (see notes.md "Rendering a screenshot"):
//  - Playwright is a global CommonJS install (require the absolute path below).
//  - The Chromium binary is version-suffixed; /opt/pw-browsers/chromium is a dir,
//    the actual executable is chromium-<ver>/chrome-linux/chrome.
//  - The app boots from localStorage['shower_timer'], so seed it via addInitScript
//    BEFORE goto, then drive to the history screen with evaluate().
//  - TZ is read once at process start, so run this once per zone to test time zones.

const { chromium } = require('/opt/node22/lib/node_modules/playwright');

const CHROME = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';

(async () => {
  const htmlPath = process.argv[2];
  const outPath = process.argv[3];
  if (!htmlPath || !outPath) {
    console.error('usage: node shot.cjs <abs-path-to-index.html> <out.png>');
    process.exit(1);
  }

  // Build synthetic sessions relative to "now" so Today/Yest. labels populate.
  function mk(daysAgo, h, m) {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    d.setHours(h, m, 0, 0);
    return d.toISOString(); // stored as UTC, exactly like the app does
  }
  const seed = {
    users: [{ id: 'u1', name: 'Kai', icon: '🧒', color: '#38bdf8' }],
    settings: { intervalMinutes: 2, speechEnabled: false },
    sessions: [
      { id: 's1', userId: 'u1', durationMs: 210000, startedAt: mk(0, 7, 12) },
      { id: 's2', userId: 'u1', durationMs: 330000, startedAt: mk(0, 20, 3) },
      { id: 's3', userId: 'u1', durationMs: 180000, startedAt: mk(1, 19, 45) },
      { id: 's4', userId: 'u1', durationMs: 420000, startedAt: mk(2, 12, 5) },
      { id: 's5', userId: 'u1', durationMs: 150000, startedAt: mk(3, 0, 30) },
    ],
  };

  const b = await chromium.launch({ executablePath: CHROME });
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  await p.addInitScript((s) => {
    localStorage.setItem('shower_timer', JSON.stringify(s));
  }, seed);
  await p.goto('file://' + htmlPath);
  await p.waitForTimeout(300);
  await p.evaluate(() => {
    currentUserId = 'u1';
    openHistory();
    historyUserId = 'u1';
    renderHistoryTabs();
    renderHistoryContent();
  });
  await p.waitForTimeout(300);
  await p.screenshot({ path: outPath });
  await b.close();
  console.log('wrote ' + outPath);
})();
