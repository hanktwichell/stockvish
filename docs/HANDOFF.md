# Taking over

Stockvish is built by long-running Claude sessions, one per project. Any of them can stop at any time, and its machine
goes with it. This page is for whoever continues: a new session, on this account or another. It also holds the rules for keeping the
handoff files.

## Where each project stands

The newest state of a project is on **its branch**. `main` gets it when the integrator next merges.

| Project | Folder | Branch | State file |
|---|---|---|---|
| Dragonite | `engine/`, `dragonite/` | `claude/cool-planck-6y2thk` | `engine/docs/STATE.md` |
| Tyranitar | `tyranitar/` | `claude/bold-fermat-k1jrsz` | `tyranitar/docs/STATE.md` |
| Salamence | `salamence/` | `claude/determined-brown-qly6k4` | `salamence/docs/STATE.md` |
| Metagross | `metagross/` | `claude/nice-allen-92zq92` | `metagross/docs/STATE.md` |
| Garchomp | `candidate/` | `claude/youthful-thompson-ap1qo2` | `candidate/docs/STATE.md` |
| Garchomp manager | `garchomp-manager/` | `claude/garchomp-manager` | `garchomp-manager/docs/STATE.md` |
| Ditto | `ditto/` | `claude/beautiful-ride-kkdkpy` | `ditto/docs/STATE.md` |
| Zoroark | `zoroark/` | `claude/stockvish-zoroark` | `zoroark/docs/STATE.md` |
| Versus | `versus/` | `claude/optimistic-fermi-8y2jab` | `versus/docs/STATE.md` |
| Teams | `teambuilder/` | `claude/bold-rubin-02so0h` | `teambuilder/docs/STATE.md` |
| App | `app/` | `claude/nice-fermi-jbh448` | `app/docs/STATE.md` |
| Desktop app | `desktop/` | `claude/project-thread-iufmd8` | `desktop/docs/STATE.md` |
| Fair Play | `fairplay/` | `claude/fair-play-product` | `fairplay/docs/STATE.md` |
| Integrator | `ladder/`, `scripts/`, `docs/` | `main` | `ladder/docs/STATE.md` |

`scripts/handoff-status.sh` shows how old each one is, and how much newer its branch is. A missing file means that project hasn't written one yet: use its README and log.

## Continuing a project

1. Connect the new account to this GitHub repository, and start a session on it.
2. Read the state file from the branch, not from `main`:
   `git fetch origin <branch> && git show FETCH_HEAD:<state file>`. Then `DECISIONS.md` beside it, and what it lists under "What to read".
3. Continue on the same branch if the old session is stopped. If it might still be running, ask the owner first: two sessions on one branch, or two bots on one ladder
   account, get in each other's way. If you use a new branch, change it in the table above and in `WORKING_TOGETHER.md`.
4. Take "Running now" as cut off. Those runs died with the old machine unless their results are pushed. Look for the results first, then start again
   with the command given. Don't read half a run as if it were whole: the rule for reading it was set for the full number of games.
5. Look at "Only on this machine" for what has to be made again before you can build or test.
6. Work down "Next steps". What the owner has decided is in `DECISIONS.md`; don't reopen it without new evidence.

**Not in the repository, and only the owner can give it to you:** the Showdown accounts' login details, access to the machine and settings of the old
session, and the live opponent memory files (they hold players' names). What can be rebuilt of those from public games: `ladder/docs/STATE.md`
and `engine/harness/opp_memory.js`.

## Keeping the files

Each project session keeps two files in its folder's `docs/`, written by the `handoff-scribe` subagent (`.claude/agents/handoff-scribe.md`):

| File | Holds | How it changes |
|---|---|---|
| `STATE.md` | Now: versions, what is running, next steps, what would be lost. Format: [`STATE_TEMPLATE.md`](STATE_TEMPLATE.md) | Rewritten in place |
| `DECISIONS.md` | Each design decision: date, what, why, evidence, what was rejected, who decided (owner or session) | Added to at the end |

They don't replace a project's log or results; they link to them. When to update is in [`CLAUDE.md`](../CLAUDE.md). Then:

- **Write for a stranger.** No "as discussed", no path in a scratch folder without saying how to make its contents again.
- **Commands exact**, with commit, seed, settings and folder.
- **State what isn't known.** "Not shown" is a result; an unfinished run has no result.
- **Public repository:** no login details, tokens, email addresses, or players' names from memory files.
- **Push.** A note that isn't pushed is lost with the machine.
