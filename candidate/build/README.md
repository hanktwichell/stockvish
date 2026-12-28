# Our build (not a version, nothing here has passed a test of strength)

- **Base:** Salamence's v1.6 candidate, commit `823bb98dc`. It has the repair for the illegal answer of v1.5 (own disguised Zoroark), the check of single replacements, and the shared tracker that tells a Zoroark from its double.
- **Ours:** `garchomp.patch`, one setting `reply=1` (lean on their likeliest move, over all guessed worlds), off by default. It is there so that Showdown games can start the day its lab test passes; if that test fails it stays off.
- **Networks** come from outside: `SAL_NET=FILE` in battle, `pvnet=FILE` in `SAL_SET` at preview. Today they are v1.5's.

| File | Use |
|---|---|
| `build.sh DIR` | makes the worktree, applies the patch, builds, runs the engine's own two tests |
| `zoroark_teams.py TEAMS OUT` | teams in which a Zoroark stands beside holders of choice items |
| `faults.sh W DIR TEAMS PAIRS OUT [MS]` | the build against itself in real Showdown, counts faults only |

Still to come before a freeze: the same check at full time on normal teams, on a quiet machine, for times and crashes; bar 3's habit half.
