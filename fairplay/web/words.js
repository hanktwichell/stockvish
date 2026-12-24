/**
 * How results are put into words, for the dashboard and for the export a player can get. One place, because the
 * wording is part of the product: it says how unusual play is, never that somebody cheated.
 */
export const n = (x, one, many = `${one}s`) => `${Number(x).toLocaleString('en')} ${x === 1 ? one : many}`;
export const STATUS = { '': 'No case', new: 'To review', reviewing: 'Being reviewed', none: 'Closed: no concern', passed: 'Closed: passed on' };
export const REVIEW_AT = 2.33, LEAST = 8;

/** What the check would have noticed with this many turns. */
export const reach = a => `With ${n(a.decisions, 'judged turn')} the check notices about ${Math.round(a.followed ?? 0)} in 100 people who follow Stockvish on every turn, and about ${Math.round(a.caught ?? 0)} in 100 other engines. Help on a few turns goes unnoticed.`;

/** The finding: a short heading and what it means. `few`: how sure the check has to be of noticing somebody (study.least). */
export function finding(a, few = 50) {
  if ((a.corrected === null || a.corrected === undefined) && a.decisions >= LEAST) return { key: 'few', short: 'Still being checked', head: 'Still being checked', text: 'The score comes when all matches of the same import are checked.' };
  if (a.corrected === null || a.corrected === undefined || a.decisions < LEAST) return { key: 'few', short: 'Too few turns', head: 'Too few turns to tell', text: `Only ${n(a.decisions, 'turn')} could be judged. More matches would tell more.` };
  const about = `About 1 strong player in ${Math.round(a.one_in)} scores this high without any help`;
  if (a.corrected >= REVIEW_AT) return { key: 'high', short: 'Unusual', head: a.followed < few ? 'Engine-like, but over few turns' : 'More engine-like than nearly all strong players', text: `${about}, so among enough players some honest ones will. This is a reason to look at the matches, not proof: the check can’t see why someone chose a play.` };
  if (a.followed < few) return { key: 'few', short: 'Too few turns', head: 'Too few turns to tell', text: reach(a) };
  if (a.corrected >= 1.64) return { key: 'some', short: 'Slightly unusual', head: 'A little more engine-like than usual', text: `${about}. On its own that means nothing.` };
  return { key: 'usual', short: 'Nothing unusual', head: 'Nothing unusual for a strong player', text: `That isn’t a clean bill of health. ${reach(a)}` };
}
export const LIMITS = [
  'A score says how unusual someone’s choices are for a strong player. It can’t say why they made them.',
  'Of 249 strong tournament and ladder players the check was tried on, 6 scored 2.33 or more over all their games. Nothing suggests they had help.',
  'If 1 player in 100 copied an engine on every move, only about 1 flag in 4 would be right after two or three matches.',
  'People who follow Stockvish on every turn are noticed about 34% of the time after one match and 92% after three. That is simulated, and the best case. Help on half the turns: 17% after three matches, 65% after twelve. Other engines: 14 to 46% after twelve.',
  'It was measured on strong players in Pokémon Champions regulations with open team sheets, and on nothing else. Nobody knows yet how often it is wrong for beginners.',
  'Look for other evidence before any decision, hear the player, and never use the score alone.',
];
