# Stockvish for desktop

Stockvish as an app for macOS, Windows and Linux: the same screens as [`app/`](../app), with the engine running natively, and your teams, notes and replays as files. It works offline and needs no terminal.

## What it adds

- **Native engine.** Best move, team preview and game reviews run on Stockvish Dragonite, compiled for your computer, on as many threads as you choose. If it can't run, its WebAssembly version answers.
- **Your work as files,** in `Documents/Stockvish` (Settings can move it):
  - `Teams/`: your saved teams, as Showdown exports. The page's **Save** button writes them. Drop a file in, or edit one, and the app picks it up.
  - `Notes/`: your notes and logged games on each opponent, as Markdown.
  - `Replays/`: a copy of every replay you load.
- **Open** (⌘O / Ctrl+O): Showdown teams and Teambuilder backups, downloaded replays, battle logs, and saved positions. **Open Recent** lists the last twelve.
- **Import from Clipboard** (⇧⌘V / Ctrl+Shift+V): copy a team, a replay link, a battle log or a position link, and it goes to the right place.
- **Save Position** (⌘S / Ctrl+S): the board and both teams in one `.stockvish` file. Double-click it to come back.
- **Watch for replays:** turn it on in Settings, and the app offers each replay you download from Showdown.
- **Keep on Top** (⇧⌘T / Ctrl+Shift+T), for playing beside the browser.
- **Settings** (⌘, / Ctrl+,): threads, think time for Fast, Normal and Deep, folders, updates.

**Share position** copies a link to the web version, so anyone can open it.

Without a network, everything works except loading replays by link that you haven't loaded before. Pokémon sprites are kept after they are first shown.

## Run it from the repository

You need Node 22.18 or newer and [Rust](https://rustup.rs).

```bash
cd app && npm install
cd ../desktop && npm install
npm run build:engine     # the native engine, about 2 minutes the first time
npm start
```

## Test

```bash
npm test                 # on Linux without a display: xvfb-run -a npm test
```

`test:unit` covers the file formats, the library folder, the watcher and the settings. `test:app` starts the real app and runs team preview, Best move and a review on the native engine, ends the engine mid-search to check the fallback, then runs WebAssembly, Stockvish's own search, the Team Finder and every file feature. Set `STOCKVISH_SHOTS=<folder>` for screenshots, and `STOCKVISH_APP=<executable>` to test a packaged app.

## Build the installers

```bash
npm run build:engine
npm run dist             # into release/, for the system you are on
```

| System | Files | Processors |
|---|---|---|
| macOS | `.dmg`, `.zip` | Apple silicon and Intel |
| Windows | `.exe` | x64 |
| Linux | `.AppImage`, `.deb` | x64 |

An Intel and Apple silicon build together, as CI does it: `node scripts/build-engine.mjs x64 arm64 && npm run dist -- --mac --x64 --arm64`.

## Release

[`ci/desktop.yml`](ci/desktop.yml) builds, tests and publishes all three systems. It has to be copied to `.github/workflows/` to run ([HANDOFF.md](HANDOFF.md)). After that, tag a commit on `main`:

```bash
git tag desktop-v0.1.0 && git push origin desktop-v0.1.0
```

The installers go to the `desktop-latest` release. Installed apps check it when they start and update themselves.

## Signing

Nothing is signed yet. The apps work, but people see a warning the first time:

- **macOS:** System Settings > Privacy & Security > **Open Anyway**. Auto-update can't install into an unsigned Mac app, so it offers the download page instead.
- **Windows:** SmartScreen > **More info** > **Run anyway**.

To sign, add these as repository secrets (GitHub > Settings > Secrets and variables > Actions). No code changes.

**macOS** needs the Apple Developer Program.

1. In Xcode or on developer.apple.com, create a **Developer ID Application** certificate and export it with its key as a `.p12` file.
2. `MAC_CERTIFICATE`: the output of `base64 -i certificate.p12`. `MAC_CERTIFICATE_PASSWORD`: the password you gave the export.
3. For notarization: `APPLE_ID` (your Apple account's email), `APPLE_APP_SPECIFIC_PASSWORD` (make one at account.apple.com) and `APPLE_TEAM_ID` (on your membership page).

**Windows** needs a code-signing certificate you can export as a `.pfx` file: `WIN_CERTIFICATE` (its base64) and `WIN_CERTIFICATE_PASSWORD`. Most certificates sold today keep the key on a hardware token or in a cloud service, which can't be exported. For those, use electron-builder's Azure Trusted Signing support instead, which is a few lines in `electron-builder.config.js`.

## More

- [DESIGN.md](DESIGN.md): how it is built, and why.
- [ROADMAP.md](ROADMAP.md): what is done and what is next.
- [HANDOFF.md](HANDOFF.md): what we have asked of the other projects.
