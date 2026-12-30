/**
 * Play against the bots: what the parts of it share. A game is its record: seed, teams and every choice so far. The
 * battle is played again from it for each question, so nothing is lost with a closed tab and a turn can be taken back.
 *
 *   game.ts   the battle and what you may see of it          brain.ts   what a bot does, from its style and its engine's answer
 *   cast.ts   who the bots are                               web/play.js, web/play-engines.js   the page, and the engines in it
 */
import type { PokemonSet } from '../ps.ts';

/** You are always side 0 (p1), the bot side 1 (p2). */
export interface PlayRecord {
  format: string;
  seed: [number, number, number, number];
  bot: string;
  teams: [PokemonSet[], PokemonSet[]];
  sheets: 'open' | 'closed';
  /** Every decision point in order, as Showdown choice strings; a side that had nothing to decide has none. Team preview is the first. */
  choices: { you?: string; bot?: string }[];
  /** You gave up. */
  forfeit?: boolean;
}

export interface PlayOption {
  /** One Pokémon's part of a choice: "move 1 2 mega", "switch 3", "pass". Parts joined with ", " make the choice. */
  choice: string;
  kind: 'move' | 'switch' | 'pass';
  /** In words, as elsewhere in the app: "Heat Wave", "Sucker Punch → Garchomp (Mega)". */
  label: string;
  move?: string;
  /** Showdown's target: 1/2 the bot's slots, -1/-2 your own. */
  target?: number;
  mega?: boolean;
  tera?: boolean;
  /** Place in the side's list, 1-based, as Showdown counts now. */
  switchTo?: number;
}
export interface PlayMove { id: string; name: string; type: string; category: 'Physical' | 'Special' | 'Status'; power: number; accuracy: number | true; pp: number; maxpp: number; disabled: boolean; desc: string }
export interface PlayMon {
  species: string;
  /** In percent, rounded up; your own side has `now` and `max` too. */
  hp: number; now?: number; max?: number;
  fainted: boolean;
  status: string;
  /** Field slot, or null in the back. The bot's Pokémon that haven't been seen are only in `preview`. */
  slot: 0 | 1 | null;
  boosts: Record<string, number>;
  /** Things worth showing beside it: Substitute, Encore, Protect used last turn, Perish 2... */
  effects: string[];
  mega: boolean; tera?: string;
  types: string[];
  /** Known to you: always for yours; for the bot's on open sheets, or once shown. */
  item?: string; itemLost?: boolean; ability?: string; moves?: PlayMove[];
}
export interface PlaySide { mons: PlayMon[]; /** Tailwind (3 turns), Reflect... */ conditions: string[]; left: number }
/** A line of the battle log in plain words. `turn` lines start a turn. `mine`: whose doing it was, if anyone's. */
export interface PlayEvent { kind: 'turn' | 'move' | 'damage' | 'heal' | 'faint' | 'switch' | 'status' | 'field' | 'end' | 'other'; text: string; side?: 0 | 1; slot?: 0 | 1; /** The Pokémon it happened to, and its HP afterwards in percent. */ species?: string; hp?: number }

/** What the page gets for a record: everything you may see, nothing you may not. */
export interface PlayView {
  /** Who has to decide now. */
  needs: { you: 'preview' | 'move' | 'switch' | null; bot: 'preview' | 'move' | 'switch' | null };
  turn: number;
  you: PlaySide; bot: PlaySide;
  /** Both teams as team preview shows them; with sheets, items, abilities and moves too. */
  preview: { you: PokemonSet[]; bot: { species: string; set?: PokemonSet }[] };
  field: string[];
  /** Your options per field slot (move and switch requests). Not every pair goes together: `legal` has those that do. */
  options: PlayOption[][];
  legal: string[];
  /** The whole log so far; `from[i]` is where the events after decision point i start. */
  events: PlayEvent[]; from: number[];
  /** Over: who won. */
  winner?: 'you' | 'bot' | 'tie';
  /** Set when the last choice couldn't be made; the view is the one before it. */
  error?: string;
}

/**
 * How a bot plays: numbers added to what a play is worth. Plays are worth 0 to 1 (a win chance), so 0.05 is a clear
 * preference and 0.3 an obsession. All default to 0.
 */
export interface BotStyle {
  /** For the damage it does, and for knocking something out. */
  damage?: number; ko?: number;
  /** For not being hit: Protect, and switching out of danger. Negative: never backs off. */
  protect?: number; switch?: number;
  /** For status moves of each kind. */
  setup?: number; speed?: number; disrupt?: number; heal?: number; weather?: number; redirect?: number;
  /** For both Pokémon attacking one target, or for moves that hit everything. */
  focus?: number; spread?: number;
  /** For Mega Evolving at once (negative: it saves it), and for risky, inaccurate or recoil moves. */
  mega?: number; risk?: number;
  /** For whatever it did last turn (negative: likes variety). */
  habit?: number;
  /** Favourite moves (ids) and how much it likes each. */
  moves?: Record<string, number>;
}
/** What decides: 'simple' is the app's fast player, 'search' its built-in search, or the id of an engine build in web/engines/index.json ('dragonite-1.9'). */
export interface BotMind {
  engine: 'simple' | 'search' | string;
  /** Thinking time for a search. */
  ms?: number;
  /** How far apart plays have to be for it to notice, in win chance: 0 always takes the best, 0.3 hardly looks. */
  fog?: number;
  /** How often it plays something quite else. */
  blunder?: number;
}
/** How its play changes with the game: these replace its fog and blunder, and are added to its style. */
export interface BotTurn { fog?: number; blunder?: number; style?: BotStyle }
export type BotMood = 'hello' | 'preview' | 'ko' | 'hit' | 'lostmon' | 'crit' | 'miss' | 'ahead' | 'behind' | 'protect' | 'mega' | 'thinking' | 'win' | 'lose' | 'forfeit';
export interface Bot {
  id: string;
  name: string;
  /** A few words: "Greedy", "Never backs down". */
  title: string;
  /** Two or three sentences on who they are and how to beat them. */
  bio: string;
  /** The address of its sprite (cast.ts). */
  avatar: string;
  /** Their colour in the page, a hex value readable on both themes. */
  color: string;
  group: 'beginner' | 'intermediate' | 'advanced' | 'expert' | 'engine';
  mind: BotMind;
  style: BotStyle;
  /** When it thinks it's losing (a win chance under 0.35) or winning (over 0.7): panics, gets careless... */
  moods?: { behind?: BotTurn; ahead?: BotTurn };
  /** Showdown pastes; one is drawn for a game. */
  teams: { name: string; paste: string }[];
  /** What they say; one is drawn. {mon}, {move}, {foe} are filled in where known. */
  lines: Partial<Record<BotMood, string[]>>;
}
/** Measured by scripts/rate-bots.ts, in src/data/play/ratings.json: Elo on the scale of the engines' own ladder. */
export interface BotRating { id: string; elo: number; margin: number; games: number; /** Estimated from the engine's published Elo, not from games here. */ estimate?: boolean }

/** What the page asks an engine for the bot (null when it needs none), in the words of the Engine's worker (op 'best'). */
export interface BotQuestion { engine: string; msg: { op: 'best'; log: string; request: unknown; sheets: 'open' | 'closed'; teams: [string, string?]; ms: number; top: number; seed: number } | null }
/** An engine worker's reply, as rust-search.ts reads it. */
export interface EngineReply { choice?: string; values?: [string, number][]; policy?: [string, number, string?][]; value?: number; error?: string }
export interface BotDecision { choice: string; /** Why the bot didn't use its engine, if it couldn't. */ fallback?: string; /** How it sees the game, 0 to 1, if it knows. */ value?: number }

/*
 * The API (src/api.ts):
 *   GET  /api/play/cast                          { bots: (Bot & { rating?: BotRating })[] }, weakest first
 *   POST /api/play/view     { record }           PlayView
 *   POST /api/play/ask      { record }           BotQuestion: what to ask the bot's engine at this decision point
 *   POST /api/play/decide   { record, reply? }   BotDecision. The page asks before you have chosen, and never sends your choice.
 *   POST /api/play/hint     { record }           the question for the app's own engine from your chair (a hint)
 *   POST /api/play/log      { record }           { log }: the battle as a Showdown log, for the replay review
 *
 * In code:
 *   game.ts   playBattle(record): PSBattle  (cached by record)    viewOf(record, factory): PlayView    sideLog(battle, side): string    showdownLog(record): string
 *   brain.ts  question(bot, record, factory): BotQuestion         decide(bot, record, factory, reply?): BotDecision (same record, same answer)
 *   cast.ts   BOTS: Bot[]    botOf(id): Bot
 *   web/play-engines.js   PlayEngines.ask(engineId, msg): Promise<EngineReply>    PlayEngines.load(engineId, onProgress)    PlayEngines.stop()
 *   web/engines/index.json   [{ id, name, family, version, elo, margin, bytes, dir, sheets: ['open','closed'], preview: boolean, note? }]
 */
