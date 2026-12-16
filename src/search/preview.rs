//! Team preview as a matrix game: every way to bring 4 of 6 with a lead pair (90 options a side) against every
//! option of the opponent, each pair scored by fast playouts (greedy against greedy), solved for a Nash mix.

use super::nash;
use super::player::{GreedyPlayer, Player};
use crate::rng::{Rng, Xoshiro};
use crate::sim::choice::TeamChoice;
use crate::sim::Ctx;
use crate::state::*;
use std::time::Instant;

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

pub fn preview_search(b: &Battle, side: usize, time_ms: u64, threads: usize, seed: u64) -> PreviewResult {
    let t0 = Instant::now();
    let mine = preview_options(b.sides[side].n as usize);
    let theirs = preview_options(b.sides[1 - side].n as usize);
    let (rows, cols) = (mine.len(), theirs.len());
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
                    let w = (sol.row[i] + 0.1 / rows as f32) * (sol.col[j] + 0.1 / cols as f32);
                    (w / (cnt[idx] as f32 + 1.0).sqrt(), idx)
                })
                .collect();
            let k = (n / 8).max(64).min(n);
            pri.select_nth_unstable_by(k - 1, |a, b| b.0.partial_cmp(&a.0).unwrap());
            pri[..k].iter().map(|x| x.1).collect()
        };
        let chunk = work.len().div_ceil(threads);
        let res: Vec<(usize, f32)> = std::thread::scope(|s| {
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
                                let v = playout(b, picks, &mut rng, 30);
                                (idx, if side == 0 { v } else { 1.0 - v })
                            })
                            .collect::<Vec<_>>()
                    })
                })
                .collect();
            hs.into_iter().flat_map(|h| h.join().unwrap()).collect()
        });
        for (idx, v) in res {
            sum[idx] += v as f64;
            cnt[idx] += 1;
        }
        playouts += work.len() as u64;
        round += 1;
        let m: Vec<f32> = (0..n).map(|i| if cnt[i] > 0 { (sum[i] / cnt[i] as f64) as f32 } else { 0.5 }).collect();
        sol = nash::solve(&m, rows, cols, 600);
        if t0.elapsed().as_millis() as u64 >= time_ms {
            break;
        }
    }
    PreviewResult { options: mine, policy: sol.row, value: sol.value, playouts }
}
