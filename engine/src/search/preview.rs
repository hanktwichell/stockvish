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
    /// How often each was brought in the games a pair led, by pair: a lead mostly comes with the same back. Empty: the
    /// back two by `brought` alone.
    pub with: Vec<((u8, u8), [f32; 6])>,
}

/// How many games' weight the overall rates have beside those of the games with one lead pair (fitted walk-forward on
/// ladder previews, docs/ENGINE.md, Dec 25).
const WITH_BASE: f32 = 3.0;

impl PreviewHistory {
    /// The client's memory of this opponent's earlier previews (`oppPreview` in the state): {n, leads: [[i, j, count]...],
    /// brought: [6 counts], with: [[i, j, [6 counts]]...]}, by their preview indexes.
    pub fn from_json(h: &serde_json::Value) -> Option<PreviewHistory> {
        let mut out = PreviewHistory { n: h.get("n")?.as_f64()? as f32, ..Default::default() };
        let list = |k: &str| h.get(k).and_then(|x| x.as_array()).into_iter().flatten();
        let pair = |l: &serde_json::Value| Some((l.get(0)?.as_u64()? as u8, l.get(1)?.as_u64()? as u8)).filter(|&(i, j)| i < 6 && j < 6);
        for l in list("leads") {
            if let (Some(p), Some(c)) = (pair(l), l.get(2).and_then(|x| x.as_f64())) {
                out.leads.push((p, c as f32));
            }
        }
        for (i, c) in list("brought").enumerate().take(6) {
            out.brought[i] = c.as_f64().unwrap_or(0.0) as f32;
        }
        for l in list("with") {
            let mut had = [0.0; 6];
            for (i, c) in l.get(2).and_then(|x| x.as_array()).into_iter().flatten().enumerate().take(6) {
                had[i] = c.as_f64().unwrap_or(0.0) as f32;
            }
            if let Some(p) = pair(l) {
                out.with.push((p, had));
            }
        }
        Some(out)
    }

    /// The opponent's choices as the history predicts them: each option's lead pair by how often it led
    /// (+0.25 for a pair never seen), times the odds of its four being the ones brought.
    pub fn probs(&self, opts: &[TeamChoice]) -> Vec<f32> {
        let n = self.n.max(0.0);
        let rate = |i: u8| ((self.brought.get(i as usize).copied().unwrap_or(0.0) + 2.0 / 3.0) / (n + 1.0)).clamp(0.02, 0.98);
        let lead_w = |a: u8, b: u8| {
            let (x, y) = (a.min(b), a.max(b));
            0.25 + self.leads.iter().filter(|(p, _)| (p.0.min(p.1), p.0.max(p.1)) == (x, y)).map(|(_, c)| *c).sum::<f32>()
        };
        if !self.with.is_empty() {
            // the back two given the lead: the leads' chances stay as counted
            let key = |a: u8, b: u8| (a.min(b), a.max(b));
            let mut sums: std::collections::HashMap<(u8, u8), f32> = Default::default();
            let backs: Vec<f32> = opts
                .iter()
                .map(|t| {
                    let t = t.0;
                    let k = key(t[0], t[1]);
                    let led = self.leads.iter().filter(|(p, _)| key(p.0, p.1) == k).map(|(_, c)| *c).sum::<f32>();
                    let had = self.with.iter().find(|(p, _)| key(p.0, p.1) == k).map(|x| x.1).unwrap_or_default();
                    let mut w = 1.0;
                    for i in 0..6u8 {
                        let base = (self.brought[i as usize] + 2.0 / 3.0) / (n + 1.0);
                        let r = ((had[i as usize] + WITH_BASE * base) / (led + WITH_BASE)).clamp(0.02, 0.98);
                        w *= if t.contains(&i) { r } else { 1.0 - r };
                    }
                    *sums.entry(k).or_default() += w;
                    w
                })
                .collect();
            let mut q: Vec<f32> = opts.iter().zip(&backs).map(|(t, w)| lead_w(t.0[0], t.0[1]) * w / sums[&key(t.0[0], t.0[1])]).collect();
            let z: f32 = q.iter().sum();
            q.iter_mut().for_each(|x| *x /= z);
            return q;
        }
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

thread_local! {
    /// How our own earlier plans did against this opponent with these two teams (the client's per-opponent memory,
    /// `ownResults` in the state): each plan's `OwnResults::bonus` is added to its value.
    pub static OWN_RESULTS: std::cell::RefCell<Option<OwnResults>> = const { std::cell::RefCell::new(None) };
}

/// Our earlier games against this opponent with the same six on both sides, oldest first: (leads, the four or as many
/// as were seen, won 1 / lost 0), as our preview indexes. `hope`: standard deviations of what is still unknown about a
/// plan counted in its favour, so a plan never tried gets its turn against one known to be middling.
#[derive(Clone, Debug, Default)]
pub struct OwnResults {
    pub games: Vec<([u8; 2], Vec<u8>, f32)>,
    pub hope: f32,
}

impl OwnResults {
    // A regression over the results with these standard deviations: the pairing's own, what a lead pair and what the four
    // brought add to it beyond the evaluation, and one game's; and how much of a plan's part still holds a game later.
    // Fitted on 6,576 ladder games in 803 repeated pairings (docs/ENGINE.md, Dec 23).
    const PAIRING: f64 = 0.115;
    const LEAD: f64 = 0.122;
    const FOUR: f64 = 0.122;
    const GAME: f64 = 0.458;
    const KEEP: f64 = 0.97;
    const MEAN: f64 = 0.49;

    /// What the results say each plan is worth beyond its value; 0 for one like none played (or with no games).
    pub fn bonus(&self, opts: &[TeamChoice]) -> Vec<f32> {
        let n = self.games.len();
        if n == 0 {
            return vec![0.0; opts.len()];
        }
        let same = |a: &[u8], b: &[u8]| (a.contains(&b[0]) && a.contains(&b[1])) as u8 as f64;
        let share = |a: &[u8], b: &[u8]| a.iter().filter(|x| b.contains(x)).count() as f64 / 4.0;
        let like = |al: &[u8], af: &[u8], bl: &[u8], bf: &[u8]| Self::LEAD.powi(2) * same(al, bl) + Self::FOUR.powi(2) * share(af, bf);
        // K = L L', the games' covariance
        let mut l = vec![vec![0f64; n]; n];
        for i in 0..n {
            for j in 0..=i {
                let (a, b) = (&self.games[i], &self.games[j]);
                let mut k = Self::PAIRING.powi(2) + like(&a.0, &a.1, &b.0, &b.1) * Self::KEEP.powi((i - j) as i32);
                if i == j {
                    k += Self::GAME.powi(2);
                }
                let s: f64 = (0..j).map(|x| l[i][x] * l[j][x]).sum();
                l[i][j] = if i == j { (k - s).max(1e-9).sqrt() } else { (k - s) / l[j][j] };
            }
        }
        let solve = |v: &mut Vec<f64>| {
            for i in 0..n {
                let s: f64 = (0..i).map(|x| l[i][x] * v[x]).sum();
                v[i] = (v[i] - s) / l[i][i];
            }
        };
        let mut y: Vec<f64> = self.games.iter().map(|g| g.2 as f64 - Self::MEAN).collect();
        solve(&mut y);
        let whole = Self::LEAD.powi(2) + Self::FOUR.powi(2);
        opts.iter()
            .map(|t| {
                let mut k: Vec<f64> = self.games.iter().enumerate().map(|(j, g)| like(&t.0[..2], &t.0, &g.0, &g.1) * Self::KEEP.powi((n - j) as i32)).collect();
                solve(&mut k);
                let mean: f64 = k.iter().zip(&y).map(|(a, b)| a * b).sum();
                let left = (whole - k.iter().map(|x| x * x).sum::<f64>()).max(0.0).sqrt();
                (mean + self.hope as f64 * (left - whole.sqrt())) as f32
            })
            .collect()
    }
}

/// `OWN_RESULTS`' bonus for each of `mine`, if it is set, less their mean: how the plans compare, not how the pairing goes
/// (the preview's value stays the evaluation's).
pub fn own_bonus(mine: &[TeamChoice]) -> Option<Vec<f32>> {
    let mut b = OWN_RESULTS.with(|x| x.borrow().as_ref().filter(|o| !o.games.is_empty()).map(|o| o.bonus(mine)))?;
    let mean = b.iter().sum::<f32>() / b.len().max(1) as f32;
    b.iter_mut().for_each(|x| *x -= mean);
    Some(b)
}

thread_local! {
    /// The preview book's page for these two teams (the player's `book=`, `previewBook` in the state), if it has one: the
    /// pick is made from its plans, without a race.
    pub static BOOK: std::cell::RefCell<Vec<BookPlan>> = const { std::cell::RefCell::new(Vec::new()) };
}

/// A plan as `src/bin/previewbook.rs` tried it with the real search: the four, leads first, how often it won and in how many games.
#[derive(Clone, Copy, Debug)]
pub struct BookPlan {
    pub plan: TeamChoice,
    pub score: f64,
    pub games: f64,
}

/// What the book's plans are worth for us: its scores and what our own earlier games against this opponent say (`own_bonus`),
/// so a plan that keeps losing to them makes way for the next one. None without a page (or with one for other options).
pub fn book_pick(mine: &[TeamChoice]) -> Option<PreviewResult> {
    let book = BOOK.with(|x| x.borrow().clone());
    let mut at: Vec<(usize, BookPlan)> = book
        .iter()
        .filter_map(|p| Some((mine.iter().position(|m| m.0[..2].iter().all(|x| p.plan.0[..2].contains(x)) && m.0[2..].iter().all(|x| p.plan.0[2..].contains(x)))?, *p)))
        .collect();
    if at.is_empty() {
        return None;
    }
    // a plan dropped early did worse than the ones kept in the same games, whatever those scored in the games after
    at.sort_by(|a, b| b.1.games.total_cmp(&a.1.games));
    let mut floor = f64::MAX;
    for i in 0..at.len() {
        if i > 0 && at[i].1.games < at[i - 1].1.games {
            floor = at[..i].iter().map(|x| x.1.score).fold(f64::MAX, f64::min) - 0.01;
        }
        at[i].1.score = at[i].1.score.min(floor);
    }
    // a plan that never got as far as a search is below them all: only our own results with it can bring it up
    let mut rate = vec![at.iter().map(|x| x.1.score).fold(f64::MAX, f64::min) - 0.01; mine.len()];
    at.iter().for_each(|(i, p)| rate[*i] = p.score);
    if let Some(own) = own_bonus(mine) {
        rate.iter_mut().zip(own).for_each(|(r, o)| *r += o as f64);
    }
    let best = rate.iter().copied().fold(f64::MIN, f64::max);
    let mut policy: Vec<f32> = rate.iter().map(|r| ((r - best) / 0.01).exp() as f32).collect();
    let z: f32 = policy.iter().sum();
    policy.iter_mut().for_each(|p| *p /= z);
    Some(PreviewResult { options: mine.to_vec(), policy, value: best as f32, playouts: 0 })
}

thread_local! {
    /// The turn-1 look (`$VGC_PREVIEW_T1=W[:SHARE]`, the player's `t1=`): the last SHARE of the time (default 0.6)
    /// re-scores the pairings that matter with the turn's matrix game (`player::quick_value`), which knows Tailwind,
    /// Trick Room, Fake Out, Protect and redirection where the greedy playouts don't; a pairing's value is then W of
    /// it and the rest the playouts'. None: the environment's; 0 (the default there): off.
    pub static PREVIEW_T1: std::cell::Cell<Option<(f32, f32)>> = const { std::cell::Cell::new(None) };
}

pub fn parse_t1(s: &str) -> Option<(f32, f32)> {
    let mut it = s.split([':', '/']);
    let w: f32 = it.next()?.parse().ok()?;
    let share: f32 = it.next().map_or(Some(0.6), |x| x.parse().ok())?;
    Some((w.clamp(0.0, 1.0), share.clamp(0.05, 0.95)))
}

fn preview_t1() -> (f32, f32) {
    static ENV: std::sync::OnceLock<(f32, f32)> = std::sync::OnceLock::new();
    PREVIEW_T1.with(|c| c.get()).unwrap_or_else(|| {
        *ENV.get_or_init(|| std::env::var("VGC_PREVIEW_T1").ok().and_then(|v| parse_t1(&v)).unwrap_or((0.0, 0.6)))
    })
}

/// The pairings' values with the turn-1 looks taken so far: a scored one mixes its look with its playouts, another
/// moves by how far the looks moved its row and column (shrunk toward none). Without that the pairings nobody has
/// looked at keep the playouts' optimism and win for it.
fn blend_t1(play: &[f32], looks: &[f32], rows: usize, cols: usize, w: f32) -> Vec<f32> {
    let (mut r, mut c) = (vec![(0f32, 0f32); rows], vec![(0f32, 0f32); cols]);
    for (idx, &x) in looks.iter().enumerate().filter(|(_, x)| !x.is_nan()) {
        let d = x - play[idx];
        r[idx / cols].0 += d;
        r[idx / cols].1 += 1.0;
        c[idx % cols].0 += d;
        c[idx % cols].1 += 1.0;
    }
    (0..rows * cols)
        .map(|idx| {
            if !looks[idx].is_nan() {
                return w * looks[idx] + (1.0 - w) * play[idx];
            }
            let (a, b) = (r[idx / cols], c[idx % cols]);
            (play[idx] + w * 0.5 * (a.0 / (a.1 + 2.0) + b.0 / (b.1 + 2.0))).clamp(0.0, 1.0)
        })
        .collect()
}

/// `horizon`: turns a playout runs before the evaluation scores it (30: in effect to the end).
/// With `human` > 0, the opponent brings and leads as human players do (`human::HumanModel::preview_probs`) with that
/// probability, and plays its best otherwise (a restricted Nash response, as in the turn search).
pub fn preview_search(b: &Battle, side: usize, time_ms: u64, threads: usize, seed: u64, horizon: u16, human: f32) -> PreviewResult {
    preview_search_over(std::slice::from_ref(b), side, time_ms, threads, seed, horizon, human)
}

/// Whether the preview's settings make use of several boards (`preview_search_over`).
pub fn over_boards() -> bool {
    race_setting().turns > 0
}

/// `preview_search` where the opponent's sets are guesses: `boards` differ only in those, the likeliest first. The race
/// takes them in turn, game by game; the matrix reads the first.
pub fn preview_search_over(boards: &[Battle], side: usize, time_ms: u64, threads: usize, seed: u64, horizon: u16, human: f32) -> PreviewResult {
    let b = &boards[0];
    let t0 = Instant::now();
    let mine = preview_options(b.sides[side].n as usize);
    let theirs = preview_options(b.sides[1 - side].n as usize);
    let (rows, cols) = (mine.len(), theirs.len());
    if let Some(r) = book_pick(&mine) {
        return r;
    }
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
    let race = race_setting();
    if race.turns > 0 && !q_human.is_empty() && b.sides[side].n == 6 {
        return preview_race(boards, side, time_ms, threads, seed, &q_human, race);
    }
    let lam = if q_human.is_empty() { 0.0 } else { human.min(1.0) };
    let n = rows * cols;
    let mut sum = vec![0f64; n];
    let mut cnt = vec![0u32; n];
    let mut playouts = 0u64;
    let mut round = 0u64;
    let threads = threads.max(1);
    let mut sol = nash::Solution { row: vec![1.0 / rows as f32; rows], col: vec![1.0 / cols as f32; cols], value: 0.5 };
    let (t1w, t1share) = preview_t1();
    let play_ms = if t1w > 0.0 { (time_ms as f32 * (1.0 - t1share)) as u64 } else { time_ms };
    let own = own_bonus(&mine);
    // the opponent as the human model has it, with the prior's weight, and what our own results say of each plan
    let with_prior = |m: &mut Vec<f32>| {
        if lam > 0.0 {
            for i in 0..rows {
                let r = &mut m[i * cols..(i + 1) * cols];
                let v: f32 = r.iter().zip(&q_human).map(|(a, q)| a * q).sum();
                for x in r.iter_mut() {
                    *x = lam * v + (1.0 - lam) * *x;
                }
            }
        }
        if let Some(own) = &own {
            for (r, &o) in m.chunks_mut(cols).zip(own) {
                r.iter_mut().for_each(|x| *x += o);
            }
        }
    };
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
        with_prior(&mut m);
        sol = nash::solve(&m, rows, cols, 600);
        if t0.elapsed().as_millis() as u64 >= play_ms {
            break;
        }
    }
    if t1w > 0.0 {
        let play: Vec<f32> = (0..n).map(|i| if cnt[i] > 0 { (sum[i] / cnt[i] as f64) as f32 } else { 0.5 }).collect();
        let mut looks = vec![f32::NAN; n];
        // against leads this opponent has opened with before, turn 1 is played as it did then (`human::OPENINGS`), as
        // far as those games go: 0.9 n / (n + 1) of the time, its best otherwise
        let openings = super::human::OPENINGS.with(|o| o.borrow().clone()).filter(|o| o.0 == 1 - side && human > 0.0);
        let habit = |t: &Battle| -> Option<(f32, Vec<f32>)> {
            let (o, hm) = (openings.as_ref()?, super::human::model()?);
            let n = o.1.seen(t, 1 - side) as f32;
            (n > 0.0).then(|| (0.9 * n / (n + 1.0), hm.joint_probs(t, 1 - side, &super::reduced_candidates(t, 1 - side))))
        };
        let mut round = 0u64;
        // at least two rounds, however short the time
        while round < 2 || (t0.elapsed().as_millis() as u64) < time_ms {
            let mut pri: Vec<(f32, usize)> = (0..n)
                .filter(|&i| looks[i].is_nan())
                .map(|idx| {
                    let (i, j) = (idx / cols, idx % cols);
                    let cj = if lam > 0.0 { lam * q_human[j] + (1.0 - lam) * sol.col[j] } else { sol.col[j] };
                    ((sol.row[i] + 0.05 / rows as f32) * (cj + 0.05 / cols as f32), idx)
                })
                .collect();
            if pri.is_empty() {
                break;
            }
            let k = (threads * 8).min(pri.len());
            pri.select_nth_unstable_by(k - 1, |a, b| b.0.partial_cmp(&a.0).unwrap());
            let work: Vec<usize> = pri[..k].iter().map(|x| x.1).collect();
            let look = |ti: usize, w: &[usize]| -> Vec<(usize, f32)> {
                let mut rng = Xoshiro::new(seed ^ 0x71 ^ (round << 20) ^ ((ti as u64 + 1) << 44));
                w.iter()
                    .map(|&idx| {
                        let (i, j) = (idx / cols, idx % cols);
                        let picks = if side == 0 { [mine[i], theirs[j]] } else { [theirs[j], mine[i]] };
                        let mut t = *b;
                        t.team_preview(&mut Ctx::new(&mut rng), picks);
                        let h = habit(&t);
                        (idx, super::player::quick_value_with(&t, side, 1, &mut rng, h.as_ref().map(|h| (h.0, &h.1[..]))))
                    })
                    .collect()
            };
            let res: Vec<(usize, f32)> = if threads <= 1 {
                look(0, &work)
            } else {
                std::thread::scope(|s| {
                    let hs: Vec<_> = work
                        .chunks(k.div_ceil(threads))
                        .enumerate()
                        .map(|(ti, w)| {
                            let (look, op, who) = (&look, openings.clone(), super::human::who());
                            s.spawn(move || {
                                super::human::put_who(who);
                                super::human::OPENINGS.with(|o| *o.borrow_mut() = op);
                                look(ti, w)
                            })
                        })
                        .collect();
                    hs.into_iter().flat_map(|h| h.join().unwrap()).collect()
                })
            };
            for (idx, v) in res {
                looks[idx] = v;
            }
            round += 1;
            let mut m = blend_t1(&play, &looks, rows, cols, t1w);
            with_prior(&mut m);
            sol = nash::solve(&m, rows, cols, 600);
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
            let st = crate::team::calc_stats_at(sp, &m.sp, &crate::dex::dex().natures[m.nature as usize], m.level);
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

/// The plans Dragonite would pick between at preview for side 0 of `b`, and their shares: its race (`rc=6`, or `PREVIEW_RACE`'s) for `ms` on one thread against what
/// `hist` and the human model expect of the other side. For the tools that play many games between the same teams (`own=MS`).
pub fn own_plans(b: &Battle, ms: u64, seed: u64, hist: Option<&PreviewHistory>, human2: Option<&'static super::human::HumanModel>) -> Vec<(TeamChoice, f32)> {
    let race = PREVIEW_RACE.with(|c| c.get());
    PREVIEW_RACE.with(|c| c.set(race.or(parse_race("6"))));
    let two = RACE_HUMAN2.with(|c| c.replace(human2));
    let old = OPP_PREVIEW_HISTORY.with(|x| x.replace(hist.cloned()));
    let r = preview_search(b, 0, ms, 1, seed, 3, 0.9);
    OPP_PREVIEW_HISTORY.with(|x| x.replace(old));
    RACE_HUMAN2.with(|c| c.set(two));
    PREVIEW_RACE.with(|c| c.set(race));
    r.options.iter().zip(&r.policy).filter(|x| *x.1 >= 0.02).map(|(t, p)| (*t, *p)).collect()
}

/// One of `own_plans`' plans, by their shares.
pub fn draw_plan(plans: &[(TeamChoice, f32)], rng: &mut dyn Rng) -> TeamChoice {
    let mut x = rng.random(1 << 24) as f32 / (1 << 24) as f32 * plans.iter().map(|p| p.1).sum::<f32>();
    plans.iter().find(|p| { x -= p.1; x < 0.0 }).unwrap_or(&plans[0]).0
}

/// One gauntlet team's previews as FILE has them.
pub struct Seen {
    pub games: f64,
    pub hist: PreviewHistory,
}

/// Reads those: `{"games": N, "leads": {"A+B": times}, "seen": {"A": times}}`, species names of `team`.
pub fn seen(v: &serde_json::Value, name: &str, team: &[crate::team::PokemonSet]) -> Seen {
    let id = |s: &str| s.chars().filter(|c| c.is_alphanumeric()).collect::<String>().to_lowercase();
    let ids: Vec<String> = team.iter().map(|s| id(&crate::dex::dex().sp(s.species).name)).collect();
    let at = |s: &str| {
        let x = id(s);
        let hit = ids.iter().position(|y| *y == x).or_else(|| ids.iter().position(|y| y.starts_with(&x) || x.starts_with(y.as_str())));
        hit.unwrap_or_else(|| panic!("{name}: {s} isn't in the team")) as u8
    };
    let mut h = PreviewHistory::default();
    for (k, n) in v["leads"].as_object().into_iter().flatten() {
        let (a, b) = k.split_once('+').unwrap_or_else(|| panic!("{name}: lead pair {k}"));
        let n = n.as_f64().unwrap_or(0.0) as f32;
        h.leads.push(((at(a), at(b)), n));
        h.n += n;
    }
    for (k, n) in v["seen"].as_object().into_iter().flatten() {
        h.brought[at(k) as usize] = n.as_f64().unwrap_or(0.0) as f32;
    }
    Seen { games: v["games"].as_f64().unwrap_or(h.n as f64), hist: h }
}

/// A pick drawn from those previews and the human model's.
pub fn real_pick(b: &Battle, side: usize, h: &PreviewHistory, rng: &mut Xoshiro) -> TeamChoice {
    let opts = preview_options(b.sides[side].n as usize);
    let mut q = h.probs(&opts);
    if let Some(hm) = super::human::model() {
        let m = hm.preview_probs(b, side, &opts);
        let w = h.n / (h.n + 3.0);
        if m.len() == q.len() {
            q.iter_mut().zip(&m).for_each(|(a, b)| *a = w * *a + (1.0 - w) * b);
        }
    }
    let mut r = rng.random(1 << 24) as f32 / (1 << 24) as f32 * q.iter().sum::<f32>();
    for (o, p) in opts.iter().zip(&q) {
        if r < *p {
            return *o;
        }
        r -= p;
    }
    opts[opts.len() - 1]
}

#[cfg(test)]
mod history_tests {
    use super::*;

    #[test]
    fn history_favours_the_leads_and_picks_seen() {
        // 4 games: led 0+1 every time, brought 0, 1, 2, 3 every time
        let h = PreviewHistory { n: 4.0, leads: vec![((0, 1), 4.0)], brought: [4.0, 4.0, 4.0, 4.0, 0.0, 0.0], ..Default::default() };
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

    #[test]
    fn a_lead_brings_its_own_back() {
        // two plans, as often: 0+1 with 2 and 3, 4+5 with 0 and 2
        let v = serde_json::json!({"n": 20.0, "leads": [[0, 1, 10.0], [4, 5, 10.0]], "brought": [20.0, 10.0, 20.0, 10.0, 10.0, 10.0],
            "with": [[0, 1, [10.0, 10.0, 10.0, 10.0, 0.0, 0.0]], [5, 4, [10.0, 0.0, 10.0, 0.0, 10.0, 10.0]]]});
        let h = PreviewHistory::from_json(&v).unwrap();
        let old = PreviewHistory { with: vec![], ..h.clone() };
        let opts = preview_options(6);
        let sum = |h: &PreviewHistory, l: [u8; 2], back: Option<[u8; 2]>| -> f32 {
            let q = h.probs(&opts);
            assert!((q.iter().sum::<f32>() - 1.0).abs() < 1e-4);
            opts.iter().zip(&q).filter(|(t, _)| l.contains(&t.0[0]) && l.contains(&t.0[1]) && back.map_or(true, |b| b.contains(&t.0[2]) && b.contains(&t.0[3]))).map(|x| x.1).sum()
        };
        // each lead as likely as it was seen, and its back much likelier than by the overall rates
        assert!((sum(&h, [0, 1], None) - 10.25 / 23.75).abs() < 1e-3);
        assert!(sum(&h, [0, 1], Some([2, 3])) / sum(&h, [0, 1], None) > 0.6);
        assert!(sum(&old, [0, 1], Some([2, 3])) / sum(&old, [0, 1], None) < 0.5);
        assert!(sum(&h, [4, 5], Some([0, 2])) / sum(&h, [4, 5], None) > 0.6);
    }
}

#[cfg(test)]
mod own_tests {
    use super::*;

    #[test]
    fn a_plan_that_keeps_losing_is_worth_less() {
        let opts = preview_options(6);
        let at = |l: [u8; 2], b: [u8; 2]| opts.iter().position(|t| t.0 == [l[0], l[1], b[0], b[1]]).unwrap();
        let game = |l: [u8; 2], b: [u8; 2], won: f32| (l, vec![l[0], l[1], b[0], b[1]], won);
        assert!(OwnResults::default().bonus(&opts).iter().all(|&x| x == 0.0));
        // 0+1 lost six in a row, 2+3 won three of three
        let mut games: Vec<_> = (0..6).map(|_| game([1, 0], [2, 3], 0.0)).collect();
        games.extend((0..3).map(|_| game([2, 3], [4, 5], 1.0)));
        let b = OwnResults { games: games.clone(), hope: 0.0 }.bonus(&opts);
        let (lost, won, other) = (b[at([0, 1], [2, 3])], b[at([2, 3], [4, 5])], b[at([0, 4], [1, 5])]);
        assert!(lost < -0.05 && lost > -0.3, "{lost}");
        assert!(won > 0.03 && won < 0.3 && lost < other && other < won, "{lost} {other} {won}");
        // hope counts against what is known, never for more than nothing is
        let h = OwnResults { games, hope: 0.5 }.bonus(&opts);
        assert!(h.iter().zip(&b).all(|(h, b)| h <= b) && b[at([0, 1], [2, 3])] - h[at([0, 1], [2, 3])] > b[at([0, 4], [1, 5])] - h[at([0, 4], [1, 5])]);
    }
}

#[cfg(test)]
mod t1_tests {
    use super::*;

    #[test]
    fn the_book_is_followed_until_its_plan_keeps_losing() {
        let opts = preview_options(6);
        assert!(book_pick(&opts).is_none());
        let page = |p: [u8; 4], score, games| BookPlan { plan: TeamChoice(p), score, games };
        // the best by its score alone was tried too little to lead; the options' own order of a pair doesn't matter
        BOOK.with(|x| *x.borrow_mut() = vec![page([5, 2, 4, 3], 0.80, 240.0), page([0, 3, 1, 5], 0.78, 240.0), page([1, 2, 0, 3], 0.82, 16.0)]);
        let best = || {
            let r = book_pick(&opts).unwrap();
            let i = (0..opts.len()).max_by(|&a, &b| r.policy[a].partial_cmp(&r.policy[b]).unwrap()).unwrap();
            let mut p = r.options[i].0;
            p[..2].sort();
            p[2..].sort();
            p
        };
        assert_eq!(best(), [2, 5, 3, 4]);
        let games = |won: f32| (0..6).map(|_| ([2u8, 5u8], vec![2, 5, 3, 4], won)).collect::<Vec<_>>();
        OWN_RESULTS.with(|x| *x.borrow_mut() = Some(OwnResults { games: games(1.0), hope: 0.3 }));
        assert_eq!(best(), [2, 5, 3, 4]);
        OWN_RESULTS.with(|x| *x.borrow_mut() = Some(OwnResults { games: games(0.0), hope: 0.3 }));
        assert_eq!(best(), [0, 3, 1, 5]);
        // one the book never got to, that keeps winning
        let new = (0..8).map(|_| ([2u8, 3u8], vec![2, 3, 0, 1], 1.0)).chain((0..4).map(|_| ([2u8, 5u8], vec![2, 5, 3, 4], 0.0)));
        OWN_RESULTS.with(|x| *x.borrow_mut() = Some(OwnResults { games: new.collect(), hope: 0.3 }));
        assert_eq!(best(), [2, 3, 0, 1]);
        OWN_RESULTS.with(|x| *x.borrow_mut() = None);
        BOOK.with(|x| x.borrow_mut().clear());
    }

    #[test]
    fn looks_move_their_row_and_column() {
        assert_eq!(parse_t1("0.5/0.6"), Some((0.5, 0.6)));
        assert_eq!(parse_t1("0.8"), Some((0.8, 0.6)));
        let play = [0.6f32; 9];
        let mut looks = [f32::NAN; 9];
        // none taken: the playouts as they are
        assert_eq!(blend_t1(&play, &looks, 3, 3, 0.5), play.to_vec());
        looks[0] = 0.0;
        let m = blend_t1(&play, &looks, 3, 3, 0.5);
        assert!((m[0] - 0.3).abs() < 1e-6);
        // its row and column fall with it, less than it does; the rest stay
        assert!(m[1] < 0.6 && m[1] > m[0] && m[3] < 0.6 && m[4] == 0.6);
    }
}

thread_local! {
    /// The race (`$VGC_PREVIEW_RACE=TURNS[/PLAYER[/LOOK]]`, the player's `rc=`): `preview_race` instead of the matrix,
    /// its games TURNS long before the evaluation scores them, played by PLAYER (`human`, the default, or `greedy`).
    /// LOOK: that share of the time compares the race's eight best by the turn-1 look (`PREVIEW_T1`), 0 by default.
    /// None: the environment's; 0 turns (the default there): off.
    pub static PREVIEW_RACE: std::cell::Cell<Option<Race>> = const { std::cell::Cell::new(None) };
    /// A second human model (`$VGC_RACE_HUMAN2=FILE`, the player's `rh=FILE`): every other set of the race's games is
    /// played by it, so the race doesn't pick what one model gets wrong. None: the environment's.
    pub static RACE_HUMAN2: std::cell::Cell<Option<&'static super::human::HumanModel>> = const { std::cell::Cell::new(None) };
    /// The network's look (`$VGC_PREVIEW_LOOK=W/FILE`, the player's `lk=W/FILE`): in the race, share W of a game's value is what
    /// Salamence's network (`salnet`) makes of its first position, the rest how it went. None: the environment's; weight 0: off.
    pub static PREVIEW_LOOK: std::cell::Cell<Option<Look>> = const { std::cell::Cell::new(None) };
}

#[derive(Copy, Clone)]
pub struct Look {
    pub weight: f32,
    pub net: &'static super::salnet::net::Net,
}

/// `W/FILE`, as in `0.45/data/candidates/salamence_net.bin`.
pub fn parse_look(s: &str) -> Option<Look> {
    let (w, f) = s.split_once('/')?;
    let weight: f32 = w.parse().ok()?;
    Some(Look { weight: weight.clamp(0.0, 1.0), net: super::salnet::load(f).ok()? })
}

fn preview_look() -> Option<Look> {
    static ENV: std::sync::OnceLock<Option<Look>> = std::sync::OnceLock::new();
    PREVIEW_LOOK.with(|c| c.get()).or_else(|| *ENV.get_or_init(|| std::env::var("VGC_PREVIEW_LOOK").ok().map(|v| parse_look(&v).expect("$VGC_PREVIEW_LOOK=W/FILE")))).filter(|l| l.weight > 0.0)
}

#[derive(Copy, Clone, Debug, PartialEq)]
pub struct Race {
    pub turns: u16,
    pub human: bool,
    pub look: f32,
}

pub fn parse_race(s: &str) -> Option<Race> {
    let mut it = s.split('/');
    let turns = it.next()?.parse().ok()?;
    let human = it.next() != Some("greedy");
    let look: f32 = it.next().map_or(Some(0.0), |x| x.parse().ok())?;
    Some(Race { turns, human, look: look.clamp(0.0, 0.95) })
}

fn race_setting() -> Race {
    static ENV: std::sync::OnceLock<Race> = std::sync::OnceLock::new();
    PREVIEW_RACE.with(|c| c.get()).unwrap_or_else(|| {
        *ENV.get_or_init(|| std::env::var("VGC_PREVIEW_RACE").ok().and_then(|v| parse_race(&v)).unwrap_or(Race { turns: 0, human: true, look: 0.0 }))
    })
}

fn race_human2() -> Option<&'static super::human::HumanModel> {
    static ENV: std::sync::OnceLock<Option<&'static super::human::HumanModel>> = std::sync::OnceLock::new();
    RACE_HUMAN2.with(|c| c.get()).or_else(|| {
        *ENV.get_or_init(|| std::env::var("VGC_RACE_HUMAN2").ok().map(|f| super::human::load_model(&f).expect("$VGC_RACE_HUMAN2")))
    })
}

/// One game of the race; `side`'s result (the evaluation's when it stops before the end). The dice and both players' draws come from `seed` alone.
pub fn race_game(b: &Battle, side: usize, mine: TeamChoice, theirs: TeamChoice, seed: u64, race: Race) -> f32 {
    race_game_look(b, side, mine, theirs, seed, race, None)
}

/// `race_game`, with the network's look at its first position mixed in.
fn race_game_look(b: &Battle, side: usize, mine: TeamChoice, theirs: TeamChoice, seed: u64, race: Race, look: Option<Look>) -> f32 {
    let mut rng = Xoshiro::new(seed);
    let mix = super::salnet::mix().map(|m| (m.preview, m.net));
    let mut p = super::player::HumanPlayer::pair(seed, mix);
    let mut g = [1u64, 2].map(|k| GreedyPlayer { rng: Xoshiro::new(seed ^ k << 40) });
    let mut cx = Ctx::new(&mut rng);
    let mut t = *b;
    t.team_preview(&mut cx, if side == 0 { [mine, theirs] } else { [theirs, mine] });
    let seen = look.filter(|_| !t.ended && t.request == RequestKind::Move).map(|l| (l.weight, super::salnet::value(l.net, &t)));
    let mut steps = 0;
    while !t.ended && t.turn <= race.turns && steps < 200 {
        steps += 1;
        let c = if race.human { super::player::HumanPlayer::both(&mut p, &t) } else { [g[0].choose(&t, 0), g[1].choose(&t, 1)] };
        t.choose(&mut cx, c);
    }
    let v = match (t.ended, t.winner) {
        (true, Some(w)) => (w == 0) as u8 as f32,
        (true, None) => 0.5,
        _ => super::eval::evaluate(&t),
    };
    let v = seen.map_or(v, |(w, z)| w * z + (1.0 - w) * v);
    if side == 0 { v } else { 1.0 - v }
}

/// What each Pokémon adds as a lead and from the back, fitted over all plans, and each plan's rate pulled toward
/// that by `prior` games' worth (the app's preview does the same).
fn smooth(opts: &[TeamChoice], sum: &[f64], cnt: &[u32], prior: f64) -> Vec<f64> {
    let mean = sum.iter().sum::<f64>() / cnt.iter().sum::<u32>().max(1) as f64;
    let parts: Vec<[usize; 4]> = opts.iter().map(|t| [t.0[0] as usize, t.0[1] as usize, 6 + t.0[2] as usize, 6 + t.0[3] as usize]).collect();
    let mut w = [0f64; 12];
    for _ in 0..60 {
        for j in 0..12 {
            let (mut a, mut b) = (0.0, 4.0);
            for (i, x) in parts.iter().enumerate().filter(|(i, x)| cnt[*i] > 0 && x.contains(&j)) {
                let others: f64 = x.iter().filter(|&&k| k != j).map(|&k| w[k]).sum();
                a += sum[i] - cnt[i] as f64 * (mean + others);
                b += cnt[i] as f64;
            }
            w[j] = a / b;
        }
    }
    parts.iter().enumerate().map(|(i, x)| (sum[i] + prior * (mean + x.iter().map(|&k| w[k]).sum::<f64>())) / (cnt[i] as f64 + prior)).collect()
}

/// Our plans raced against each other: every plan still in plays the same games (the same opposing plan, drawn from
/// `theirs_q`, the same guess at their sets, and the same dice), and the better ones play on (all, then 40, 16 and 6 of them, a quarter of the time
/// each).
fn preview_race(boards: &[Battle], side: usize, time_ms: u64, threads: usize, seed: u64, theirs_q: &[f32], race: Race) -> PreviewResult {
    let b = &boards[0];
    let t0 = Instant::now();
    let mine = preview_options(b.sides[side].n as usize);
    let theirs = preview_options(b.sides[1 - side].n as usize);
    let own = own_bonus(&mine);
    let (mut sum, mut cnt) = (vec![0f64; mine.len()], vec![0u32; mine.len()]);
    let mut alive: Vec<usize> = (0..mine.len()).collect();
    let mut rate = vec![0.5f64; mine.len()];
    let (mut games, mut col) = (0u64, 0u64);
    let threads = threads.max(1);
    let race_ms = (time_ms as f32 * (1.0 - race.look)) as u64;
    // the opposing plans, spread over the draws as their chances are (a low-discrepancy sequence)
    let tot: f32 = theirs_q.iter().sum();
    let start = Xoshiro::new(seed).next_u64() as f64 / u64::MAX as f64;
    let draw = |k: u64| {
        let mut r = ((start + k as f64 * 0.618_033_988_749_894_9).fract() as f32) * tot;
        for (j, &q) in theirs_q.iter().enumerate() {
            if r < q {
                return theirs[j];
            }
            r -= q;
        }
        theirs[theirs.len() - 1]
    };
    let (first, second, seen, mix) = (super::human::model(), race_human2(), preview_look(), super::salnet::mix());
    for (stage, keep) in [usize::MAX, 40, 16, 6].into_iter().enumerate() {
        if stage > 0 {
            alive.sort_by(|&x, &y| rate[y].partial_cmp(&rate[x]).unwrap());
            alive.truncate(keep);
        }
        let end = race_ms * (stage as u64 + 1) / 4;
        loop {
            let play = |k: u64| -> Vec<f32> {
                let (them, sd) = (draw(k), seed ^ (k + 1).wrapping_mul(0x9E37_79B9_7F4A_7C15));
                let was = super::human::MODEL_OVERRIDE.with(|c| c.replace(if k % 2 == 1 && second.is_some() { second } else { first }));
                // (these may be other threads)
                let had = super::salnet::MIX.with(|c| c.replace(mix));
                let r = alive.iter().map(|&i| race_game_look(&boards[(k / 2) as usize % boards.len()], side, mine[i], them, sd, race, seen)).collect();
                super::human::MODEL_OVERRIDE.with(|c| c.set(was));
                super::salnet::MIX.with(|c| c.set(had));
                r
            };
            let res: Vec<Vec<f32>> = if threads == 1 {
                vec![play(col)]
            } else {
                std::thread::scope(|s| {
                    let hs: Vec<_> = (0..threads as u64).map(|t| { let (play, who) = (&play, super::human::who()); s.spawn(move || { super::human::put_who(who); play(col + t) }) }).collect();
                    hs.into_iter().map(|h| h.join().unwrap()).collect()
                })
            };
            col += res.len() as u64;
            for r in &res {
                for (&i, &v) in alive.iter().zip(r) {
                    sum[i] += v as f64;
                    cnt[i] += 1;
                    games += 1;
                }
            }
            if t0.elapsed().as_millis() as u64 >= end {
                break;
            }
        }
        rate = smooth(&mine, &sum, &cnt, 24.0);
        if let Some(own) = &own {
            rate.iter_mut().zip(own).for_each(|(r, &o)| *r += o as f64);
        }
    }
    if race.look > 0.0 {
        // the eight best over the same opposing plans by the turn-1 look, 0.6 of it and 0.4 of the race
        alive = (0..mine.len()).collect();
        alive.sort_by(|&x, &y| rate[y].partial_cmp(&rate[x]).unwrap());
        alive.truncate(8);
        let look = |k: u64| -> Vec<f32> {
            let (them, sd) = (draw(k), seed ^ 0x71 ^ (k + 1).wrapping_mul(0x9E37_79B9_7F4A_7C15));
            alive
                .iter()
                .map(|&i| {
                    let mut rng = Xoshiro::new(sd);
                    let mut t = boards[k as usize % boards.len()];
                    t.team_preview(&mut Ctx::new(&mut rng), if side == 0 { [mine[i], them] } else { [them, mine[i]] });
                    super::player::quick_value_with(&t, side, 1, &mut rng, None)
                })
                .collect()
        };
        let (mut tot, mut k) = (vec![0f64; alive.len()], 0u64);
        while k == 0 || (t0.elapsed().as_millis() as u64) < time_ms {
            let res: Vec<Vec<f32>> = if threads == 1 {
                vec![look(k)]
            } else {
                std::thread::scope(|s| {
                    let hs: Vec<_> = (0..threads as u64).map(|t| { let (look, who) = (&look, super::human::who()); s.spawn(move || { super::human::put_who(who); look(k + t) }) }).collect();
                    hs.into_iter().map(|h| h.join().unwrap()).collect()
                })
            };
            k += res.len() as u64;
            res.iter().for_each(|r| tot.iter_mut().zip(r).for_each(|(a, &x)| *a += x as f64));
        }
        for (&i, t) in alive.iter().zip(&tot) {
            let own = own.as_ref().map_or(0.0, |o| o[i] as f64);
            rate[i] = 0.4 * (rate[i] - own) + 0.6 * t / k as f64 + own;
        }
        if std::env::var_os("VGC_RACE_DEBUG").is_some() {
            eprintln!("race: {games} games, {k} opposing plans looked at");
        }
    }
    // the mix: nearly all on the best, some on those within its noise
    let best = alive.iter().map(|&i| rate[i]).fold(f64::MIN, f64::max);
    let mut policy = vec![0f32; mine.len()];
    for &i in &alive {
        policy[i] = ((rate[i] - best) / 0.01).exp() as f32;
    }
    let z: f32 = policy.iter().sum();
    policy.iter_mut().for_each(|p| *p /= z);
    PreviewResult { options: mine, policy, value: best as f32, playouts: games }
}

#[cfg(test)]
mod look_tests {
    use super::*;

    #[test]
    fn the_look_is_mixed_into_the_race() {
        let at = |f: &str| format!("{}/{f}", env!("CARGO_MANIFEST_DIR"));
        let t = crate::team::parse_team_file(&std::fs::read_to_string(at("data/teams_dragonite_members.txt")).unwrap()).unwrap();
        let b = Battle::new([&t[0].1, &t[1].1]);
        let (p, q, race) = (TeamChoice([0, 1, 2, 3]), TeamChoice([2, 4, 5, 0]), parse_race("2").unwrap());
        let look = |w: f32| parse_look(&format!("{w}/{}", at("data/candidates/salamence_net.bin"))).unwrap();
        for side in 0..2 {
            let g = |l: Option<Look>| race_game_look(&b, side, p, q, 11, race, l);
            let (none, all, half) = (race_game(&b, side, p, q, 11, race), g(Some(look(1.0))), g(Some(look(0.5))));
            assert_eq!(none, g(Some(look(0.0))));
            assert!((half - 0.5 * (none + all)).abs() < 1e-5, "{none} {all} {half}");
        }
        assert!(parse_look("0.45").is_none() && parse_look("0.45/no-such-file").is_none());
    }
}
