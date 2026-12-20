# Stockvish roadmap

This is a living plan. Move items between sections as they land or get reprioritized, and record the reasoning behind decisions in [DESIGN.md](DESIGN.md).

## Done

- Team Finder for every VGC regulation from 2024 on (Champions Reg M-B/M-C/M-D, SV Reg G/I), with restricted limits.
- Team preview: bring-4 and lead, the opponent's likely picks, and a 1-on-1 matchup grid.
- Best move for any board state, with open or closed team sheets, a Nash mix and win chances.
- Board effects: Encore, Substitute, Perish Song, Taunt, Disable, confusion, Leech Seed, Salt Cure, Yawn, Throat Chop, charging two-turn moves and recharge. All are enforced by the engine.
- Stockvish branding: logo A in the header, icon B as favicon, Apple touch icon and installable PWA.
- Live **Damage & speed** panel under the board:
  - Every active matchup, with damage ranges, KO chances and "if Mega" / "if Tera" variants.
  - The speed order, with Mega Speed, closed-sheet max Speed, priority moves and ties.
- **Replay / battle-log import:**
  - Load any turn of a Showdown game onto the board, with inferred sets.
  - Compare the engine's pick with what the player clicked.

## Next up

1. **Benchmark against high-rated replays.**
   - For each turn in top-ladder replays, ask how often the engine's top play, or its top 3, matches what the winner clicked.
   - Track this number per release, and use it to tune the eval weights (volatile multipliers, threat weight).
   - The building blocks exist now: `parseReplay` gives the board and the clicked actions for every turn, and the UI comparison already ranks a played action.
2. **Promote the Playwright UI flow into `test/`.**
   - Behind a flag, so `npm test` stays fast.

## Later

- **Damage panel follow-ups:**
  - Crit and min/max-roll toggles.
  - Calcs against the opponent's bench, for switch-ins.
  - Let a user pin an opponent's set for the whole match.
- **Replay import follow-ups:**
  - Fetch the top replays for a regulation from the app.
  - Step through a game turn by turn with the engine's verdict on each click: "Stockvish analysis" of a replay, like a chess game review.
- **More board effects:** Torment, Heal Block, Destiny Bond, Imprison, Ally Switch's protect counter, Commander, Wide Guard / Quick Guard history, Focus Energy, Laser Focus, and partial trapping (Whirlpool, Fire Spin) with turns.
- **Two-turn lookahead** for the top candidate plays. This matters most for Perish Song endgames, Trick Room turn counts and Protect stalling.
- **Closed sheets, information side:** model what the opponent knows about *your* sets, and value not revealing information.
- **Learning the opponent's strategy** from an imported log: shift the opponent's mix toward what this player has done so far.
- **Better win chances:** calibrate the playout policy against replay outcomes, so the reported chances become closer to real odds.
- **Team Finder:** lock a core, then fill the rest. Add "teams that beat X". Export a ladder-ready Showdown paste with EV/SP explanations.
- **Packaging:** a one-click desktop build (e.g. a single executable or an Electron/Tauri shell) for players without Node.

## Ideas parking lot

- A "why" panel for each recommended play: the key calc, and the opponent reply it guards against.
- Saved teams and opponent notes, stored locally.
- Mobile layout for checking plays between games at events.
