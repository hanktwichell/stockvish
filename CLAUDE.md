# Stockvish: start here

An engine for Pokémon VGC doubles, built by several long-running Claude sessions, one per project folder.

**Taking over from another session or account?** Read [`docs/HANDOFF.md`](docs/HANDOFF.md) first, then your project's
`docs/STATE.md` **on its own branch** (the copy on `main` can be older).

- Who owns which folder, and how work reaches `main`: [`docs/WORKING_TOGETHER.md`](docs/WORKING_TOGETHER.md). Edit only your own folder.
- `cd` into a project's folder before running anything; each has its own README, build and tests.
- This repository is public and `main` is served as the website. Never commit login details, tokens, players' names from
  the opponent memory files, or personal details.

## Keep the handoff files current (every project session)

A session can stop without warning, and its machine, background jobs and task list go with it. Whatever isn't pushed is lost.
So each project session keeps `docs/STATE.md` and `docs/DECISIONS.md` in its folder, through the `handoff-scribe` subagent
([`.claude/agents/handoff-scribe.md`](.claude/agents/handoff-scribe.md)), run in the background:

- **before** a run of more than about 15 minutes starts (what it tests, the command, the rule for reading it);
- when a run ends, a decision is made, a version is frozen or handed over, or the plan changes;
- before you end a turn, if any of that happened since the last update.

Nothing changed: no update. A helper session (a match, a swarm part) doesn't keep its own files; the session that started it
lists it. The rules and the file format are in [`docs/HANDOFF.md`](docs/HANDOFF.md).
