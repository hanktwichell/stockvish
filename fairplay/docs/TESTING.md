# Test results

## End to end on a real Showdown server, 24 December 2026

A Pokémon Showdown server (the version `app/` uses) ran locally with the plugin, and Fair Play next to it, set up as the docs say.
Ten bots with made-up names played 36 best-of-three matches in Reg M-D (`test/bots.cjs`).
Nine picked moves at random from the engine's model of human play. One, "Lemon Static", played Stockvish's move every turn.

| | Result |
|---|---|
| Matches that arrived, grouped right and were checked | all 36, each with 2 or 3 games; none failed |
| The copying bot | came up for review by itself after its 4th match (2.36). After 7 matches, 52 turns: 3.38 corrected, 3.88 as it stood |
| The nine others | none came up. Highest corrected score −0.92 |
| Fair Play switched off while 5 matches ended | all 5 arrived after it was back |
| Fair Play stopped in the middle of the queue, twice | it went on where it was |
| 7 links pasted, one of them wrong | 6 replays fetched at one a second and checked, the wrong one listed with its reason |
| Speed | about 38 seconds a match for each checker, two at once on 4 cores |

### The same battles with the refitted detector, 25 December 2026

35 of the matches (those in the demo) were checked again after the App project fitted the detector anew. The table above is from the version before.

| | Result |
|---|---|
| The copying bot | would have come up after its 3rd match (2.44). After 7 matches: 4.22 corrected, 4.64 as it stood |
| The nine others | none came up. Highest corrected score −0.11 |

**Don't read too much into it.** One copying bot isn't a measure of how often copying is noticed, and it copied the same engine
that judges, the best case. The other bots aren't people either: drawn straight from the model of human play, they look more human than
humans do, so they say nothing about false alarms. Both are measured properly in
[app/docs/BENCHMARKS.md](../../app/docs/BENCHMARKS.md#fair-play).

## As a stranger

A fresh copy from GitHub, with only the docs, on a 4-core machine that was busy checking battles:

| Step | Time |
|---|---|
| `git clone` | 18 s |
| `npm start` until the link shows (installs the detector) | 115 s |
| In the browser: account, links pasted, a key made, a reviewer invited and signed in | 1.3 s for a script; a person needs a few minutes |

The Docker image (`bash test/image.sh IMAGE`) starts as an ordinary user, keeps its data when the container is replaced, reports itself healthy and checks a real match.
The ARM version was built but not run here: the publishing workflow runs it on an ARM machine.
Not tried: Windows, macOS, Caddy in front, a slow connection.

## The correction for repeated looks

3,000 honest accounts, drawn turn by turn with the lopsided luck, match effect and personal style that the App project measured on 249 real people
(`test/looks.test.ts`, with the detector of 25 December 2026). Share at 2.33 or more:

| | |
|---|---|
| One look, after 1 match | 1.6% |
| One look, after 20 matches | 1.1% |
| Any of 20 looks, uncorrected | 6.3% |
| Any of 20 looks, corrected | 1.0% |

The first version drew luck from a bell curve and claimed 5.0% down to 1.1%, which was too rosy. Still, this is a simulation. Among the real people, 2.4% passed
2.33 in one look, and the numbers on the page use that.

## What the tests cover

`npm test`: the correction; cleaning of logs (chat, sizes, forged pages, links); grouping games into matches; opening, closing and
reopening cases; every page refusing visitors who aren't signed in; one-time links; roles; keys; signed webhooks and their second try; the export (nothing
internal in it, everything escaped); a change of detector (old and new numbers never add up); retention and deletion (the name is searched for in every table); and one real check with the engine.
