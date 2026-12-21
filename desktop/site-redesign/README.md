# Website redesign

Four patches, one per owner, against `main` at 572b1b0. Nothing here is loaded by the desktop app. The folder can go once the patches are in.

## The idea

- **Who reads it:** a VGC player between games, often on a phone, or with Showdown open in the next window.
- **What the first screen says:** this is a chess engine, and here is a real turn it would have played differently. The position, HP and 24-point loss come from `engine/web/sample.log`.
- **Where the look comes from:** a chess book and the green and buff roll-up board tournaments use. Those greens and the blue and red are also Dracovish's.
- **What makes it recognisable:** board green and buff, Besley (a Clarendon) for headings over Source Sans 3, and ruled lists and tables in place of rows of cards.
- **Left out on purpose:** gradients, glows, spaced-out capitals above headings, stat tiles, testimonials. Every number was already on the site or is read from the ladder files.

Colour has fixed meanings: green is an action or a win, blue is you or player 1, red is the opponent, player 2 or a loss, buff is the engine's answer. Light or dark follows the system setting. The site used to be dark only, apart from team ratings.

## Applying it

Apply `1-app` first or together with the others. The other pages load its fonts, and the overview and ladder also load `app/web/brand.css`.

| Patch | Owner | Then run |
|---|---|---|
| `1-app.patch` | App | `npm run build:web` in `app/`, commit `app/site/` |
| `2-engine.patch` | Engine | nothing |
| `3-teams.patch` | Teams | `npm run site` in `teambuilder/`, commit `site/index.html` |
| `4-integrator.patch` | Integrator | after `2-engine`: `cp engine/web/index.html engine/web/app.js review/`. A full rebuild is not needed, the WebAssembly is unchanged |

Each applies with `git apply desktop/site-redesign/<name>.patch`.

## What changes besides the look

- **Overview:** the ladder record is read from the first lines of `ladder/RESULTS.md`, so it stays current. The number in the page is the fallback.
- **App:** styles, fonts, colour tokens and a few words of copy. No ids, storage keys or behaviour changed. Colours in `app.js` now come from the tokens. `app/docs/DESIGN.md` is updated, including the brand section: the wordmark is one colour now, no gradient.
- **Game review:** the paste box comes first and the sample game after it. "1 blunders" is fixed, and two marks on the same turn no longer print over each other.
- **Ladder:** shows 25 games with a button for more. It used to draw all 4,000 at once, which made the page 485,000 pixels tall. On a phone each game is a block. Sorting and archetype filters work from the keyboard.
- **Team ratings:** has the same header as the other pages. It no longer loads Google Fonts.
- **Phones:** the overview, ladder and team ratings pages were wider than the screen and are not any more.

## Checked

- `app/test/ui.cjs --site` passes against the patched pages. The same test against the local server stops while loading a team, with and without the patch, because this machine can't reach smogon.com.
- `npm run build:web` works with the patch applied, and the offline cache includes the fonts.
- The desktop app's engine and file tests pass with the patched `app/web/`.
- A full game review ran in the browser, and the ladder's filters, sorting and paging were clicked through.
- No sideways scrolling at 320, 390, 768 and 2560 px. Text contrast is at least 4.5:1 in light and dark on what each page shows when it opens, plus one opened team.
- The four patches apply cleanly to `main` at 572b1b0.

`app.js` still has some ellipses, dashes and middle dots in result text. They carry data or mark loading, so they stay.
