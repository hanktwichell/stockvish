// Starts the desktop app for the tests, with its own user data and library.
import { _electron } from 'playwright-core';
import electron from 'electron';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DESKTOP = path.resolve(import.meta.dirname, '..');
export const FIXTURES = path.resolve(DESKTOP, '..', 'app', 'test', 'fixtures');

/** STOCKVISH_APP: a packaged app's executable to test instead of the checkout. */
export async function launch(settings = {}, { args = [], dir = mkdtempSync(path.join(os.tmpdir(), 'stockvish-test-')) } = {}) {
  const userData = path.join(dir, 'user'), library = path.join(dir, 'Library'), downloads = path.join(dir, 'Downloads');
  for (const d of [userData, downloads]) mkdirSync(d, { recursive: true });
  writeFileSync(path.join(userData, 'settings.json'), JSON.stringify({ library, watchFolder: downloads, autoUpdate: false, window: { width: 1400, height: 1000 }, ...settings }));
  const flags = [`--user-data-dir=${userData}`, ...(process.platform === 'linux' ? ['--no-sandbox'] : []), ...args];
  const packaged = process.env.STOCKVISH_APP;
  const app = await _electron.launch({ executablePath: packaged || electron, args: packaged ? flags : [DESKTOP, ...flags], timeout: 60_000 });
  try {
    const page = await app.firstWindow();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(`${m.text()} ${m.location().url}`); });
    await page.waitForURL('stockvish://app/', { timeout: 60_000 });
    await page.waitForFunction(() => document.querySelectorAll('#species-list option').length > 0, null, { timeout: 60_000 });
    return { app, page, errors, dir, userData, library, downloads };
  } catch (e) {
    // Or the test process would wait for the app forever.
    app.process().kill('SIGKILL');
    throw e;
  }
}

/** Clicks a menu item by its labels. */
export const menu = (app, ...labels) => app.evaluate(({ Menu }, names) => {
  let items = Menu.getApplicationMenu().items, item;
  for (const n of names) { item = items.find(i => i.label === n); if (!item) throw new Error(`no menu item ${n}`); items = item.submenu?.items || []; }
  item.click();
}, labels);
