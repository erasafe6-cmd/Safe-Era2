import fs from 'node:fs';
import { defineConfig } from '@playwright/test';

const CHROME_HEADLESS_SHELL =
  '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell';

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  fullyParallel: true,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    ...(fs.existsSync(CHROME_HEADLESS_SHELL)
      ? { launchOptions: { executablePath: CHROME_HEADLESS_SHELL } }
      : {}),
  },
});
