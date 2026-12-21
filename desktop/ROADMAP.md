# Stockvish desktop roadmap

Living plan for the installable app in `desktop/`. The reasoning behind the choices is in [DESIGN.md](DESIGN.md); what we need from other owners is in [HANDOFF.md](HANDOFF.md).

## Plan

Each step leaves something that runs.

1. **Shell.** Electron window that starts the existing server from `app/` and loads its UI. No copied UI, no terminal.
2. **Native engine.** Best move, team preview and reviews run on the native build of `engine/` with all threads. The WebAssembly build answers when there is no binary, or if it crashes.
3. **Offline.** Usage stats ship with the app; sprites are kept after they are first seen.
4. **Files.** Teams, replays, notes and positions as real files, with Open, Save, Recent files and double-click to open.
5. **Settings window.** Engine threads, think time per depth, folders, updates.
6. **Watch a folder** for replays downloaded from Showdown and offer to import them.
7. **Installers.** Icon, auto-update, build scripts and CI for macOS, Windows and Linux. Signing stubbed, with instructions.
8. **Tests.** A headless launch that loads the UI and runs Best move on both engines, plus screenshots checked by eye.

## Ideas for players

To build where they clearly help:

- **Import from clipboard:** one shortcut that recognises a replay link, a battle log or a team and puts it in the right place.
- **Keep on top:** pin the window over a Showdown game.
- **Replay archive:** every imported game is saved as a file, so it can be reviewed offline later.

Later:

- Review a whole folder of replays overnight and sum up the mistakes.
- Longer analysis: let the engine keep thinking on a position until stopped.

## Engine work (separate thread)

Benchmarks, weaknesses and proposed engine patches live in `desktop/bench/` and `desktop/BENCHMARKS.md`, and are worked on in their own thread and branch.
