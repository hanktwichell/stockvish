# Design

## What it is

One Node program with no packages of its own. It uses the detector in `../app` as it is, never a copy, so a better model
there is a better product here. SQLite comes with Node.

```
Showdown server ── plugin ─┐
other apps ── HTTP API ────┤→ log.ts ──→ service.ts ──→ SQLite (data/)
links, files ── dashboard ─┘  (keeps the   │  ↑             ↑
                               battle only) ↓  │             │
                              checker.ts, processes of      server.ts ── dashboard, export
                              their own: app/ + engine      webhooks.ts ── signed messages
```

- **`checker.ts` is a separate process** and the only part that parses battles or runs the engine. A log that breaks it, or hangs it for three minutes, costs one try. The dashboard stays up. It gets a short list of environment variables, so nothing secret.
- **The queue is the database.** Stopping in the middle loses nothing: the match is checked again.

## Ways in, and why these

1. **Pasted text with links in it.** Organisers have bracket sheets and chats, so the page finds links in anything, instead of asking for a CSV with fixed columns.
2. **A plugin for Showdown servers.** One file on the `onBattleEnd` hook. A log watcher was the other idea. The hook is better: it knows which games form a match, needs no logging switched on, and sends the spectators' log, so nothing hidden leaves the server.
3. **The HTTP API** is what the plugin itself uses. So it's always tried.

## The numbers

An account's score adds up its matches exactly as the app does for several matches at once (`scoreOf`). A product adds two problems:

- **Looking again and again.** Checking after every match gives luck many chances. We take the highest the score ever stood, work out how often an honest player would reach that at any of the looks, and show the score that is as rare in one look (`looks.ts`). Honest players are drawn from the detector's own model: a personal style that pulls all their turns one way, plus luck. Luck is drawn lopsided, as it is: a rare engine-like play counts for much, a human one for little. Over 20 matches this turns 6.3% false flags into 1.0%, about what one look gives (1.1%).
  - What it doesn't model: people's records as a whole are more lopsided than this (App's study: skew 0.67), so some honest styles are. That part is in "one in N", which goes by the real people tested.
  - An import counts as one look. Its accounts are scored when all their matches are done.
  - It uses the highest score, not the last, so that somebody who stops using help after three matches stays visible.
  - A game that arrives late has its match checked again. That extra look isn't counted.
- **Many accounts.** The list says how many honest players would come up among everyone checked. The share is the larger of the model's 1% and what was seen among the 249 real players (2.8%, counting one more to be safe).
- **Other people than were measured.** The detector was fitted on strong players. From 30 accounts on, if the middle score is clearly away from 0, the list says that scores here are shifted.

**Never two detectors in one sum.** When the detector changes, its numbers change scale. Results of the old one stop counting at once, everything is checked again from its log, and until then an account shows "Still being checked". Cases and notes stay.

A closed case comes back only when the score rises by 0.5 above where it stood. Otherwise every new match would undo a decision.

**Only Reg M-C and M-D with open sheets are checked,** because those are in the study's data. The rest is "not checked". The list comes from the model file.

## Safety

- **Nobody gets in by default.** It listens on this computer only. The first account needs a link from the terminal, others a one-time invitation. Passwords are stored with scrypt; sessions, keys and invitations only as hashes. Webhook secrets have to be stored as they are, because they sign.
- **Battles are untrusted.** Only lines that belong to a battle are kept, with limits on size, line length and turns. Everything is escaped on the page, and a strict content policy blocks scripts from elsewhere. The server knows a fixed list of files, so no path from outside reaches the disk.
- **Forged logs.** Anyone can edit a file to frame somebody. Each game shows where it came from, and uploads carry a warning.
- **Little data.** No chat, ratings or avatars. Deleted data is overwritten in the database file. Backups are the organiser's own.
- **No verdicts.** All wording is in `web/words.js`, for the page and the export alike. Nothing acts on an account automatically, and every message to another program says not to.
