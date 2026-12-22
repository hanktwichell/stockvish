# Desktop design notes

Why the desktop app is built the way it is. Update this when a decision is made or reversed. Plans are in [ROADMAP.md](ROADMAP.md).

## The shell: Electron

| | Electron (chosen) | Tauri + Node sidecar |
|---|---|---|
| `app/`'s server and pokemon-showdown | Run in Electron's own Node | Need a Node binary shipped beside it (about 100 MB unpacked) |
| Page engine | The same Chromium everywhere | WebKit on macOS and Linux, Edge on Windows: three to test the UI on |
| Download | 107 MB (`.deb`), 132 MB (`.AppImage`) | Not built; the Node binary takes back most of the saving |
| Languages in the shell | JavaScript, as in `app/` | Rust and JavaScript |

Tauri's advantage is size, and needing Node cancels most of it.

## Parts

```
Electron main (src/main/main.js)
 ├─ window: stockvish://app/  ── page from app/web, unchanged
 │    preload.cjs: files in, stored data out
 ├─ app/'s server (src/server.ts, compiled), a child process on a free local port
 │    server/offline.mjs is loaded first
 └─ engine service (src/engine/service.js)
      ├─ native: stockvish-engine (sidecar/), one process per search
      └─ WebAssembly: app/scripts/rust-host.cjs
```

## The page is not changed

The UI belongs to the App project and is still moving, so nothing in it is copied into the repository or patched. `scripts/stage.mjs` takes it from `app/` on every build. The desktop features use what any user of the page has:

- **Fields and buttons.** Opening a team fills `#my-paste`; opening a replay fills `#replay-source` and presses **Load**.
- **Its own links.** A saved position is the link **Share position** makes, in a file.
- **Its saved data.** Saved teams and notes live in the page's localStorage under known keys. See "Files" below.

This depends on element ids and storage keys. `test/files.test.js` fails if one changes.

Three browser features are replaced for the page: `prompt()`, which Electron doesn't have (the **Save** button uses it); the clipboard, so that copied links open the web version; and `localStorage.setItem`, to see teams and notes as they are saved.

## A fixed address

The page is served on `stockvish://app/`, which the main process forwards to the server. The server gets any free port, and a page's saved data belongs to its address, so using `localhost:<port>` would lose the data at every start.

## The engine

The engine is Stockvish; the model it runs today is Stockvish Dragonite (v1.x). "Native" and "WebAssembly" below are two builds of it.

**Why a sidecar program of our own.** The page needs a win chance for each play. The engine's text protocol (`engine/docs/ENGINE.md`) gives the choice and its mix, not those values. The WebAssembly build does, through `vgc::advise::best`. `sidecar/` is about 60 lines of Rust that depend on `engine/` by path and call that same function with threads. It has no engine code of its own, so it follows `engine/` at each build.

**How it takes the WebAssembly worker's place.** `app/` asks the engine by sending messages to `engine/worker.js`. The desktop app gives the server a different file under that name (`VGC_ENGINE_DIST`), `bridge-worker.js`, which passes the messages to the engine service. The page and the server's game reviews both load it, so both get the native engine.

**Building the position.** Turning a battle log into the engine's position is the Engine project's code, bundled in their worker. `position.js` runs that worker with a stand-in for the WebAssembly module, which returns what it was called with. That gives us the position without copying their code.

**Fallback.** With no binary, or with the native engine switched off, WebAssembly answers. If the native engine ends during a search, that question goes to WebAssembly and the next one starts the native engine again.

**Cancelling.** A search can't be interrupted, so cancelling ends the process. Electron doesn't tell the main process when the page drops a request, but it does close the response stream. The service writes a space (allowed in JSON) every quarter second to notice.

**Threads.** Automatic is one fewer than the computer has, which keeps the computer usable. Team preview asks for both players at once, so each search gets half.

**Think time.** The page asks for 1.5, 4 or 10 seconds. The service replaces those three values with the ones in Settings.

## Files

The files are the truth. They fill localStorage before the page's script runs. Each change the page makes is written at once, and a change made by anything else goes back to the page. Deleting a team in the app moves its file to the bin.

- Teams use Showdown's Teambuilder backup header (`=== [format] name ===`), so Showdown can import them.
- Notes are Markdown, with the logged games as JSON at the end.

## Offline

- **Usage stats** from the web build (`app/site/data/usage`) ship with the app, for a first run with no network.
- **Listings.** The server reads Smogon's monthly file lists to pick its stats, and keeps them for a day. Offline, `offline.mjs` answers with the files already on disk, and removes those answers at the next start so they can't hide newer stats.
- **Replays** are kept after the first download. **Sprites** are kept after they are first shown.

## Size

The payload is 27 MB. Showdown is 164 MB as installed, and 14 MB after leaving out source maps, sources, the chat server, random-battle sets and other generations' data. `stage.mjs` works out which data the VGC formats need. The other mods' folders stay, almost empty, because Showdown checks that they exist.

## Security

- The page has no access to Node (`sandbox`, `contextIsolation`). Its preload offers no general file access.
- Links to other sites open in the browser. The window can only show `stockvish://app`.
- The server and the engine service listen on this computer only. The engine service needs a token made at each start.

## Updates

`electron-updater` reads `desktop-latest`, a release whose files are replaced at each version. GitHub's "latest release" was not used because the repository may get releases for other things.

The website's download links find files in `desktop-latest` by how their names end: `mac-arm64.dmg`, `mac-x64.dmg`, `win-x64.exe`, `linux-x86_64.AppImage` and `linux-amd64.deb`. Keep `artifactName` producing those.
