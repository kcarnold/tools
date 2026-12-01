import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const zip = fileURLToPath(new URL('hello.zip', import.meta.url));

// Loads js-dos from jsdelivr, so this needs the network.
test('runs the chosen program from a dropped ZIP', async ({ page }) => {
  await page.goto('/dos-runner/');
  await page.setInputFiles('#file', zip);
  await expect(page.locator('#exe')).toHaveValue('GAME/HELLO.COM');
  await page.click('#run');
  await expect(page.locator('#dos canvas').first()).toBeVisible({ timeout: 30_000 });
  // Give DOSBox time to boot and run the program, then look at the screen.
  await page.waitForTimeout(8000);
  await page.screenshot({ path: test.info().outputPath('dos.png') });
});
