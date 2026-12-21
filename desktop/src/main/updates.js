// Auto-update through electron-updater, from the desktop release on GitHub (electron-builder.yml, "publish").
import { app, shell } from 'electron';
import { existsSync } from 'node:fs';
import path from 'node:path';

const DOWNLOADS = 'https://github.com/hanktwichell/stockvish/releases/tag/desktop-latest';

export function startUpdates({ settings, log, notify, isReady }) {
  // app-update.yml is written by electron-builder: absent in development and in builds without a publish target.
  const possible = app.isPackaged && existsSync(path.join(process.resourcesPath, 'app-update.yml'));
  let status = possible ? '' : 'This build does not update itself.';
  let updater = null, asked = false;
  const say = (...a) => { if (isReady()) notify(...a); };

  async function load() {
    if (updater) return updater;
    updater = (await import('electron-updater')).default.autoUpdater;
    updater.logger = { info: m => log(`updates: ${m}`), warn: m => log(`updates: ${m}`), error: m => log(`updates: ${m}`), debug: () => {} };
    updater.on('update-not-available', () => { status = 'Up to date.'; if (asked) say('Stockvish is up to date.'); });
    updater.on('update-downloaded', u => {
      status = `Version ${u.version} is ready to install.`;
      say(`Stockvish ${u.version} is ready.`, ['Restart now', 'When I quit'], i => { if (i === 0) updater.quitAndInstall(); });
    });
    updater.on('error', e => {
      status = 'The last check for updates failed.';
      // macOS installs updates only into signed apps, so an unsigned build can only point to the download.
      if (process.platform === 'darwin' && /sign/i.test(e.message)) say('A new Stockvish is available.', ['Open the download page', 'Not now'], i => { if (i === 0) shell.openExternal(DOWNLOADS); });
      else if (asked) say("Couldn't check for updates. Try again when you're online.");
    });
    return updater;
  }
  return {
    state: () => ({ possible, status }),
    /** byHand: from the menu, so say what came of it. */
    async check(byHand) {
      asked = byHand;
      if (!possible) { if (byHand) say(status); return; }
      if (!byHand && !settings.value.autoUpdate) return;
      try { await (await load()).checkForUpdates(); } catch (e) { log(`updates: ${e.message}`); }
    },
  };
}
