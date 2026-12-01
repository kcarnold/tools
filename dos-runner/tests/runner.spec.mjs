import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const zip = fileURLToPath(new URL('hello.zip', import.meta.url));

test('runs the chosen program from a dropped ZIP', async ({ page }) => {
  // Everything should come from this site: fail on any outside request.
  const outside = [];
  page.on('request', r => { if (!/^(http:\/\/localhost|blob:|data:)/.test(r.url())) outside.push(r.url()); });
  await page.goto('/dos-runner/');
  await page.setInputFiles('#file', zip);
  await expect(page.locator('#exe')).toHaveValue('GAME/HELLO.COM');
  await page.click('#run');
  await expect(page.locator('#dos canvas').first()).toBeVisible({ timeout: 30_000 });
  // Give DOSBox time to boot and run the program, then look at the screen.
  await page.waitForTimeout(8000);
  expect(outside).toEqual([]);
  await page.screenshot({ path: test.info().outputPath('dos.png') });
});
