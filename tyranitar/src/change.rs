//! Changes to a team's sets: another move, item or ability, another set of the same Pokémon, or another Pokémon. All of
//! them meet the same opponents in quick games; the weaker ones drop out round by round and the rest play on.
use crate::battle::Mon;
use crate::bring::*;
use crate::dex::*;
use crate::pilot::*;
use crate::rng::Rng;
use crate::team::*;
use std::collections::HashMap;

#[derive(Clone)] pub struct Change { pub what: String, pub slot: usize, pub team: Team }
/// How a change compares with the team as it is: the team's own win chance, what the change adds, its error (one SE,
/// clustered by opponent) and the games behind it
#[derive(Clone, Copy, Default, Debug)] pub struct Score { pub base: f64, pub gain: f64, pub se: f64, pub games: usize }

/// What players run: how often each set (item, ability, moves) of a species is seen, with a spread that went with it
pub struct Pool { sets: HashMap<u16, Vec<(Set, f64)>>, pub teams: f64 }
fn key(s: &Set) -> (Option<u16>, String, Vec<u16>) { let mut m = s.moves.clone(); m.sort(); (s.item, to_id(&s.ability), m) }
impl Pool {
    /// Later files count as much as they are given to: `(teams, weight)`
    pub fn new(files: &[(&[Team], f64)]) -> Pool {
        let mut by: HashMap<u16, Vec<(Set, f64, HashMap<Spread, f64>)>> = HashMap::new(); let mut total = 0.0;
        for (ts, w) in files { for t in ts.iter() { total += w; for s in &t.sets { if s.moves.len() != 4 { continue; } let v = by.entry(s.species).or_default(); let i = v.iter().position(|x| key(&x.0) == key(s)).unwrap_or_else(|| { v.push((s.clone(), 0.0, HashMap::new())); v.len() - 1 }); v[i].1 += w; if s.has_sp { *v[i].2.entry(s.spread).or_default() += w; } } } }
        let sets = by.into_iter().map(|(k, v)| { let mut v: Vec<(Set, f64)> = v.into_iter().filter(|x| !x.2.is_empty()).map(|(mut s, n, sp)| { let b = sp.iter().max_by(|a, b| a.1.total_cmp(b.1).then(a.0.sp.cmp(&b.0.sp)).then(a.0.nature.cmp(&b.0.nature))).unwrap(); s.spread = *b.0; s.has_sp = true; (s, n) }).collect(); v.sort_by(|a, b| b.1.total_cmp(&a.1).then(key(&a.0).cmp(&key(&b.0)))); (k, v) }).collect();
        Pool { sets, teams: total }
    }
    fn of(&self, s: u16) -> &[(Set, f64)] { self.sets.get(&s).map_or(&[], |v| v) }
    fn share<T: std::hash::Hash + Eq + Ord + Clone>(&self, s: u16, f: impl Fn(&Set) -> Vec<T>) -> Vec<(T, f64)> { let v = self.of(s); let n: f64 = v.iter().map(|x| x.1).sum(); let mut m: HashMap<T, f64> = HashMap::new(); for (x, w) in v { for t in f(x) { *m.entry(t).or_default() += w / n; } } let mut o: Vec<_> = m.into_iter().collect(); o.sort_by(|a, b| b.1.total_cmp(&a.1).then(a.0.cmp(&b.0))); o }
}
fn stone(s: &Set) -> bool { s.mega().is_some() }
/// Item Clause, Species Clause by base form, and at most `megas` stones
pub fn legal(t: &Team, megas: usize) -> bool {
    let d = dex(); let base = |s: &Set| &d.species[s.species as usize].base;
    (0..t.sets.len()).all(|i| (0..i).all(|j| base(&t.sets[i]) != base(&t.sets[j]) && (t.sets[i].item.is_none() || t.sets[i].item != t.sets[j].item))) && t.sets.iter().filter(|s| stone(s)).count() <= megas
}
pub struct Wide { pub moves: f64, pub items: f64, pub sets: usize, pub species: usize, pub each: usize, pub megas: usize }
/// Every single change worth a look: moves and items at least that share of the species' players use, the `sets` most used whole
/// sets of each member, and in each member's place the `species` most used Pokémon with their `each` most used sets that fit
pub fn changes(t: &Team, pool: &Pool, w: &Wide, only: &dyn Fn(&Set) -> bool) -> Vec<Change> {
    let d = dex(); let mut out: Vec<Change> = vec![]; let mut have: Vec<Vec<(u16, (Option<u16>, String, Vec<u16>))>> = vec![];
    let id = |t: &Team| t.sets.iter().map(|s| (s.species, key(s))).collect::<Vec<_>>(); have.push(id(t));
    let mut add = |what: String, i: usize, s: Set| { let mut n = t.clone(); n.sets[i] = s; if legal(&n, w.megas) && !have.contains(&id(&n)) { have.push(id(&n)); n.name = what.clone(); out.push(Change { what, slot: i, team: n }); true } else { false } };
    let desc = |s: &Set| format!("{} @ {}: {}", s.name(), s.item.map_or("nothing", |i| &d.items[i as usize].name), s.moves.iter().map(|&m| d.moves[m as usize].name.as_str()).collect::<Vec<_>>().join(", "));
    for (i, s) in t.sets.iter().enumerate() { if !only(s) { continue; }
        for (m, p) in pool.share(s.species, |x| x.moves.clone()) { if p < w.moves || s.moves.contains(&m) { continue; } for k in 0..s.moves.len() { let mut n = s.clone(); n.moves[k] = m; add(format!("{}: {} for {}", s.name(), d.moves[m as usize].name, d.moves[s.moves[k] as usize].name), i, n); } }
        for (it, p) in pool.share(s.species, |x| vec![(x.item, to_id(&x.ability))]) { if p < w.items || it.0.is_none() { continue; } let mut n = s.clone(); n.item = it.0; if n.mega().is_some() || s.mega().is_some() { n.ability = it.1; } add(format!("{} @ {}", s.name(), d.items[it.0.unwrap() as usize].name), i, n); }
        for (ab, p) in pool.share(s.species, |x| vec![to_id(&x.ability)]) { if p >= w.items { let mut n = s.clone(); n.ability = ab.clone(); add(format!("{} with {ab}", s.name()), i, n); } }
        let mut k = 0; for (x, _) in pool.of(s.species) { if k == w.sets { break; } if add(desc(x), i, x.clone()) { k += 1; } }
    }
    let mut use_: Vec<(u16, f64)> = pool.sets.iter().map(|(k, v)| (*k, v.iter().map(|x| x.1).sum())).collect(); use_.sort_by(|a, b| b.1.total_cmp(&a.1).then(a.0.cmp(&b.0)));
    for &(sp, _) in use_.iter().take(w.species) { for (i, s) in t.sets.iter().enumerate() { if !only(s) || s.species == sp { continue; } let mut k = 0; for (x, _) in pool.of(sp) { if k == w.each { break; } if add(format!("{} -> {}", s.name(), desc(x)), i, x.clone()) { k += 1; } } } }
    out
}
/// Mean difference from the first team over `field[from..to]`, `games` against each, every team with the same seeds. The
/// points are wins, or with `soft` half of it how far ahead a side finished
pub fn compare(teams: &[&Team], field: &[Vec<Mon>], range: std::ops::Range<usize>, scouting: usize, games: usize, threads: usize, seed: u64, soft: bool) -> Vec<Vec<f64>> {
    let mons: Vec<Vec<Mon>> = teams.iter().map(|t| t.sets.iter().map(Mon::new).collect()).collect(); let jobs: Vec<(usize, usize)> = range.clone().flat_map(|o| (0..teams.len()).map(move |v| (o, v))).collect(); let next = std::sync::atomic::AtomicUsize::new(0);
    let done: Vec<(usize, usize, f64)> = std::thread::scope(|s| (0..threads).map(|_| s.spawn(|| { let mut out = vec![]; loop { let k = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed); let Some(&(o, v)) = jobs.get(k) else { return out }; let foe = &field[o % field.len()];
        let sd = seed ^ (o as u64 + 1).wrapping_mul(0xA24B_AED4_963E_E407); let mu = scout(&mons[v], foe, scouting, sd); let mut r = Rng::new(sd ^ 0x77); let mut y = 0.0;
        for _ in 0..games { let (x, z, g) = (r.next(), r.next(), r.next()); let (a, b) = (mu.draw(0, &mut Rng::new(x)), mu.draw(1, &mut Rng::new(z))); let (w, m) = play_margin(&pick(&mons[v], &a), &pick(foe, &b), g, [&WEIGHTS; 2], [WIDE; 2]); y += if soft { 0.5 * (w + m) } else { w } as f64; }
        out.push((o, v, y / games as f64)); } })).collect::<Vec<_>>().into_iter().flat_map(|h| h.join().unwrap()).collect());
    let mut t = vec![vec![0.0; range.len()]; teams.len()]; for (o, v, y) in done { t[v][o - range.start] = y; } t
}
pub fn score(base: &[f64], y: &[f64], games: usize) -> Score { let n = y.len() as f64; let g = y.iter().zip(base).map(|(a, b)| a - b).sum::<f64>() / n; Score { base: base.iter().sum::<f64>() / n, gain: g, se: (y.iter().zip(base).map(|(a, b)| (a - b - g).powi(2)).sum::<f64>()).sqrt() / n, games: games * y.len() } }
pub struct Plan { pub foes: usize, pub rounds: usize, pub keep: usize, pub scout: usize, pub games: usize, pub threads: usize }
/// The race: `foes` opponents in the first round and twice as many in each later one, with half of the changes left (never
/// fewer than `keep`). What is left at the end comes back with all its games, best first
pub fn race(base: &Team, cs: &[Change], field: &[Team], p: &Plan, seed: u64, say: &mut dyn FnMut(String)) -> Vec<(usize, Score)> {
    let fm: Vec<Vec<Mon>> = field.iter().map(|t| t.sets.iter().map(Mon::new).collect()).collect(); let mut live: Vec<usize> = (0..cs.len()).collect(); let mut ys: Vec<Vec<f64>> = vec![vec![]; cs.len() + 1]; let mut at = 0; let mut n = p.foes;
    for round in 0..p.rounds {
        let teams: Vec<&Team> = std::iter::once(base).chain(live.iter().map(|&i| &cs[i].team)).collect(); let t0 = std::time::Instant::now();
        let r = compare(&teams, &fm, at..at + n, p.scout, p.games, p.threads, seed, true); ys[cs.len()].extend(&r[0]); for (k, &i) in live.iter().enumerate() { ys[i].extend(&r[k + 1]); } at += n; n *= 2;
        let mut s: Vec<(usize, Score)> = live.iter().map(|&i| (i, score(&ys[cs.len()], &ys[i], p.games))).collect(); s.sort_by(|a, b| b.1.gain.total_cmp(&a.1.gain));
        say(format!("round {}: {} changes, {at} opponents, {:.0} s; best {:+.1}% ± {:.1} {}", round + 1, live.len(), t0.elapsed().as_secs_f64(), 100.0 * s[0].1.gain, 196.0 * s[0].1.se, cs[s[0].0].what));
        if round + 1 == p.rounds { return s; } s.truncate((live.len() / 2).max(p.keep)); live = s.into_iter().map(|x| x.0).collect();
    }
    vec![]
}
