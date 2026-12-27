/**
 * Who you can play against: the bots with a personality (cast/people.ts) and one for each engine version, made from
 * its entry in web/engines/index.json, so that a new version needs nothing here.
 */
import type { Bot, BotMood } from './types.ts';
import { PEOPLE } from './cast/people.ts';
import { ENGINE_TEAMS, TEAMS } from './cast/teams.ts';

/** Official Generation 4 sprites: the trainers from Showdown's collection, as the page's Pokémon, and the engines' Pokémon (Platinum) from PokeAPI's. */
const trainer = (sprite: string) => `https://play.pokemonshowdown.com/sprites/trainers/${sprite}.png`;
const DEX: Record<string, number> = { dragonite: 149, tyranitar: 248, salamence: 373, metagross: 376 };
const pokemon = (family: string) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-iv/platinum/${DEX[family] || DEX.metagross}.png`;

export const BOTS: Bot[] = PEOPLE.map(({ aim, sprite, ...p }) => ({ ...p, avatar: trainer(sprite), teams: TEAMS[p.id as keyof typeof TEAMS] }));
/** The Elo each is meant to have; the measured ones are in src/data/play/ratings.json. */
export const AIMED: Record<string, number> = Object.fromEntries(PEOPLE.map(p => [p.id, p.aim]));

interface Family { title: string; bio: string; color: string; lines: Partial<Record<BotMood, string[]>> }
const FAMILIES: Record<string, Family> = {
  dragonite: {
    title: 'The solid veteran', color: '#c9822b',
    bio: 'Our oldest engine family, and the one the others are measured against. It searches a few turns ahead against the plays you’re likely to make and seldom does anything silly. Solid all round: you beat it by seeing further, not by hoping for a mistake.',
    lines: {
      hello: ['Systems warm. Good to see you.', 'Ready when you are.', 'Another game? Always.'],
      preview: ['I’ve met teams like that.', 'Leads considered. Go ahead.'],
      ko: ['{foe} is down. Steady on.', 'As expected.', 'One at a time.'],
      hit: ['Good, solid hit.', 'That will do.', 'On course.'],
      lostmon: ['{mon} did its job.', 'Accounted for.', 'Well hit.'],
      crit: ['A tailwind of luck.', 'I’ll take it.'], miss: ['It happens to all of us.', 'Recalculating.'],
      ahead: ['Holding course.', 'Looking good from up here.'], behind: ['I’ve come back from worse.', 'Not finished yet.'],
      protect: ['Not this turn.', 'Shields first.'], mega: ['{mon}, full power.', 'Time to stretch those wings.'],
      thinking: ['Looking ahead...', 'Weighing it up...', 'One moment.'],
      win: ['Good game. Well fought.', 'Experience counts.'], lose: ['Beaten fairly. Well done.', 'I’ll remember that one.', 'You saw further than I did.'],
      forfeit: ['Until next time.', 'Rest those wings.'],
    },
  },
  tyranitar: {
    title: 'Gives nothing away', color: '#5d8a4a',
    bio: 'Plays for the win you can’t stop: it looks for moves that work whatever you answer, and presses until something breaks. Ruthless with a lead. Trade evenly early on, because once it’s ahead it doesn’t let go.',
    lines: {
      hello: ['No mercy setting: on.', 'You. Me. Now.', 'I hope you prepared.'],
      preview: ['Weak spots found.', 'Four will be enough. Two, maybe.'],
      ko: ['{foe}: removed.', 'Crushed.', 'Next.'],
      hit: ['Cracks showing.', 'More.', 'You felt that.'],
      lostmon: ['You’ll pay for {mon}.', 'Noted. With teeth.', 'That changes nothing.'],
      crit: ['Deserved.', 'Harder than granite.'], miss: ['Again.', 'You got lucky. Once.'],
      ahead: ['It’s over. Play on, if you like.', 'I don’t give back leads.'], behind: ['Dangerous. For you.', 'Now I’m awake.'],
      protect: ['No.', 'Try harder.'], mega: ['{mon}. Break them.', 'The mountain stands up.'],
      thinking: ['Grinding...', 'Looking for the crack.', 'Tremors...'],
      win: ['Dust.', 'As it had to be.'], lose: ['Impossible. Again. NOW.', 'Hm. You didn’t break.', 'Respect. A small stone of it.'],
      forfeit: ['Wise.', 'The sand settles.'],
    },
  },
  salamence: {
    title: 'Expects your best reply', color: '#3f7fc4',
    bio: 'Our strongest family. It assumes you’ll find the best answer, mixes its plays so that you can’t read it, and keeps something back for the endgame. It doesn’t fall for hopeful tricks. Bring your best game; it already thinks you will.',
    lines: {
      hello: ['I’ve assumed you’re excellent.', 'Let’s fly high today.', 'Show me your best reply.'],
      preview: ['I know which four I’d fear.', 'You’d lead those? So would I.'],
      ko: ['There was nothing better, {foe}.', 'You had to allow that.', 'Cleared for landing.'],
      hit: ['You saw it coming. Good.', 'Even your best answer loses HP.', 'From above.'],
      lostmon: ['The right play. I’d have done it too.', '{mon} was the price.', 'I expected no less.'],
      crit: ['I had not counted on that.', 'A gust from behind.'], miss: ['Even that was in the plan.', 'Turbulence.'],
      ahead: ['You still have one good line.', 'High and clear.'], behind: ['You’re playing it well.', 'Diving. Hold on.'],
      protect: ['I thought you’d try that.', 'You knew I’d do this. Hm.'], mega: ['{mon}. Open the sky.', 'Now we fly.'],
      thinking: ['And if you do that, I...', 'What would you hate most?', 'Mixing it up...'],
      win: ['You made me work for it.', 'Very few get that far.'], lose: ['You found it. Every time.', 'That was better than my best.', 'I’ll need a new version.'],
      forfeit: ['You had one line left, you know.', 'The sky’s open whenever you are.'],
    },
  },
  metagross: {
    title: 'Cold calculation', color: '#5a7f95',
    bio: 'Four minds, one answer. It doesn’t guess what you’re thinking, it works out what it would cost you. No moods, no hurry, no favourites. If you want to surprise it, do something good that hardly anyone does.',
    lines: {
      hello: ['Initialising.', 'Opponent detected. Welcome.', 'Four minds online.'],
      preview: ['Matchup table complete.', 'Six inputs received.'],
      ko: ['{foe} = 0.', 'Term cancelled.', 'Computation correct.'],
      hit: ['Value decreased. Yours.', 'Within tolerance.', 'Applied.'],
      lostmon: ['{mon}: subtracted.', 'Updating.', 'Cost accepted.'],
      crit: ['Rounding error. In my favour.', 'Upper bound reached.'], miss: ['Probability is patient.', 'Retrying.'],
      ahead: ['Result is converging.', 'Win chance: yes.'], behind: ['Searching deeper.', 'Unusual. Continue.'],
      protect: ['Input rejected.', 'Access denied.'], mega: ['{mon}: all processors.', 'Capacity doubled.'],
      thinking: ['01101...', 'Four minds, one vote each.', 'Computing...'],
      win: ['Solved.', 'Output: win.'], lose: ['Unexpected output. Impressive.', 'Error found. It was me.', 'Four minds agree: well played.'],
      forfeit: ['Process ended by user.', 'Standing by.'],
    },
  },
};

/** An engine version as a bot. `id` is as in web/engines/index.json: "dragonite-1.9". Unknown families get a plain face. */
function engineBot(id: string, name?: string, ms = 2000): Bot {
  const [, family, version] = /^(.+?)-v?(\d.*)$/.exec(id) || [, id, ''], f = FAMILIES[family] || FAMILIES.metagross;
  return {
    id, name: name || `${family[0].toUpperCase()}${family.slice(1)} v${version}`, title: f.title, bio: f.bio, color: f.color, lines: f.lines,
    avatar: pokemon(family), group: 'engine',
    mind: { engine: id, ms, fog: 0, blunder: 0 }, style: {}, teams: ENGINE_TEAMS,
  };
}

/** A bot for each engine in web/engines/index.json, weakest first. Ditto plays Random Doubles only. */
export function engineBots(index: { id: string; name?: string; family?: string; elo?: number; ms?: number }[]): Bot[] {
  return index.filter(e => !/^ditto/i.test(e.id)).sort((a, b) => (a.elo || 0) - (b.elo || 0)).map(e => engineBot(e.id, e.name, e.ms));
}

export function botOf(id: string): Bot {
  const bot = BOTS.find(b => b.id === id);
  if (bot) return bot;
  if (/^[a-z]+-v?\d[\w.]*$/.test(id) && !id.startsWith('ditto')) return engineBot(id);
  throw new Error(`No bot called ${id}`);
}
