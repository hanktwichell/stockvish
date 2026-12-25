//! Tunes the stat points of one set at a time over many teams that run it (scripts/tune-spreads.ts writes the questions).
//! Tyranitar's own optimizer tunes one whole team; this asks what a set should run whatever team it's on.
//!
//!   spreads REGULATION DATE GAMES [exclude=FILE] < questions > answers
//!
//! GAMES a question: three fifths to search, two fifths to check, and as many as twice that again when it looks good.
//! A question is one line, tab separated: a name, the natures to try, the set, then the teams it's on ("slot@paste", split by
//! "|"; \x01 stands for a new line). The answer: name, the usual spread, the best found, what the search thought it won and
//! its error, what it won in new games and its error, spreads tried, games.
use std::io::{stdin, stdout, BufRead, Write};
use std::sync::atomic::{AtomicUsize, Ordering};
use tyranitar::{battle::*, bring::*, dex::*, meta::*, opt::{features, Foes, FN}, pilot::*, rng::Rng, team::*};

const THREADS: usize = 4;
/// Versions of the set in one block: same teams, same four, same dice.
const BLOCK: usize = 6;
/// How much one feature may be worth, and what a spread may add beyond its features (Tyranitar's settings).
const RATE_SD: f64 = 0.15;
const ARM_SD: f64 = 0.008;

fn team(paste: &str) -> Option<Vec<Set>> {
    let (t, bad) = parse_teams(&paste.replace('\x01', "\n"), "x");
    (t.len() == 1 && bad.is_empty()).then(|| t[0].sets.clone())
}
fn mon(s: &Set, x: Spread) -> Mon { let mut s = s.clone(); s.spread = x; Mon::new(&s) }

struct Home { slot: usize, mons: Vec<Mon> }
struct Block { arms: Vec<usize>, wins: Vec<f32>, margins: Vec<f32>, foe: usize }

/// `n` blocks: a team with the set, an opponent, four of each (the set among them), and `per` of the live spreads.
fn play_blocks(homes: &[Home], arms: &[Mon], live: &[usize], per: usize, foes: &[Vec<Mon>], n: usize, seed: u64) -> Vec<Block> {
    let (next, all) = (AtomicUsize::new(0), plans(6));
    std::thread::scope(|sc| {
        let work: Vec<_> = (0..THREADS).map(|_| sc.spawn(|| {
            let mut out = vec![];
            loop {
                let k = next.fetch_add(1, Ordering::Relaxed);
                if k >= n { return out; }
                let mut r = Rng::new(seed ^ (k as u64).wrapping_mul(0xA24B_AED4_963E_E407));
                let (home, foe) = (&homes[k % homes.len()], r.below(foes.len()));
                let with: Vec<&Plan> = all.iter().filter(|p| p.contains(&(home.slot as u8))).collect();
                let (p, q, dice) = (*with[r.below(with.len())], all[r.below(all.len())], r.next());
                let (mut us, them) = (pick(&home.mons, &p), pick(&foes[foe], &q));
                let at = p.iter().position(|&i| i as usize == home.slot).unwrap();
                // the usual spread always plays, so everything is compared with it
                let mut rest: Vec<usize> = live.iter().copied().filter(|&x| x != 0).collect();
                r.shuffle(&mut rest);
                rest.truncate(per - 1);
                rest.push(0);
                let (mut wins, mut margins) = (vec![], vec![]);
                for &x in &rest { us[at] = arms[x]; let (w, m) = play_margin(&us, &them, dice, [&WEIGHTS; 2], [FAST; 2]); wins.push(w); margins.push(m); }
                out.push(Block { arms: rest, wins, margins, foe });
            }
        })).collect();
        work.into_iter().flat_map(|h| h.join().unwrap()).collect()
    })
}

fn invert(mut a: Vec<Vec<f64>>) -> Vec<Vec<f64>> {
    let n = a.len();
    let mut inv: Vec<Vec<f64>> = (0..n).map(|i| (0..n).map(|j| (i == j) as u8 as f64).collect()).collect();
    for i in 0..n {
        let d = a[i][i];
        for j in 0..n { a[i][j] /= d; inv[i][j] /= d; }
        let (ra, ri) = (a[i].clone(), inv[i].clone());
        for k in 0..n { let f = a[k][i]; if k != i && f != 0.0 { for j in 0..n { a[k][j] -= f * ra[j]; inv[k][j] -= f * ri[j]; } } }
    }
    inv
}

/// What each spread wins over the usual one: its features at rates learned from the games, plus something of its own.
struct Fit { mean: Vec<f64>, cov: Vec<Vec<f64>>, feat: Vec<[f64; FN]> }
impl Fit {
    fn new(blocks: &[Block], feat: &[[f64; FN]]) -> Fit {
        let feat: Vec<[f64; FN]> = feat.iter().map(|f| std::array::from_fn(|i| f[i] - feat[0][i])).collect();
        let n = FN + feat.len();
        let (mut a, mut b) = (vec![vec![0.0; n]; n], vec![0.0; n]);
        let (mut ss, mut df) = (0.0, 0.0);
        for k in blocks {
            // half the result, half how clear it was: that tells close games apart
            let y: Vec<f64> = k.wins.iter().zip(&k.margins).map(|(w, m)| 0.5 * (w + m) as f64).collect();
            let c = y.len() as f64;
            let my = y.iter().sum::<f64>() / c;
            ss += y.iter().map(|v| (v - my).powi(2)).sum::<f64>();
            df += c - 1.0;
            let x: Vec<Vec<f64>> = k.arms.iter().map(|&i| { let mut v = feat[i].to_vec(); v.resize(n, 0.0); v[FN + i] = 1.0; v }).collect();
            let mx: Vec<f64> = (0..n).map(|j| x.iter().map(|r| r[j]).sum::<f64>() / c).collect();
            let used: Vec<usize> = (0..FN).chain(k.arms.iter().map(|&i| FN + i)).collect();
            for (r, v) in x.iter().zip(&y) { for &i in &used { let z = r[i] - mx[i]; b[i] += z * (v - my); for &j in &used { a[i][j] += z * (r[j] - mx[j]); } } }
        }
        let s2 = (ss / df.max(1.0)).max(0.02);
        for i in 0..n { a[i][i] += s2 / if i < FN { RATE_SD } else { ARM_SD }.powi(2); }
        let cov = invert(a);
        let mean = (0..n).map(|i| cov[i].iter().zip(&b).map(|(x, y)| x * y).sum()).collect();
        Fit { mean, cov: cov.into_iter().map(|r| r.into_iter().map(|x| x * s2).collect()).collect(), feat }
    }
    fn gain(&self, x: usize) -> (f64, f64) {
        if x == 0 { return (0.0, 0.0); }
        let mut v: Vec<(usize, f64)> = self.feat[x].iter().copied().enumerate().collect();
        v.push((FN + x, 1.0));
        v.push((FN, -1.0));
        let var: f64 = v.iter().map(|&(p, a)| v.iter().map(|&(q, b)| a * b * self.cov[p][q]).sum::<f64>()).sum();
        (v.iter().map(|&(k, z)| self.mean[k] * z).sum(), var.max(0.0).sqrt())
    }
    /// The rates, drawn from what the games leave open (`spread` 0: the best guess).
    fn rates(&self, r: &mut Rng, spread: f64) -> [f64; FN] {
        let mut l = [[0.0f64; FN]; FN];
        for a in 0..FN { for b in 0..=a { let s = self.cov[a][b] - (0..b).map(|k| l[a][k] * l[b][k]).sum::<f64>(); l[a][b] = if a == b { s.max(1e-12).sqrt() } else { s / l[b][b] }; } }
        let z: Vec<f64> = (0..FN).map(|_| { let (u, v) = (r.f().max(1e-12), r.f()); (-2.0 * u.ln()).sqrt() * (std::f64::consts::TAU * v).cos() }).collect();
        std::array::from_fn(|a| self.mean[a] + spread * (0..=a).map(|k| l[a][k] * z[k]).sum::<f64>())
    }
}

/// The attacking stat its moves have no use for.
fn idle(s: &Set) -> Option<usize> {
    let has = |c: Cat| s.moves.iter().any(|&m| { let m = &dex().moves[m as usize]; m.cat == c && m.fx != Fx::BodyPress && m.fx != Fx::FoulPlay });
    match (has(Cat::Physical), has(Cat::Special)) { (_, false) => Some(SPA), (false, true) => Some(ATK), _ => None }
}
/// Two stats full, the rest in a third.
fn shapes(s: &Set, natures: &[u8]) -> Vec<Spread> {
    let mut v = vec![];
    for &nature in natures {
        let n = &dex().natures[nature as usize];
        let atk = if idle(s) == Some(ATK) || n.minus == ATK { SPA } else { ATK };
        for (a, b, c) in [(atk, SPE, HP), (HP, atk, SPD), (HP, SPE, SPD), (HP, DEF, SPD), (HP, SPD, DEF)] {
            if n.minus == SPE && b == SPE { continue; }
            let mut sp = [0; 6];
            sp[a] = 32; sp[b] = 32; sp[c] = 2;
            v.push(Spread { sp, nature });
        }
    }
    v
}
/// Uphill from `cur` at the given rates, a few points at a time.
fn climb(s: &Set, mut cur: Spread, natures: &[u8], rates: &[f64; FN], foes: &Foes, r: &mut Rng) -> Spread {
    let value = |x: &Spread| { let mut t = s.clone(); t.spread = *x; features(&t, foes).iter().zip(rates).map(|(a, b)| a * b).sum::<f64>() };
    for i in [HP, SPD, DEF, SPE] { let k = (SP_TOTAL as i32 - cur.total() as i32).min((SP_MAX - cur.sp[i]) as i32); cur.sp[i] += k as u8; }
    let (mut best, mut stale, dead) = (value(&cur), 0, idle(s));
    for _ in 0..90 {
        let mut t = cur;
        if natures.len() > 1 && r.below(8) == 0 { t.nature = natures[r.below(natures.len())]; }
        else {
            let (a, b) = (r.below(6), r.below(6));
            let k = [1, 2, 4, 8, 16][r.below(5)].min(t.sp[a]).min(SP_MAX - t.sp[b]);
            if a == b || k == 0 || dead == Some(b) { continue; }
            t.sp[a] -= k; t.sp[b] += k;
        }
        let v = value(&t);
        if v > best + 1e-7 { best = v; cur = t; stale = 0; } else { stale += 1; if stale > 45 { break; } }
    }
    cur
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let (reg, asof, games) = (&a[1], day(&a[2]), a[3].parse::<usize>().unwrap());
    let meta = Meta::load().unwrap();
    let six = |t: &Team| { let mut v: Vec<u16> = t.sets.iter().map(|s| s.species).collect(); v.sort(); v };
    let out: std::collections::HashSet<Vec<u16>> = a.iter().find_map(|x| x.strip_prefix("exclude=")).map_or(Default::default(), |f| parse_teams(&std::fs::read_to_string(f).unwrap(), "x").0.iter().map(six).collect());
    let use_now = usage(&meta.events, asof, reg, PARAMS);
    // one draw of the metagame to search against, another to confirm against
    let fields = [21, 22].map(|seed| meta.field(&use_now, 300, seed, &|t| !out.contains(&six(t))));
    let mons = fields.each_ref().map(|f| f.iter().map(|t| t.sets.iter().map(Mon::new).collect::<Vec<_>>()).collect::<Vec<_>>());
    let foes = Foes::new(&fields[0]);
    for (q, line) in stdin().lock().lines().enumerate() {
        let line = line.unwrap();
        let f: Vec<&str> = line.split('\t').collect();
        let natures: Vec<u8> = f[1].split(',').filter_map(|n| dex().nature(n)).collect();
        let Some(set) = team(f[2]).map(|t| t[0].clone()) else { println!("{}\tunreadable", f[0]); continue };
        let mut r = Rng::new(q as u64 + 1);
        // teammates get spreads players use with their natures, as opponents do
        let homes: Vec<Home> = f[3].split('|').filter_map(|x| { let (k, p) = x.split_once('@')?; let t = team(p)?; (t.len() == 6).then(|| Home { slot: k.parse().unwrap(), mons: t.iter().map(|s| mon(s, meta.fill(s, &mut r))).collect() }) }).collect();
        if homes.is_empty() { println!("{}\tunreadable", f[0]); continue }
        let mut tried = vec![set.spread];
        for x in meta.seen(&set).into_iter().map(|x| x.0).filter(|x| natures.contains(&x.nature)).take(8).chain(shapes(&set, &natures)) { if x.legal() && !tried.contains(&x) { tried.push(x); } }
        let feature = |x: &Spread| { let mut s = set.clone(); s.spread = *x; features(&s, &foes) };
        let mut feat: Vec<[f64; FN]> = tried.iter().map(feature).collect();
        let mut live: Vec<usize> = (0..tried.len()).collect();
        let (mut blocks, mut fit) = (vec![], None);
        for round in 0..5 {
            let arms: Vec<Mon> = tried.iter().map(|&x| mon(&set, x)).collect();
            blocks.extend(play_blocks(&homes, &arms, &live, BLOCK.min(live.len()), &mons[0], games * 3 / 5 / 5 / BLOCK, r.next()));
            let now = Fit::new(&blocks, &feat);
            let gains: Vec<(f64, f64)> = (0..tried.len()).map(|x| now.gain(x)).collect();
            if round < 4 {
                let mut order: Vec<usize> = (1..tried.len()).collect();
                order.sort_by(|&x, &y| (gains[y].0 + gains[y].1).total_cmp(&(gains[x].0 + gains[x].1)));
                live = order.iter().copied().take([12, 8, 6, 4][round]).collect();
                live.push(0);
                for k in 0..5 {
                    let rates = now.rates(&mut r, if k == 0 { 0.0 } else { 0.7 });
                    let x = climb(&set, tried[order[k % 3.min(order.len())]], &natures, &rates, &foes, &mut r);
                    if !tried.contains(&x) { live.push(tried.len()); feat.push(feature(&x)); tried.push(x); }
                }
            }
            fit = Some(now);
        }
        let fit = fit.unwrap();
        let (best, _) = (1..tried.len()).map(|x| { let (g, s) = fit.gain(x); (x, g - 0.5 * s) }).max_by(|a, b| a.1.total_cmp(&b.1)).unwrap();
        let (guess, unsure) = fit.gain(best);
        // New games, new opponents, wins only. Two thirds of them only if the first third doesn't rule it out.
        let (pair, third) = ([mon(&set, tried[0]), mon(&set, tried[best])], games * 2 / 5 / 2);
        let (mut check, mut won, mut error) = (vec![], 0.0, 0.0);
        for part in [1, 2] {
            check.extend(play_blocks(&homes, &pair, &[0, 1], 2, &mons[1], part * third, r.next()));
            let mut by = std::collections::HashMap::<usize, (f64, f64)>::new();
            for b in &check { let e = by.entry(b.foe).or_default(); e.0 += (b.wins[0] - b.wins[1]) as f64; e.1 += 1.0; }
            let n = check.len() as f64;
            won = by.values().map(|x| x.0).sum::<f64>() / n;
            error = by.values().map(|x| (x.0 - won * x.1).powi(2)).sum::<f64>().sqrt() / n;
            if won + 0.5 * error < 0.0 { break; }
        }
        let text = |x: Spread| format!("{}:{}", dex().natures[x.nature as usize].name, x.sp.map(|v| v.to_string()).join("/"));
        println!("{}\t{}\t{}\t{guess:.4}\t{unsure:.4}\t{won:.4}\t{error:.4}\t{}\t{}", f[0], text(tried[0]), text(tried[best]), tried.len(), blocks.iter().map(|b| b.arms.len()).sum::<usize>() + 2 * check.len());
        let _ = stdout().flush();
    }
}
