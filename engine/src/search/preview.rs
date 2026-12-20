//! Team preview as a matrix game: every way to bring 4 of 6 with a lead pair (90 options a side) against every
//! option of the opponent, each pair scored by fast playouts (greedy against greedy), solved for a Nash mix.

use super::nash;
use super::player::{GreedyPlayer, Player};
use crate::rng::{Rng, Xoshiro};
use crate::sim::choice::TeamChoice;
use crate::sim::Ctx;
use crate::state::*;
use crate::dex::{ATK, DEF, HP, SPA, SPD, SPE};
use crate::clock::Instant;

/// All (lead pair, back pair) choices for a team of `n`.
pub fn preview_options(n: usize) -> Vec<TeamChoice> {
    let n = n as u8;
    if n <= 4 {
        // everyone comes; only the leads differ
        let mut out = vec![];
        for a in 0..n {
            for b in a + 1..n {
                let rest: Vec<u8> = (0..n).filter(|&x| x != a && x != b).collect();
                let mut t = [a, b, 0, 0];
                for (i, &r) in rest.iter().enumerate().take(2) {
                    t[2 + i] = r;
                }
                out.push(TeamChoice(t));
            }
        }
        return out;
    }
    let mut out = vec![];
    for a in 0..n {
        for b in a + 1..n {
            for c in 0..n {
                for d in c + 1..n {
                    if [a, b].contains(&c) || [a, b].contains(&d) {
                        continue;
                    }
                    out.push(TeamChoice([a, b, c, d]));
                }
            }
        }
    }
    out
}

/// One playout from team preview to the end; side 0's result (1 win, 0 loss, 0.5 tie).
pub fn playout(b: &Battle, picks: [TeamChoice; 2], rng: &mut Xoshiro, max_turns: u16) -> f32 {
    let mut t = *b;
    let mut p0 = GreedyPlayer { rng: Xoshiro::new(rng.next_u64()) };
    let mut p1 = GreedyPlayer { rng: Xoshiro::new(rng.next_u64()) };
    let mut cx = Ctx::new(rng);
    t.team_preview(&mut cx, picks);
    let mut steps = 0;
    while !t.ended && t.turn <= max_turns && steps < 200 {
        steps += 1;
        let c0 = p0.choose(&t, 0);
        let c1 = p1.choose(&t, 1);
        t.choose(&mut cx, [c0, c1]);
    }
    if t.ended {
        return match t.winner {
            Some(0) => 1.0,
            Some(_) => 0.0,
            None => 0.5,
        };
    }
    super::eval::evaluate(&t)
}

pub struct PreviewResult {
    pub options: Vec<TeamChoice>,
    pub policy: Vec<f32>,
    pub value: f32,
    pub playouts: u64,
}

impl PreviewResult {
    pub fn pick(&self, rng: &mut dyn Rng) -> TeamChoice {
        let tot: f32 = self.policy.iter().filter(|&&p| p >= 0.02).sum();
        let mut r = rng.random(1 << 24) as f32 / (1 << 24) as f32 * tot;
        for (o, &p) in self.options.iter().zip(&self.policy) {
            if p < 0.02 {
                continue;
            }
            if r < p {
                return *o;
            }
            r -= p;
        }
        self.options[0]
    }
}

thread_local! {
    // What this opponent did at earlier team previews with this team (the client's per-opponent memory): their
    // games, and how often each pair of preview indexes led and each index was brought. `preview_search` mixes the
    // distribution it implies into its model of the opponent's choice, by n / (n + 3).
    pub static OPP_PREVIEW_HISTORY: std::cell::RefCell<Option<PreviewHistory>> = const { std::cell::RefCell::new(None) };
}

#[derive(Clone, Debug, Default)]
pub struct PreviewHistory {
    pub n: f32,
    pub leads: Vec<((u8, u8), f32)>,
    pub brought: [f32; 6],
}

impl PreviewHistory {
    /// The opponent's choices as the history predicts them: each option's lead pair by how often it led
    /// (+0.25 for a pair never seen), times the odds of its four being the ones brought.
    pub fn probs(&self, opts: &[TeamChoice]) -> Vec<f32> {
        let n = self.n.max(0.0);
        let rate = |i: u8| ((self.brought.get(i as usize).copied().unwrap_or(0.0) + 2.0 / 3.0) / (n + 1.0)).clamp(0.02, 0.98);
        let lead_w = |a: u8, b: u8| {
            let (x, y) = (a.min(b), a.max(b));
            0.25 + self.leads.iter().filter(|(p, _)| (p.0.min(p.1), p.0.max(p.1)) == (x, y)).map(|(_, c)| *c).sum::<f32>()
        };
        let mut q: Vec<f32> = opts
            .iter()
            .map(|t| {
                let t = t.0;
                let mut w = lead_w(t[0], t[1]);
                for i in 0..6u8 {
                    w *= if t.contains(&i) { rate(i) } else { 1.0 - rate(i) };
                }
                w
            })
            .collect();
        let z: f32 = q.iter().sum();
        if z > 0.0 {
            q.iter_mut().for_each(|x| *x /= z);
        }
        q
    }
}

/// `horizon`: turns a playout runs before the evaluation scores it (30: in effect to the end).
/// With `human` > 0, the opponent brings and leads as human players do (`human::HumanModel::preview_probs`) with that
/// probability, and plays its best otherwise (a restricted Nash response, as in the turn search).
pub fn preview_search(b: &Battle, side: usize, time_ms: u64, threads: usize, seed: u64, horizon: u16, human: f32) -> PreviewResult {
    let t0 = Instant::now();
    let mine = preview_options(b.sides[side].n as usize);
    let theirs = preview_options(b.sides[1 - side].n as usize);
    let (rows, cols) = (mine.len(), theirs.len());
    let mut q_human: Vec<f32> = match super::human::model() {
        Some(hm) if human > 0.0 => hm.preview_probs_search(b, 1 - side, &theirs),
        _ => vec![],
    };
    if let Some(h) = OPP_PREVIEW_HISTORY.with(|x| x.borrow().clone()) {
        if h.n > 0.0 && b.sides[1 - side].n == 6 && human > 0.0 {
            let qh = h.probs(&theirs);
            let w = h.n / (h.n + 3.0);
            q_human = if q_human.len() == qh.len() {
                q_human.iter().zip(&qh).map(|(a, c)| (1.0 - w) * a + w * c).collect()
            } else {
                qh
            };
        }
    }
    let lam = if q_human.is_empty() { 0.0 } else { human.min(1.0) };
    let n = rows * cols;
    let mut sum = vec![0f64; n];
    let mut cnt = vec![0u32; n];
    let mut playouts = 0u64;
    let mut round = 0u64;
    let threads = threads.max(1);
    let mut sol = nash::Solution { row: vec![1.0 / rows as f32; rows], col: vec![1.0 / cols as f32; cols], value: 0.5 };
    loop {
        // the first rounds cover every pair; later ones follow the equilibrium
        let work: Vec<usize> = if (round as usize) < 1 {
            (0..n).collect()
        } else {
            let mut pri: Vec<(f32, usize)> = (0..n)
                .map(|idx| {
                    let (i, j) = (idx / cols, idx % cols);
                    let cj = if lam > 0.0 { lam * q_human[j] + (1.0 - lam) * sol.col[j] } else { sol.col[j] };
                    let w = (sol.row[i] + 0.1 / rows as f32) * (cj + 0.1 / cols as f32);
                    (w / (cnt[idx] as f32 + 1.0).sqrt(), idx)
                })
                .collect();
            let k = (n / 8).max(64).min(n);
            pri.select_nth_unstable_by(k - 1, |a, b| b.0.partial_cmp(&a.0).unwrap());
            pri[..k].iter().map(|x| x.1).collect()
        };
        let chunk = work.len().div_ceil(threads);
        let one = |ti: usize, w: &[usize]| -> Vec<(usize, f32)> {
            let mut rng = Xoshiro::new(seed ^ (round << 20) ^ ((ti as u64 + 1) << 44));
            w.iter()
                .map(|&idx| {
                    let (i, j) = (idx / cols, idx % cols);
                    let picks = if side == 0 { [mine[i], theirs[j]] } else { [theirs[j], mine[i]] };
                    let v = playout(b, picks, &mut rng, horizon);
                    (idx, if side == 0 { v } else { 1.0 - v })
                })
                .collect()
        };
        let res: Vec<(usize, f32)> = if threads <= 1 { one(0, &work) } else { std::thread::scope(|s| {
            let hs: Vec<_> = work
                .chunks(chunk.max(1))
                .enumerate()
                .map(|(ti, w)| {
                    let mine = &mine;
                    let theirs = &theirs;
                    s.spawn(move || {
                        let mut rng = Xoshiro::new(seed ^ (round << 20) ^ ((ti as u64 + 1) << 44));
                        w.iter()
                            .map(|&idx| {
                                let (i, j) = (idx / cols, idx % cols);
                                let picks = if side == 0 { [mine[i], theirs[j]] } else { [theirs[j], mine[i]] };
                                let v = playout(b, picks, &mut rng, horizon);
                                (idx, if side == 0 { v } else { 1.0 - v })
                            })
                            .collect::<Vec<_>>()
                    })
                })
                .collect();
            hs.into_iter().flat_map(|h| h.join().unwrap()).collect()
        }) };
        for (idx, v) in res {
            sum[idx] += v as f64;
            cnt[idx] += 1;
        }
        playouts += work.len() as u64;
        round += 1;
        let mut m: Vec<f32> = (0..n).map(|i| if cnt[i] > 0 { (sum[i] / cnt[i] as f64) as f32 } else { 0.5 }).collect();
        if lam > 0.0 {
            for i in 0..rows {
                let r = &mut m[i * cols..(i + 1) * cols];
                let v: f32 = r.iter().zip(&q_human).map(|(a, q)| a * q).sum();
                for x in r.iter_mut() {
                    *x = lam * v + (1.0 - lam) * *x;
                }
            }
        }
        sol = nash::solve(&m, rows, cols, 600);
        if t0.elapsed().as_millis() as u64 >= time_ms {
            break;
        }
    }
    PreviewResult { options: mine, policy: sol.row, value: sol.value, playouts }
}

/// Each of `side`'s Pokémon against each of the opponent's, one on one: (best damage fraction dealt (a KO counts
/// extra), best taken, faster). Mega Evolutions count when the Pokémon holds its stone.
pub fn matchups(b: &Battle, side: usize) -> Vec<Vec<(f32, f32, bool)>> {
    let (n0, n1) = (b.sides[side].n as usize, b.sides[1 - side].n as usize);
    let me = Pos::new(side, 0);
    let foe = Pos::new(1 - side, 0);
    let mut out = vec![vec![(0f32, 0f32, false); n1]; n0];
    let mega = |m: &mut Mon| {
        if let Some(s) = m.can_mega {
            let sp = crate::dex::dex().sp(s);
            let st = crate::team::calc_stats(sp, &m.sp, &crate::dex::dex().natures[m.nature as usize]);
            m.stats = [m.stats[HP], st[ATK], st[DEF], st[SPA], st[SPD], st[SPE]];
            m.species = s;
            m.types = sp.types;
            if let Some(&a) = sp.abilities.first() {
                m.ability = a;
            }
        }
    };
    for i in 0..n0 {
        for j in 0..n1 {
            let mut t = *b;
            for s in 0..2 {
                t.sides[s].active = [NONE, NONE];
            }
            t.sides[side].active[0] = i as u8;
            t.sides[1 - side].active[0] = j as u8;
            t.sides[side].mons[i].active = true;
            t.sides[1 - side].mons[j].active = true;
            mega(&mut t.sides[side].mons[i]);
            mega(&mut t.sides[1 - side].mons[j]);
            let best = |t: &Battle, a: Pos, d: Pos| {
                let m = t.m(a);
                (0..m.nmoves as usize)
                    .map(|k| m.moves[k])
                    .filter(|&mv| !crate::dex::dex().mv(mv).is_status())
                    .map(|mv| super::player::damage_frac(t, a, mv, d))
                    .fold(0f32, f32::max)
            };
            let dealt = best(&t, me, foe);
            let taken = best(&t, foe, me);
            let faster = t.m(me).stats[SPE] > t.m(foe).stats[SPE];
            out[i][j] = (dealt, taken, faster);
        }
    }
    out
}

/// A quick team preview: each Pokémon scored by its one-on-one matchups against the opponent's whole team; the best
/// four come, the best two lead.
pub fn heuristic_preview(b: &Battle, side: usize, rng: &mut Xoshiro) -> TeamChoice {
    let mu = matchups(b, side);
    let n = mu.len();
    let mut score: Vec<(f32, u8)> = (0..n)
        .map(|i| {
            let s: f32 = mu[i].iter().map(|&(d, t, f)| d - t + if f { 0.15 } else { 0.0 }).sum();
            (s + rng.random(1000) as f32 * 1e-5, i as u8)
        })
        .collect();
    score.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap());
    let mut pick = [0u8; 4];
    for k in 0..4.min(n) {
        pick[k] = score[k].1;
    }
    for k in n..4 {
        pick[k] = k as u8;
    }
    TeamChoice(pick)
}

#[cfg(test)]
mod history_tests {
    use super::*;

    #[test]
    fn history_favours_the_leads_and_picks_seen() {
        // 4 games: led 0+1 every time, brought 0, 1, 2, 3 every time
        let h = PreviewHistory { n: 4.0, leads: vec![((0, 1), 4.0)], brought: [4.0, 4.0, 4.0, 4.0, 0.0, 0.0] };
        let opts = preview_options(6);
        let q = h.probs(&opts);
        let (best, _) = q.iter().enumerate().max_by(|a, b| a.1.partial_cmp(b.1).unwrap()).unwrap();
        let t = opts[best].0;
        assert!((t[0], t[1]) == (0, 1) || (t[0], t[1]) == (1, 0));
        let mut back = [t[2], t[3]];
        back.sort();
        assert_eq!(back, [2, 3]);
        assert!((q.iter().sum::<f32>() - 1.0).abs() < 1e-4);
        assert!(q[best] > 0.2, "{}", q[best]);
    }
}
