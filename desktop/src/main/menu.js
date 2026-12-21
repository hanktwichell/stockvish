import { Menu } from 'electron';
import path from 'node:path';

export function buildMenu({ commands: c, settings, mac }) {
  const settingsItem = { label: 'Settings…', accelerator: 'CmdOrCtrl+,', click: c.settings };
  const updatesItem = { label: 'Check for Updates…', click: c.checkUpdates };
  const recent = settings.recent.map(f => ({ label: path.basename(f), toolTip: f, click: () => c.openRecent(f) }));
  return Menu.buildFromTemplate([
    ...(mac ? [{ label: 'Stockvish', submenu: [{ role: 'about' }, updatesItem, { type: 'separator' }, settingsItem, { type: 'separator' }, { role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' }, { type: 'separator' }, { role: 'quit' }] }] : []),
    {
      label: 'File',
      submenu: [
        { label: 'Open…', accelerator: 'CmdOrCtrl+O', click: c.open },
        { label: 'Open Recent', submenu: recent.length ? [...recent, { type: 'separator' }, { label: 'Clear Menu', click: c.clearRecent }] : [{ label: 'No Recent Files', enabled: false }] },
        { label: 'Import from Clipboard', accelerator: 'CmdOrCtrl+Shift+V', click: c.paste },
        { type: 'separator' },
        { label: 'Save Position…', accelerator: 'CmdOrCtrl+S', click: c.savePosition },
        { label: 'Save My Team…', click: c.saveMyTeam },
        { label: "Save Opponent's Team…", click: c.saveOppTeam },
        { label: 'Save Replay…', click: c.saveReplay },
        { type: 'separator' },
        { label: 'Show Library Folder', click: c.showLibrary },
        ...(mac ? [{ type: 'separator' }, { role: 'close' }] : [{ type: 'separator' }, settingsItem, { type: 'separator' }, { role: 'quit' }]),
      ],
    },
    { role: 'editMenu' },
    {
      label: 'View',
      submenu: [
        { label: 'Keep on Top', type: 'checkbox', checked: settings.onTop, accelerator: 'CmdOrCtrl+Shift+T', click: c.onTop },
        { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'togglefullscreen' },
        { type: 'separator' }, { role: 'reload' }, { role: 'toggleDevTools' },
      ],
    },
    { role: 'windowMenu' },
    { role: 'help', submenu: [{ label: 'Stockvish Website', click: c.website }, { label: 'Show Log File', click: c.showLog }, ...(mac ? [] : [updatesItem])] },
  ]);
}
