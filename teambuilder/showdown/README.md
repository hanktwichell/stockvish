# The six pilots on Pokémon Showdown

`pilots.cjs` makes this simulator's six play styles (`src/ai.mjs` `PILOTS`) into Showdown players with the same interface as `engine/harness` players. The ladder client and `engine/harness/battle.js` can run them.

```js
const {makePilot, STYLES} = require('./teambuilder/showdown/pilots.cjs');
const pilot = makePilot('cautious');   // greedy | lookahead | aggressive | cautious | minimax | erratic
const choice = await pilot.choose(request, ctx);   // 'move 1 2 mega, switch 3', 'team 1432', null on wait
```

`ctx` fields:
- `ctx.team`: our sets, as Showdown PokemonSets (EVs are Stat Points in Champions) or a paste.
- `ctx.log()`: our side's protocol lines so far.
- `ctx.memo` or `ctx.roomid`: one game's state. This is the plan and the Mega picked at team preview.

## How it works

Each request is handled in four steps (`bridge.mjs`):
1. **Parse the protocol.** Read the HP, status, boosts, Mega Evolution, weather, terrain, Trick Room, side conditions, moves used, and revealed items and abilities.
2. **Build the state.** Make this simulator's `Battle` from that, with our side taken exactly from the request (HP, status, item, stats).
3. **Ask the pilot.** Call the style's `preview`, `chooseActions` or `chooseReplacement`. These are the same code the tournaments run.
4. **Write the choice.** Convert the pilot's actions into a Showdown choice and check it against the request's legal options (`engine/harness/lib/choices.js`).
   - When an action is not legal, the nearest legal one is used: the same move with another target or without Mega, else the first legal move.
   - On any error, the pilot logs it and plays a random legal choice. `pilot.stats` counts choices and fallbacks.

## How faithful the port is

The decision code is the simulator's own, unchanged. The differences come from what a Showdown player can see and from mechanics this simulator does not model.

**Opponents' sets are guessed** (closed team sheets). The simulator's tournaments give each pilot the real sets of the opposing list. Here, each opposing Pokémon gets:
- its most common ability, item, moves and spread on the ladder (`engine/data/usage.json`);
- with every move, item and ability the battle has revealed taking priority.

Pokémon the opponent has not shown are filled in from its team preview, most used first, up to the four it brought. This affects every style, most of all the lookahead styles (lookahead, minimax): they simulate the opponent's likely replies with these guessed sets.

**Timers are reconstructed.** Weather, terrain, Trick Room and Tailwind turns are counted from the turn they started. Duration extenders the protocol does not show (Light Clay, weather rocks) are not known.

**Mechanics the simulator does not model** are invisible to the pilots: PP, and some rare abilities and moves. The pilot then misjudges the position, though its choices still pass the legality check.

How each style comes through:
- **greedy:** the plain heuristic with 8% exploration. Faithful apart from the guessed sets.
- **aggressive, cautious:** the heuristic with different weights for attacks, Protect, support moves, setup and switching. As faithful as greedy.
- **erratic:** picks among the good options in proportion to their scores. As faithful as greedy, and random from game to game.
- **lookahead:** one-turn search (two turns when Trick Room is at stake) against the opponent's three likeliest replies, using the guessed sets. It is the style most affected by wrong guesses about items and spreads.
- **minimax:** lookahead against the worst of the opponent's four likeliest replies. Same caveat as lookahead.

Speed: 1 to 6 ms a decision on one core.

## Tests

`test/pilots.test.mjs`:
- **Offline.** Requests rebuilt from real ladder games for team preview, every turn and every forced switch (`ladder-cases.mjs`; about 370 requests). Every style must answer with a legal choice, and none may come from the fallback. A dev check over the same requests found the pilot's own action legal in every slot, with no repairs.
- **Live.** When Pokémon Showdown is built (`engine/harness/lib/sd.js`), each style plays full local Showdown battles (`PILOT_GAMES`, default 2 each), and Showdown must accept every choice.
