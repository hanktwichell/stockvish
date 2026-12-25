/**
 * How results are put into words, for the dashboard and for the export a player can get. One place, because the
 * wording is part of the product: it says how unusual play is, never that somebody cheated.
 */
export const n = (x, one, many = `${one}s`) => `${Number(x).toLocaleString('en')} ${x === 1 ? one : many}`;
export const STATUS = { '': 'No case', new: 'To review', reviewing: 'Being reviewed', none: 'Closed: no concern', passed: 'Closed: passed on' };
export const REVIEW_AT = 2.33, LEAST = 8;

/** What the check would have noticed with this many turns. */
export const reach = a => `With ${n(a.decisions, 'judged turn')} the check notices about ${Math.round(a.followed ?? 0)} in 100 people who follow Stockvish on every turn, and about ${Math.round(a.caught ?? 0)} in 100 of our own engines playing by themselves. Most other bots, and help on a few turns, go unnoticed.`;

/** The finding: a short heading and what it means. `study`: the detector's own, for how sure it has to be of noticing somebody (least), and its highest honest score. */
export function finding(a, study) {
  const few = study?.least ?? 90, most = study?.people.highest[0];
  if ((a.corrected === null || a.corrected === undefined) && (a.decisions >= LEAST || !a.matches)) return { key: 'few', short: 'Still being checked', head: 'Still being checked', text: 'The score comes when their matches are checked.' };
  if (a.corrected === null || a.corrected === undefined || a.decisions < LEAST) return { key: 'few', short: 'Too few turns', head: 'Too few turns to tell', text: `Only ${n(a.decisions, 'turn')} could be judged. More matches would tell more.` };
  const about = `About 1 strong player in ${Math.round(a.one_in)} scores this high without any help`;
  if (a.corrected >= REVIEW_AT) return { key: 'high', short: 'Unusual', head: a.followed < few ? 'Engine-like, but over few turns' : a.corrected > most ? `More engine-like than all ${study.people.count} strong players tested` : 'More engine-like than nearly all strong players', text: `${about}, so among enough players some honest ones will. This is a reason to look at the matches, not proof: the check can’t see why someone chose a play.` };
  if (a.followed < few) return { key: 'few', short: 'Too few turns', head: 'Too few turns to tell', text: reach(a) };
  if (a.corrected >= 1.64) return { key: 'some', short: 'Slightly unusual', head: 'A little more engine-like than usual', text: `${about}. On its own that means nothing.` };
  return { key: 'usual', short: 'Nothing unusual', head: 'Nothing unusual for a strong player', text: `That isn’t a clean bill of health. ${reach(a)}` };
}
/** "Reg M-C and M-D", from the study's list. */
export const regulations = study => { const r = (study.formats || []).map(f => /reg(m)([a-z])$/.exec(f)).filter(Boolean).map(m => `${m[1]}-${m[2]}`.toUpperCase()); return r.length ? `Reg ${r.join(' and ')}` : 'VGC'; };
/** What the check can't do, with the numbers of the detector's own study, so that they stay right when it is fitted again. */
export function limits(study) {
  const first = 'A score says how unusual someone’s choices are for a strong player. It can’t say why they made them.';
  const last = [
    `It was measured on strong players in Pokémon Champions${study ? ` ${regulations(study)}` : ''} with open team sheets, and on nothing else. Nobody knows yet how often it is wrong for beginners.`,
    'Look for other evidence before any decision, hear the player, and never use the score alone.',
  ];
  if (!study) return [first, ...last];
  const at = (p, m) => p?.by.find(x => x[0] === m)?.[1] ?? 0, [every, half] = study.power, quarter = study.power.find(p => /hardest quarter/.test(p.name)), engines = study.power.filter(p => / itself$/.test(p.name)).map(p => at(p, 12));
  const high = study.people.highest.filter(z => z >= REVIEW_AT).length, right = at(every, 3) / (at(every, 3) + 99 * 100 * high / study.people.count), pc = x => x >= 99.5 ? 'over 99%' : `${Math.round(x)}%`;
  return [first,
    `Of ${study.people.count} strong tournament and ladder players the check was tried on, ${high} scored ${REVIEW_AT} or more over all their games. Nothing suggests they had help.`,
    `If 1 player in 100 copied Stockvish on every move, only about ${Math.round(100 * right)}% of the flags would be right after three matches.`,
    `People who follow Stockvish on every turn are noticed about ${pc(at(every, 1))} of the time after one match and ${pc(at(every, 3))} after three. That is simulated, and the best case. Help on half the turns: ${pc(at(half, 3))} after three matches, ${pc(at(half, 12))} after twelve.${quarter ? ` Only on the hardest quarter of the turns: ${pc(at(quarter, 3))} and ${pc(at(quarter, 12))}.` : ''}${engines.length ? ` Our own engines playing by themselves: ${pc(Math.min(...engines))} to ${pc(Math.max(...engines))} after twelve. Most bots by others go unnoticed.` : ''}`,
    ...last];
}
