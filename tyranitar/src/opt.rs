//! The optimizer. Every member's spread is tried at once: each game gives each of the four Pokémon brought one of its
//! candidates at random, and a regression over the results separates what each candidate added. Games come in blocks that
//! share opponent, plans and dice, so what is compared is the spreads and not the matchup.
//!
//! What a stat point is worth is learned, not assumed. A spread's features (how much of the field it knocks out in one
//! hit or two, survives once or twice, outspeeds) get their exchange rate from the games, per Pokémon, and that says
//! which untried spreads to try next. A winner then has to beat the original spread in new games against new opponents.
use crate::battle::*;
use crate::bring::*;
use crate::dex::*;
use crate::pilot::*;
use crate::rng::Rng;
use crate::team::*;

pub const FN: usize = 10;
pub const FEATURES: [&str; FN] = ["knocks out in one hit", "knocks out in two", "survives a hit", "survives two hits", "outspeeds", "outspeeds in Tailwind", "outspeeds what's in Tailwind", "faster than it could be", "damage dealt", "damage taken"];
type Feat = [f64; FN];

/// The Pokémon a member meets, with weights: one entry per distinct set
pub struct Foes { pub mons: Vec<(Mon, f64)>, }
impl Foes {
    pub fn new(field: &[Team]) -> Foes {
        let mut v: Vec<(Mon, f64)> = vec![]; let mut seen = std::collections::HashMap::new(); let n = field.len() as f64;
        for t in field { for s in &t.sets { let key = (s.species, s.item, s.spread, s.moves.clone()); let k = *seen.entry(key).or_insert_with(|| { v.push((Mon::new(s), 0.0)); v.len() - 1 }); v[k].1 += 1.0 / n / 6.0; } }
        Foes { mons: v }
    }
}
/// Speed on the field, Mega Evolved and with a Choice Scarf where it has them
pub fn speed_of(m: &Mon) -> f64 { (if m.mega != u16::MAX && m.item == It::Stone { m.mega_stats[SPE] } else { m.stats[SPE] }) as f64 * if m.item == It::ChoiceScarf { 1.5 } else { 1.0 } }
/// Chance over the 16 rolls that a hit whose best roll does `x` of the HP takes it all
fn sure(x: f64) -> f64 { if x <= 0.0 { 0.0 } else { ((x - 1.0) / (0.15 * x)).clamp(0.0, 1.0) } }
pub fn features(s: &Set, foes: &Foes) -> Feat {
    let m = Mon::new(s); let spe = speed_of(&m);
    let mut f = [0.0; FN];
    for (o, w) in &foes.mons {
        let [(x, _), (y, _)] = pair(&m, o); let (x, y) = (x as f64 / 0.92, y as f64 / 0.92);
        let os = speed_of(o);
        // a member at three quarters, or a foe hit once by its partner, makes the thresholds matter more often
        f[0] += w * (0.6 * sure(x) + 0.4 * sure(x / 0.7)); f[1] += w * sure(2.0 * x);
        f[8] += w * x.min(1.0); f[9] += w * y.min(1.0);
        f[2] += w * (1.0 - 0.6 * sure(y) - 0.4 * sure(y / 0.7)); f[3] += w * (1.0 - sure(2.0 * y));
        let faster = |a: f64, b: f64| if a > b { 1.0 } else if a == b { 0.5 } else { 0.0 };
        f[4] += w * faster(spe, os); f[5] += w * faster(2.0 * spe, os); f[6] += w * faster(spe, 2.0 * os);
    }
    f[7] = m.stats[SPE] as f64 / 100.0;
    f
}

pub struct Arm { pub spread: Spread, pub feat: Feat, pub why: &'static str, pub live: bool }
pub struct Member { pub set: Set, pub arms: Vec<Arm> }

#[derive(Clone, Copy)]
pub struct Budget { pub rounds: usize, pub games: usize, pub confirm: usize, pub scout: usize, pub threads: usize, pub block: usize, pub width: Width }
impl Budget { pub fn seconds(s: f64, threads: usize) -> Budget { let g = (s * 210.0 * threads as f64) as usize; Budget { rounds: 5, games: g * 80 / 100 / 5, confirm: g * 20 / 100, scout: 64, threads, block: 6, width: WIDE } } }

pub struct Verdict { pub set: Set, pub new: Spread, pub gain: f64, pub se: f64, pub belief: (f64, f64), pub kept: bool, pub tried: usize, pub worth: Vec<(&'static str, f64)>, pub rates: (Vec<f64>, Vec<Vec<f64>>) }
/// `team`: what all the changes together add in new games, with its error; `belief`: that and the search's estimate
pub struct Report { pub members: Vec<Verdict>, pub games: usize, pub base: f64, pub team: (f64, f64), pub belief: (f64, f64) }

/// A game to play: matchup, plans, dice, and which arm each of the six uses
struct Job { opp: usize, seed: u64, a: Plan, b: Plan }
struct Obs { arms: [(u8, u16); 4], block: u32, opp: u32, y: f32, m: f32 }

fn run_blocks(ms: &[Member], field: &[Vec<Mon>], mus: &[Matchup], blocks: usize, b: Budget, seed: u64, choose: &(dyn Fn(usize, &mut Rng, usize) -> u16 + Sync)) -> Vec<Obs> {
    let mons: Vec<Vec<Mon>> = ms.iter().map(|m| m.arms.iter().map(|a| { let mut s = m.set.clone(); s.spread = a.spread; Mon::new(&s) }).collect()).collect();
    let next = std::sync::atomic::AtomicUsize::new(0);
    std::thread::scope(|sc| (0..b.threads).map(|_| { let (mons, next) = (&mons, &next); sc.spawn(move || {
        let mut out = vec![];
        loop {
            let k = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed); if k >= blocks { return out; }
            let mut r = Rng::new(seed ^ (k as u64).wrapping_mul(0xA24B_AED4_963E_E407)); let opp = k % field.len();
            let j = Job { opp, seed: r.next(), a: mus[opp].draw(0, &mut r), b: mus[opp].draw(1, &mut r) }; let foe = pick(&field[j.opp], &j.b);
            for g in 0..b.block {
                let arms = j.a.map(|i| (i, choose(i as usize, &mut r, g))); let us = arms.map(|(i, a)| mons[i as usize][a as usize]);
                let (y, m) = play_margin(&us, &foe, j.seed, [&WEIGHTS; 2], [b.width; 2]); out.push(Obs { arms, block: k as u32, opp: opp as u32, y, m });
            }
        }
    }) }).collect::<Vec<_>>().into_iter().flat_map(|h| h.join().unwrap()).collect())
}

/// Posterior of the member effects. In the search y is half the result and half the margin, which tells close games
/// apart and needs fewer of them; the confirmation counts wins alone. y (within its block) = sum over the four brought of rates·features + the arm's own
struct Fit { mean: Vec<f64>, cov: Vec<Vec<f64>>, off: Vec<usize> }
/// What a feature is worth before any game with this team: the mean over many tuned teams' members, and how much they
/// differ (`tools/rates.py` fits it from `optimize ... rates=FILE` runs), so a tuning starts from what others learned
pub struct Prior { pub mean: Feat, pub prec: Vec<Vec<f64>>, pub arm_sd: f64 }
#[derive(serde::Deserialize)] struct PriorFile { mean: Vec<f64>, cov: Vec<Vec<f64>>, arm_sd: f64 }
impl Prior {
    /// Knows nothing: any worth of either sign
    pub fn flat(sd: f64) -> Prior { Prior { mean: [0.0; FN], prec: (0..FN).map(|i| (0..FN).map(|j| if i == j { 1.0 / (sd * sd) } else { 0.0 }).collect()).collect(), arm_sd: 0.008 } }
    pub fn learned() -> Prior { Prior::load(include_str!("../data/rates.json")) }
    pub fn load(text: &str) -> Prior { let f: PriorFile = serde_json::from_str(text).unwrap(); Prior { mean: f.mean.try_into().unwrap(), prec: invert(f.cov), arm_sd: f.arm_sd } }
}
fn fit(ms: &[Member], obs: &[Obs], prior: &Prior) -> Fit {
    let mut off = vec![]; let mut n = 0; for m in ms { off.push(n); n += FN + m.arms.len(); }
    let mut a = vec![vec![0.0f64; n]; n]; let mut b = vec![0.0f64; n];
    // group by block and center
    let mut by: std::collections::HashMap<u32, Vec<&Obs>> = Default::default(); for o in obs { by.entry(o.block).or_default().push(o); }
    let mut keys: Vec<u32> = by.keys().copied().collect(); keys.sort();
    let (mut ss, mut df) = (0.0, 0.0);
    for k in keys { let v = &by[&k]; let c = v.len() as f64; let my = v.iter().map(|o| o.y as f64).sum::<f64>() / c;
        for o in v { ss += (o.y as f64 - my).powi(2); } df += c - 1.0;
        // arm design only: the features are linear in the arms, folded in afterwards
        let mut cols: Vec<usize> = v.iter().flat_map(|o| o.arms.iter().map(|&(i, x)| off[i as usize] + FN + x as usize)).collect(); cols.sort(); cols.dedup();
        let cnt: Vec<f64> = cols.iter().map(|&c| v.iter().filter(|o| o.arms.iter().any(|&(i, x)| off[i as usize] + FN + x as usize == c)).count() as f64).collect();
        for o in v { let ix: Vec<usize> = o.arms.iter().map(|&(i, x)| off[i as usize] + FN + x as usize).collect(); for &p in &ix { b[p] += o.y as f64 - my; for &q in &ix { a[p][q] += 1.0; } } }
        for (p, x) in cols.iter().zip(&cnt) { for (q, y) in cols.iter().zip(&cnt) { a[*p][*q] -= x * y / c; } }
    }
    let s2 = (ss / df).max(0.02);
    // rates: columns F'A, with features taken from the original's
    let d = |i: usize, x: usize, f: usize| ms[i].arms[x].feat[f] - ms[i].arms[0].feat[f];
    let arms: Vec<(usize, usize, usize)> = ms.iter().enumerate().flat_map(|(i, m)| (0..m.arms.len()).map(move |x| (i, x, 0))).map(|(i, x, _)| (i, x, off[i] + FN + x)).collect();
    // A_rate,arm and b_rate, then A_rate,rate
    for &(i, x, p) in &arms { for f in 0..FN { let z = d(i, x, f); if z != 0.0 { b[off[i] + f] += z * b[p]; for &(_, _, q) in &arms { let v = z * a[p][q]; a[off[i] + f][q] += v; } } } }
    for &(i, x, p) in &arms { for f in 0..FN { let z = d(i, x, f); if z != 0.0 { for (j, _) in ms.iter().enumerate() { for g in 0..FN { let v = z * a[off[j] + g][p]; a[off[j] + g][off[i] + f] += v; } } } } }
    for &(_, _, p) in &arms { for j in 0..ms.len() { for g in 0..FN { a[p][off[j] + g] = a[off[j] + g][p]; } } }
    for (i, m) in ms.iter().enumerate() { for f in 0..FN { for g in 0..FN { a[off[i] + f][off[i] + g] += s2 * prior.prec[f][g]; b[off[i] + f] += s2 * prior.prec[f][g] * prior.mean[g]; } } for x in 0..m.arms.len() { a[off[i] + FN + x][off[i] + FN + x] += s2 / prior.arm_sd.powi(2); } }
    let cov = invert(a); let mean: Vec<f64> = (0..n).map(|i| cov[i].iter().zip(&b).map(|(x, y)| x * y).sum()).collect();
    Fit { mean, cov: cov.into_iter().map(|r| r.into_iter().map(|x| x * s2).collect()).collect(), off }
}
fn invert(mut a: Vec<Vec<f64>>) -> Vec<Vec<f64>> {
    let n = a.len(); let mut inv: Vec<Vec<f64>> = (0..n).map(|i| (0..n).map(|j| (i == j) as u8 as f64).collect()).collect();
    for i in 0..n { let d = a[i][i]; for j in 0..n { a[i][j] /= d; inv[i][j] /= d; } let (ra, ri) = (a[i].clone(), inv[i].clone());
        for k in 0..n { if k == i { continue; } let f = a[k][i]; if f == 0.0 { continue; } for j in 0..n { a[k][j] -= f * ra[j]; inv[k][j] -= f * ri[j]; } } }
    inv
}
impl Fit {
    /// Win chance an arm adds over the original, and its standard error
    fn gain(&self, ms: &[Member], i: usize, x: usize) -> (f64, f64) {
        if x == 0 { return (0.0, 0.0); }
        let o = self.off[i]; let mut v: Vec<(usize, f64)> = (0..FN).map(|f| (o + f, ms[i].arms[x].feat[f] - ms[i].arms[0].feat[f])).collect(); v.push((o + FN + x, 1.0)); v.push((o + FN, -1.0));
        let m = v.iter().map(|&(k, z)| self.mean[k] * z).sum(); let mut s = 0.0; for &(p, a) in &v { for &(q, b) in &v { s += a * b * self.cov[p][q]; } }
        (m, s.max(0.0).sqrt())
    }
    /// Exchange rates for member `i`, drawn from what the games leave open
    fn rates(&self, i: usize, r: &mut Rng, spread: f64) -> Feat {
        let o = self.off[i]; let mut l = [[0.0f64; FN]; FN];
        for a in 0..FN { for b in 0..=a { let mut s = self.cov[o + a][o + b]; for k in 0..b { s -= l[a][k] * l[b][k]; } l[a][b] = if a == b { s.max(1e-12).sqrt() } else { s / l[b][b] }; } }
        let z: Vec<f64> = (0..FN).map(|_| { let (u, v) = (r.f().max(1e-12), r.f()); (-2.0 * u.ln()).sqrt() * (std::f64::consts::TAU * v).cos() }).collect();
        std::array::from_fn(|a| self.mean[o + a] + spread * (0..=a).map(|k| l[a][k] * z[k]).sum::<f64>())
    }
}

/// Natures worth trying on a set: no drop to what it attacks with, or with attacks of both kinds, any one of the four
fn natures(s: &Set) -> Vec<u8> {
    let d = dex(); let (mut ph, mut sp, mut fp) = (false, false, false);
    for &m in &s.moves { let m = &d.moves[m as usize]; match m.cat { Cat::Physical => if m.fx == Fx::BodyPress { fp = true } else if m.fx != Fx::FakeOut || s.moves.len() < 2 { ph = true }, Cat::Special => sp = true, _ => {} } }
    let slow = d.natures[s.spread.nature as usize].minus == SPE || s.moves.iter().any(|&m| matches!(d.moves[m as usize].fx, Fx::TrickRoom | Fx::GyroBall));
    (0..d.natures.len() as u8).filter(|&i| { let n = &d.natures[i as usize]; if i == s.spread.nature { return true; } if n.plus == n.minus { return false; }
        let both = ph && sp; let drop = match n.minus { ATK => !ph || both, SPA => !sp || both, SPE => slow, DEF | SPD => both, _ => false }; let raise = match n.plus { ATK => ph, SPA => sp, DEF => true, SPD => true, SPE => !slow, _ => false } || (fp && n.plus == DEF); drop && raise }).collect()
}
/// The attacking stat a set has no use for
fn idle(s: &Set) -> Option<usize> {
    let d = dex(); let has = |c: Cat| s.moves.iter().any(|&m| { let m = &d.moves[m as usize]; m.cat == c && m.fx != Fx::BodyPress && m.fx != Fx::FoulPlay });
    match (has(Cat::Physical), has(Cat::Special)) { (_, false) => Some(SPA), (false, true) => Some(ATK), _ => None }
}
/// The usual shapes: two stats full and two points over
fn shapes(s: &Set) -> Vec<Spread> {
    let d = dex(); let mut v = vec![];
    for n in natures(s) { let k = &d.natures[n as usize]; let atk = if k.minus == ATK { SPA } else if k.minus == SPA { ATK } else if s.moves.iter().any(|&m| d.moves[m as usize].cat == Cat::Special) { SPA } else { ATK };
        for (a, b, c) in [(atk, SPE, HP), (HP, atk, SPD), (HP, SPE, SPD), (HP, DEF, SPD), (HP, SPD, DEF)] {
            if k.plus != a && k.plus != b { continue; } if k.minus == SPE && b == SPE { continue; }
            let mut sp = [0; 6]; sp[a] = 32; sp[b] = 32; sp[c] = 2; v.push(Spread { sp, nature: n }); } }
    v
}
/// Uphill from `from` along the rates, moving a few points between two stats at a time
fn climb(s: &Set, from: Spread, rates: &Feat, foes: &Foes, r: &mut Rng) -> Spread {
    let val = |x: &Spread| { let mut t = s.clone(); t.spread = *x; features(&t, foes).iter().zip(rates).map(|(a, b)| a * b).sum::<f64>() };
    let mut cur = from; let left = SP_TOTAL as i32 - cur.total() as i32; if left > 0 { for i in [HP, SPD, DEF, SPE] { let k = (SP_TOTAL as i32 - cur.total() as i32).min((SP_MAX - cur.sp[i]) as i32); cur.sp[i] += k as u8; } }
    let mut best = val(&cur); let ns = natures(s); let mut stale = 0; let dead = idle(s);
    for _ in 0..90 {
        let mut t = cur;
        if ns.len() > 1 && r.below(8) == 0 { t.nature = ns[r.below(ns.len())]; }
        else { let (a, b) = (r.below(6), r.below(6)); let k = [1, 2, 4, 8, 16][r.below(5)].min(t.sp[a]).min(SP_MAX - t.sp[b]); if a == b || k == 0 || dead == Some(b) { continue; } t.sp[a] -= k; t.sp[b] += k; }
        let v = val(&t); if v > best + 1e-7 { best = v; cur = t; stale = 0; } else { stale += 1; if stale > 45 { break; } }
    }
    cur
}

fn par<T: Send, R: Send>(threads: usize, xs: Vec<T>, f: impl Fn(T) -> R + Sync) -> Vec<R> {
    let q = std::sync::Mutex::new(xs.into_iter().enumerate().collect::<std::collections::VecDeque<_>>()); let out = std::sync::Mutex::new(vec![]);
    std::thread::scope(|s| { for _ in 0..threads { s.spawn(|| loop { let Some((i, x)) = q.lock().unwrap().pop_front() else { return }; let y = f(x); out.lock().unwrap().push((i, y)); }); } });
    let mut v = out.into_inner().unwrap(); v.sort_by_key(|x| x.0); v.into_iter().map(|x| x.1).collect()
}
fn scouts(sets: &[Set], field: &[Vec<Mon>], b: Budget, seed: u64) -> Vec<Matchup> {
    let us: Vec<Mon> = sets.iter().map(Mon::new).collect(); par(b.threads, (0..field.len()).collect(), |i| scout(&us, &field[i], b.scout, seed ^ (i as u64) << 8))
}

/// Tunes a team against `field`; the result is confirmed against `fresh`. `seen` gives the spreads players use on a set,
/// `locked` the members to leave alone.
pub fn optimize(team: &Team, field: &[Team], fresh: &[Team], seen: &(dyn Fn(&Set) -> Vec<Spread> + Sync), locked: &(dyn Fn(&Set) -> bool + Sync), prior: &Prior, b: Budget, seed: u64, say: &mut dyn FnMut(String)) -> Report {
    let mut r = Rng::new(seed); let foes = Foes::new(field);
    let fm: Vec<Vec<Mon>> = field.iter().map(|t| t.sets.iter().map(Mon::new).collect()).collect();
    let mus = scouts(&team.sets, &fm, b, r.next()); let mut games = 0;
    let arm = |s: &Set, x: Spread, why| { let mut t = s.clone(); t.spread = x; Arm { spread: x, feat: features(&t, &foes), why, live: true } };
    let mut ms: Vec<Member> = par(b.threads, team.sets.clone(), |s| {
        let mut arms = vec![arm(&s, s.spread, "original")];
        if !locked(&s) { let ns = natures(&s); for (l, why) in [(seen(&s), "seen in the metagame"), (shapes(&s), "a usual shape")] { let mut k = 0; for x in l { if k >= 7 { break; } if x.legal() && (ns.contains(&x.nature)) && !arms.iter().any(|a| a.spread == x) { arms.push(arm(&s, x, why)); k += 1; } } } }
        Member { set: s, arms }
    });
    let mut obs: Vec<Obs> = vec![]; let mut blocks_done = 0u32; let mut last: Option<Fit> = None;
    for round in 0..b.rounds {
        let live: Vec<Vec<u16>> = ms.iter().map(|m| (0..m.arms.len() as u16).filter(|&x| m.arms[x as usize].live).collect()).collect();
        let nb = b.games / b.block; let sd = r.next();
        let mut o = run_blocks(&ms, &fm, &mus, nb, b, sd, &|i, r, _| live[i][r.below(live[i].len())]);
        for x in &mut o { x.block += blocks_done; x.y = 0.5 * (x.y + x.m); } blocks_done += nb as u32; games += o.len(); obs.extend(o);
        let f = fit(&ms, &obs, prior);
        let sds: Vec<u64> = ms.iter().map(|_| r.next()).collect();
        if round + 1 < b.rounds {
            let work: Vec<(usize, u64)> = (0..ms.len()).map(|i| (i, sds[i])).collect();
            let news: Vec<Vec<Arm>> = par(b.threads, work, |(i, sd)| {
                let m = &ms[i]; if m.arms.len() < 2 { return vec![]; } let mut r = Rng::new(sd);
                let mut rank: Vec<(usize, f64)> = (0..m.arms.len()).map(|x| (x, f.gain(&ms, i, x).0)).collect(); rank.sort_by(|a, b| b.1.total_cmp(&a.1));
                let mut out: Vec<Arm> = vec![];
                for k in 0..5 { let rates = f.rates(i, &mut r, if k == 0 { 0.0 } else { 0.7 }); let from = m.arms[rank[k % 3.min(rank.len())].0].spread; let x = climb(&m.set, from, &rates, &foes, &mut r);
                    if !m.arms.iter().chain(&out).any(|a| a.spread == x) { out.push(arm(&m.set, x, "found by climbing")); } }
                out
            });
            let keep = [10, 7, 5, 4][round.min(3)];
            for (i, new) in news.into_iter().enumerate() {
                let g: Vec<(f64, f64)> = (0..ms[i].arms.len()).map(|x| f.gain(&ms, i, x)).collect(); let mut ord: Vec<usize> = (0..g.len()).collect(); ord.sort_by(|&a, &b| (g[b].0 + g[b].1).total_cmp(&(g[a].0 + g[a].1)));
                for (rank, &x) in ord.iter().enumerate() { ms[i].arms[x].live = rank < keep || x == 0; } ms[i].arms.extend(new);
            }
        }
        say(format!("round {}: {} games, {} spreads tried", round + 1, games, ms.iter().map(|m| m.arms.len()).sum::<usize>()));
        last = Some(f);
    }
    let f = last.unwrap();
    // the best of each, all together, against the original team on opponents the search never saw. (Checking the six one by
    // one took as many games and told less: single changes are small.)
    let best: Vec<usize> = (0..ms.len()).map(|i| (0..ms[i].arms.len()).map(|x| { let (g, s) = f.gain(&ms, i, x); (x, g - 0.25 * s) }).max_by(|a, b| a.1.total_cmp(&b.1)).unwrap().0).collect();
    let mut new = team.clone(); for (i, s) in new.sets.iter_mut().enumerate() { s.spread = ms[i].arms[best[i]].spread; }
    let found: Vec<(f64, f64)> = (0..ms.len()).map(|i| f.gain(&ms, i, best[i])).collect(); let sum = found.iter().map(|x| x.0).sum::<f64>() * 4.0 / 6.0; let var = found.iter().map(|x| x.1 * x.1).sum::<f64>() * 4.0 / 9.0;
    let (mut base, mut check) = (0.0, (0.0, 0.0)); let sd = r.next();
    if b.confirm >= 2 && best.iter().any(|&x| x != 0) { let d = duel(team, &new, fresh, b.confirm, b, sd); base = d.0; check = (d.1, d.2); games += b.confirm / 2 * 2; }
    // the search's estimate counts with twice its stated error (its games share opponents)
    let (w0, w1) = (1.0 / (4.0 * var + 1e-7), if check.1 > 0.0 { 1.0 / (check.1 * check.1) } else { 0.0 }); let belief = ((sum * w0 + check.0 * w1) / (w0 + w1), (w0 + w1).powf(-0.5));
    let members = (0..ms.len()).map(|i| { let (gain, se) = found[i]; let o = f.off[i];
        Verdict { set: ms[i].set.clone(), new: ms[i].arms[best[i]].spread, gain, se, belief, kept: best[i] != 0 && belief.0 > 0.0, tried: ms[i].arms.len(),
            worth: (0..FN).map(|k| (FEATURES[k], f.mean[o + k])).collect(), rates: (f.mean[o..o + FN].to_vec(), (0..FN).map(|a| f.cov[o + a][o..o + FN].to_vec()).collect()) } }).collect();
    Report { members, games, base, team: check, belief }
}
/// Two versions of a team (same species in the same order) in paired games against `field`: the first's score, what the
/// second adds, and its error clustered by opponent
pub fn duel(a: &Team, b: &Team, field: &[Team], games: usize, bu: Budget, seed: u64) -> (f64, f64, f64) {
    let fm: Vec<Vec<Mon>> = field.iter().map(|t| t.sets.iter().map(Mon::new).collect()).collect(); let mus = scouts(&a.sets, &fm, bu, seed);
    let arm = |s: &Set| Arm { spread: s.spread, feat: [0.0; FN], why: "", live: true };
    let ms: Vec<Member> = a.sets.iter().zip(&b.sets).map(|(x, y)| Member { set: x.clone(), arms: vec![arm(x), arm(y)] }).collect();
    let o = run_blocks(&ms, &fm, &mus, games / 2, Budget { block: 2, ..bu }, seed ^ 0x55, &|_, _, g| g as u16);
    let mut by = vec![(0.0, 0.0); fm.len()]; for p in o.chunks(2) { let e = &mut by[p[0].opp as usize]; let d = p.iter().map(|x| if x.arms[0].1 == 1 { x.y } else { -x.y }).sum::<f32>() as f64; e.0 += d; e.1 += 1.0; }
    let n: f64 = by.iter().map(|x| x.1).sum(); let d = by.iter().map(|x| x.0).sum::<f64>() / n; let se = by.iter().map(|x| (x.0 - d * x.1).powi(2)).sum::<f64>().sqrt() / n;
    (o.iter().filter(|x| x.arms[0].1 == 0).map(|x| x.y as f64).sum::<f64>() / n, d, se)
}
