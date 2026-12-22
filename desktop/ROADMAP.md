# Stockvish desktop roadmap

Living plan for the app in `desktop/`. The reasoning is in [DESIGN.md](DESIGN.md); requests to other owners are in [HANDOFF.md](HANDOFF.md).

## Done

- Electron app that runs `app/`'s own server and page, with no copied UI.
- Native engine for Best move, team preview and reviews, with WebAssembly as the fallback.
- Works offline from the first start.
- Saved teams, opponent notes and replays as files that sync both ways with the page.
- Open, Open Recent, Save Position, Save Team, Save Replay, and `.stockvish` files.
- Settings: threads, think time, folders, updates.
- Watching a folder for downloaded replays.
- Import from Clipboard, and Keep on Top.
- Linux installers built and tested here. Tests that start the real app.
- First release, `desktop-v0.1.0`, on 22 December 2026. Installers and the update files are in the release `desktop-latest`.
- Auto-update, not yet tried from one release to the next, and a CI workflow for all three systems, on `main` since ca6dea1.

## Next

1. **Try the installers on a real Mac and PC.** The released 0.1.0 `.deb` was installed on Ubuntu 24.04 and passed the app tests, and so did the unpacked AppImage. As far as we know, nobody has installed the Mac or Windows one yet.
2. **Second release,** to check that an installed copy updates itself. An unsigned Mac app can't, and offers the download page.
3. **Signing,** when Hank has the certificates (README.md, "Signing").
4. **Progress for longer think times.** With a longer time in Settings, the page's bar waits at 97% until the engine answers. It needs a hook in the page.
5. **Engine speed on Windows.** The CI figure varies too much between runs to compare systems: 33,532 simulations in one, 110,072 in another with the same allocator. It needs a longer search on a real PC.

## Ideas for players

- **Review a folder of replays** in one go and sum up the mistakes that repeat. `app/` already does this for a player's public games.
- **Keep thinking:** let the engine search a position until stopped, showing its best play as it changes. The engine would have to report during a search.
- **All sprites for offline use,** as one download in Settings.
- **Small window:** only the board, the recommendation and the opponent's likely plays, to go with Keep on Top.

## Engine work

Benchmarks, weaknesses and proposed engine patches are in `desktop/bench/` and `desktop/BENCHMARKS.md`, worked on in their own thread and branch.
