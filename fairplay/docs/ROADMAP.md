# Roadmap

Done: see [TESTING.md](TESTING.md).

## When the detector changes

The App agent fits the model again from time to time. The service reads it from `app/` and checks everything again by itself. In this folder: run `npm test`, then
`node demo/recheck.ts` so that the demo shows the new results, and see whether the copying bot still comes up in it.

## Next

1. **Ask real organisers.** What do they have after an event: links, a sheet, a Limitless page? (The owner decides whom to ask.)
2. **False alarms among ordinary players.** The study has only strong ones. A server's whole population, checked and compared by rating, would show whether beginners score higher or lower.
3. **Two people for a closing decision,** as an option.
4. **One person, several accounts.** Only by the organiser's own list. Never by address or device.
5. **A ready Docker image,** so that nobody needs Git: prepared, the owner publishes it ([PUBLISHING.md](PUBLISHING.md)). Then the set-up guide starts with it.
6. **Prettier positions** with the app's board, once it can show a private log.
7. **Tournament sites' own exports,** once we know which matter.

## Not planned

- Automatic bans, public lists, a score that players can see during an event.
- Formats that nobody measured.
- Move times: a log only shows the slower player's, and anyone with help can wait.
