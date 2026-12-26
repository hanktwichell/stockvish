//! Dragonite tunes a team's stat points and natures by playing: `spreadtune TEAMS FIELD [team=N] [stages=human/human:400000:6:0.2,lite/human+lite:70000:4:1] [block=8]
//! [threads=4] [seed=1] [leads=FILE] [share=0.5] [lock=I,J] [check=FIELD2] [cplay=lite/human+lite] [cgames=20000] [out=FILE] [log=FILE] [new=FILE]`.
//!
//! Every game gives each of our Pokémon one of its candidate spreads. Games come in blocks of `block` that share the opponent (a team
//! of FIELD), both sides' previews and the dice's seed, and differ only in our spreads, so that comparing within a block takes the matchup
//! out. A stage is
//! OURS/THEIRS:GAMES:ROUNDS:WEIGHT, THEIRS one of the players named, a block. First come many quick games of the model of people's play
//! (`human`, 2,000 a second) on both sides, which count little; then fewer in Dragonite's own style (`lite`, one turn deep), against
//! people and against itself, as most of our ladder opponents are bots.
//!
//! What the games say is read by one Bayesian regression over all six at once: a spread's worth is what its features are worth *to this
//! Pokémon on this team* (how much of the field it moves before, alone and in Tailwind; how hard it hits, how often that takes one
//! or two hits; the same for what it takes) plus a remainder of its own. Spreads are then dealt by Thompson sampling: each block draws a
//! set of worths from what is known and plays the best spread under it, so games go to the spreads that may be best. After each round
//! new candidates come from the whole grid of spreads: the best under drawn worths of the features.
//!
//! The spread with the highest expected worth is taken where it beats the original by a clear margin, else the original stays. Then
//! the whole new team meets the original in new games (`check`, against another field), which is the only number to trust: the search's own
//! estimate is of what it picked because it looked good.
//!
//! `leads=FILE`, as in teameval: how field teams really preview; those teams are met in proportion to their games and make up `share` of all.
//! `what=members`: which Pokémon are on the team; see `members` (keys pool, race, final, rounds, least, items).
//!
//! `what=sets`: items and moves instead of spreads. The candidates of a member are its set with another item people give the species (one no
//! teammate has) or with one move changed for another they use (`min=0.04`: by at least this share), then its best changes put together.
//! Its spread stays, there are no features, and a worth may differ from the original's by `rest=0.02` (one standard deviation).
//!
//! `own=MS` (default 400; 0: our four are drawn from the human preview model, as everything tuned before Dec 26): our side previews as Dragonite
//! does on the ladder, its race of our plans against what they are likely to bring, MS milliseconds once per team and opponent; every game
//! between them then draws from that. `rh=FILE`: the race's second human model. In `what=members`' first, quick stages it is off.
//!
//! `lock`: members (0-5) to leave alone. `sure=X` (default 0): how many standard errors a member's best must be ahead by to be taken. `log`: the
//! games, a line each, with every candidate. `new=FILE`: no search, only the check, for the first team of FILE.
use std::collections::HashMap;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use vgc::dex::*;
use vgc::rng::{FixedRng, Rng, Xoshiro};
use vgc::search::player::from_spec;
use vgc::search::preview::{parse_race, preview_search, real_pick, seen, Seen, OPP_PREVIEW_HISTORY, PREVIEW_RACE, RACE_HUMAN2};
use vgc::sim::choice::TeamChoice;
use vgc::sim::damage::ActiveMove;
use vgc::sim::Ctx;
use vgc::state::*;
use vgc::team::{calc_stats, parse_team_file, to_paste, PokemonSet};

const F: usize = 8;
/// How much the worth of each feature may differ from 0 (one standard deviation, in win chance for going from 0 to 1), and of a
/// spread's own remainder.
const PRIOR: [f64; F] = [0.17, 0.11, 0.21, 0.14, 0.14, 0.21, 0.14, 0.14];
const REST: f64 = 0.006;
static REST_SD: std::sync::OnceLock<f64> = std::sync::OnceLock::new();

#[derive(Clone)]
struct Arm {
    sp: [u8; 6],
    nat: usize,
    f: [f64; F],
    item: ItemId,
    moves: Vec<MoveId>,
}

impl Arm {
    fn put(&self, s: &mut PokemonSet) {
        (s.sp, s.nature, s.item, s.moves) = (self.sp, self.nat, self.item, self.moves.clone());
    }
}

/// One Pokémon of the field facing the member, tabled by the member's stat values.
struct Threat {
    hp: f32,
    dout: Vec<f32>,
    dphys: Vec<f32>,
    dspec: Vec<f32>,
    their_spe: u32,
    our_spe: Vec<u32>,
}

struct Member {
    base: SpeciesId,
    forme: SpeciesId,
    item: ItemId,
    moves: Vec<MoveId>,
    att: usize,
    natures: Vec<usize>,
    threats: Vec<Threat>,
    arms: Vec<Arm>,
    locked: bool,
}

fn best_damage(b: &Battle, from: Pos, to: Pos, cat: Option<Category>) -> f32 {
    let mut best = 0;
    let m = b.m(from);
    for &mid in &m.moves[..m.nmoves as usize] {
        let md = dex().mv(mid);
        if md.category == Category::Status || cat.is_some_and(|c| c != md.category) {
            continue;
        }
        let mut c = *b;
        let mut r = FixedRng { f: 0.5 };
        if let Some(x) = c.get_damage(&mut Ctx::new(&mut r), from, to, &ActiveMove::new(mid)) {
            best = best.max(x.damage);
        }
    }
    best as f32
}

/// The chance that `hits` hits of about `d` (the middle roll of 85-100%) take `hp`.
fn ko(d: f32, hp: f32, hits: f32) -> f32 {
    if d <= 0.0 {
        return 0.0;
    }
    ((d * hits * 1.081 - hp) / (d * hits * 0.162)).clamp(0.0, 1.0)
}

fn member(team: &[PokemonSet], mi: usize, field: &[(String, Vec<PokemonSet>)], pick: &dyn Fn(&mut Xoshiro) -> usize, n: usize, rng: &mut Xoshiro) -> Member {
    let d = dex();
    let me = &team[mi];
    let (mut ph, mut sc) = (0, 0);
    for &m in &me.moves {
        match d.mv(m).category {
            Category::Physical => ph += 1,
            Category::Special => sc += 1,
            Category::Status => {}
        }
    }
    let own = d.natures[me.nature].plus;
    let att = if ph > sc || ph == sc && own != Some(SPA) { ATK } else { SPA };
    let other = ATK + SPA - att;
    let mut natures = vec![me.nature];
    for (n, x) in d.natures.iter().enumerate() {
        // raise something useful, lower the attack no move uses; with both kinds of attack, a defence
        let minus_ok = if ph > 0 && sc > 0 { x.minus == Some(DEF) || x.minus == Some(SPD) } else { x.minus == Some(other) };
        // a slow set for Trick Room gives up Speed instead
        let slow = d.natures[me.nature].minus == Some(SPE) && x.minus == Some(SPE);
        if x.plus.is_some() && x.plus != Some(other) && (minus_ok || slow) && !natures.contains(&n) {
            natures.push(n);
        }
    }
    let partner = usize::from(mi == 0);
    let ours: Vec<usize> = (0..team.len()).filter(|&x| x != mi && x != partner).collect();
    let mut threats = vec![];
    let mut forme = me.species;
    let mut tries = 0;
    while threats.len() < n && tries < 20 * n {
        tries += 1;
        let t = &field[pick(rng)].1;
        let k = rng.random(t.len() as u32) as usize;
        let k2 = (k + 1) % t.len();
        let rest: Vec<usize> = (0..t.len()).filter(|&x| x != k && x != k2).collect();
        let mut b = Battle::new([team, &t[..]]);
        let mut r = FixedRng { f: 0.5 };
        let mut cx = Ctx::new(&mut r);
        b.team_preview(&mut cx, [TeamChoice([mi as u8, partner as u8, ours[0] as u8, ours[1] as u8]), TeamChoice([k as u8, k2 as u8, rest[0] as u8, rest[1] as u8])]);
        let (us, them) = (Pos::new(0, 0), Pos::new(1, 0));
        if !b.is_active_alive(us) || !b.is_active_alive(them) {
            continue;
        }
        for p in [us, them] {
            if b.m(p).can_mega.is_some() {
                b.mega_evolve(&mut cx, p);
            }
        }
        forme = b.m(us).species;
        let base = d.sp(forme).base;
        let range = |i: usize| ((base[i] as usize + 20) * 90 / 100)..=((base[i] as usize + 52) * 110 / 100);
        let table = |i: usize, f: &dyn Fn(&Battle) -> f32| {
            let mut v = vec![0f32; 420];
            for x in range(i) {
                let mut c = b;
                c.mm(us).stats[i] = x as u16;
                v[x] = f(&c);
            }
            v
        };
        let dout = table(att, &|c| best_damage(c, us, them, None));
        let dphys = table(DEF, &|c| best_damage(c, them, us, Some(Category::Physical)));
        let dspec = table(SPD, &|c| best_damage(c, them, us, Some(Category::Special)));
        let our_spe = table(SPE, &|c| c.speed(us) as f32).iter().map(|&x| x as u32).collect();
        threats.push(Threat { hp: b.m(them).hp as f32, dout, dphys, dspec, their_spe: b.speed(them), our_spe });
    }
    Member { base: me.species, forme, item: me.item, moves: me.moves.clone(), att, natures, threats, arms: vec![], locked: false }
}

impl Member {
    fn features(&self, sp: &[u8; 6], nat: usize) -> [f64; F] {
        let d = dex();
        let st = calc_stats(d.sp(self.forme), sp, &d.natures[nat]);
        let hp = calc_stats(d.sp(self.base), sp, &d.natures[nat])[HP] as f32;
        let mut f = [0f32; F];
        for t in &self.threats {
            let (o, i) = (t.dout[st[self.att] as usize], t.dphys[st[DEF] as usize].max(t.dspec[st[SPD] as usize]));
            let s = t.our_spe[st[SPE] as usize];
            let first = |a: u32, b: u32| if a > b { 1.0 } else if a == b { 0.5 } else { 0.0 };
            f[0] += first(s, t.their_spe);
            f[1] += first(2 * s, t.their_spe);
            f[2] += (o / t.hp).min(1.0);
            f[3] += ko(o, t.hp, 1.0);
            f[4] += ko(o, t.hp, 2.0);
            f[5] -= (i / hp).min(1.0);
            f[6] -= ko(i, hp, 1.0);
            f[7] -= ko(i, hp, 2.0);
        }
        f.map(|x| (x / self.threats.len() as f32) as f64)
    }

    fn add(&mut self, sp: [u8; 6], nat: usize) -> bool {
        let same = |a: &Arm| a.nat == nat && a.sp == sp;
        if self.arms.iter().any(same) {
            return false;
        }
        let f = self.features(&sp, nat);
        self.arms.push(Arm { sp, nat, f, item: self.item, moves: self.moves.clone() });
        true
    }

    /// The original with another item and moves (`what=sets`).
    fn add_set(&mut self, item: ItemId, moves: Vec<MoveId>) -> bool {
        let same = |a: &Arm| a.item == item && moves.iter().all(|m| a.moves.contains(m));
        if self.arms.iter().any(same) || self.arms.len() >= 250 {
            return false;
        }
        let (sp, nat) = (self.arms[0].sp, self.arms[0].nat);
        self.arms.push(Arm { sp, nat, f: [0.0; F], item, moves });
        true
    }

    /// Every spread of the grid (all 66 points, 32 a stat at most, nothing in the unused attack) with its features.
    fn grid(&self) -> Vec<Arm> {
        const LV: [u8; 10] = [0, 2, 6, 10, 14, 18, 22, 26, 30, 32];
        let mut out = vec![];
        for &nat in &self.natures {
            for &a in &LV {
                for &s in &LV {
                    for &df in &LV {
                        for &sd in &LV {
                            let used = a + s + df + sd;
                            if used > 66 || used < 34 {
                                continue;
                            }
                            let mut sp = [0u8; 6];
                            (sp[HP], sp[self.att], sp[DEF], sp[SPD], sp[SPE]) = (66 - used, a, df, sd, s);
                            out.push((sp, nat));
                        }
                    }
                }
            }
        }
        out.into_iter().map(|(sp, nat)| Arm { sp, nat, f: self.features(&sp, nat), item: self.item, moves: self.moves.clone() }).collect()
    }
}

/// In-place Cholesky factor (lower) of a positive definite matrix.
fn cholesky(a: &mut [f64], n: usize) {
    for j in 0..n {
        for k in 0..j {
            let x = a[j * n + k];
            for i in j..n {
                a[i * n + j] -= a[i * n + k] * x;
            }
        }
        let p = a[j * n + j].max(1e-12).sqrt();
        for i in j..n {
            a[i * n + j] /= p;
        }
    }
}

/// What the games so far say: the mean of every weight (each member's F features, then each member's arms' remainders), and the factor of
/// the precision to draw from it.
struct Post {
    n: usize,
    mean: Vec<f64>,
    l: Vec<f64>,
    at: Vec<usize>,
}

struct Game {
    block: u32,
    y: f32,
    arms: [u8; 6],
    /// the members who came
    came: u8,
    stage: u8,
}

fn fit(ms: &[Member], games: &[Game], weights: &[f64]) -> Post {
    let nf = ms.len() * F;
    let mut at = vec![nf];
    for m in ms {
        at.push(at.last().unwrap() + m.arms.len());
    }
    let n = *at.last().unwrap();
    let na = n - nf;
    // over the arms: counts of games together and results, both less each block's means
    let (mut g, mut h) = (vec![0f64; na * na], vec![0f64; na]);
    // each stage's noise (within its blocks); a game counts as its stage's weight over that
    let ns = weights.len();
    let (mut s2, mut df) = (vec![0f64; ns], vec![0f64; ns]);
    for b in games.chunk_by(|a, b| a.block == b.block) {
        let mean = b.iter().map(|x| x.y as f64).sum::<f64>() / b.len() as f64;
        s2[b[0].stage as usize] += b.iter().map(|x| (x.y as f64 - mean).powi(2)).sum::<f64>();
        df[b[0].stage as usize] += b.len() as f64 - 1.0;
    }
    let prec: Vec<f64> = (0..ns).map(|s| weights[s] / (s2[s] / df[s].max(1.0)).max(1e-3)).collect();
    let mut i = 0;
    while i < games.len() {
        let mut j = i;
        while j < games.len() && games[j].block == games[i].block {
            j += 1;
        }
        let k = (j - i) as f64;
        let mean = games[i..j].iter().map(|x| x.y as f64).sum::<f64>() / k;
        let pr = prec[games[i].stage as usize];
        let mut tot: Vec<(usize, f64)> = vec![];
        for x in &games[i..j] {
            let ix: Vec<usize> = (0..ms.len()).filter(|&m| x.came >> m & 1 == 1).map(|m| at[m] - nf + x.arms[m] as usize).collect();
            let y = x.y as f64 - mean;
            for &a in &ix {
                h[a] += pr * y;
                match tot.iter_mut().find(|t| t.0 == a) {
                    Some(t) => t.1 += 1.0,
                    None => tot.push((a, 1.0)),
                }
                for &b in &ix {
                    g[a * na + b] += pr;
                }
            }
        }
        for &(a, x) in &tot {
            for &(b, y) in &tot {
                g[a * na + b] -= pr * x * y / k;
            }
        }
        i = j;
    }
    // the features are sums over the arms
    let feat = |w: usize, a: usize| -> f64 {
        let m = w / F;
        if a + nf >= at[m] && a + nf < at[m + 1] { ms[m].arms[a + nf - at[m]].f[w % F] } else { 0.0 }
    };
    let mut gf = vec![0f64; na * nf];
    for a in 0..na {
        for w in 0..nf {
            gf[a * nf + w] = (at[w / F] - nf..at[w / F + 1] - nf).map(|b| g[a * na + b] * feat(w, b)).sum();
        }
    }
    let mut p = vec![0f64; n * n];
    let mut r = vec![0f64; n];
    for w in 0..nf {
        let span = at[w / F] - nf..at[w / F + 1] - nf;
        r[w] = span.clone().map(|a| feat(w, a) * h[a]).sum::<f64>();
        for v in 0..nf {
            p[w * n + v] = span.clone().map(|a| feat(w, a) * gf[a * nf + v]).sum::<f64>();
        }
        p[w * n + w] += 1.0 / PRIOR[w % F].powi(2);
        for a in 0..na {
            p[(nf + a) * n + w] = gf[a * nf + w];
            p[w * n + nf + a] = gf[a * nf + w];
        }
    }
    for a in 0..na {
        r[nf + a] = h[a];
        for b in 0..na {
            p[(nf + a) * n + nf + b] = g[a * na + b];
        }
        p[(nf + a) * n + nf + a] += 1.0 / REST_SD.get().unwrap_or(&REST).powi(2);
    }
    cholesky(&mut p, n);
    let mut post = Post { n, mean: r, l: p, at };
    let mut x = std::mem::take(&mut post.mean);
    for i in 0..n {
        for k in 0..i {
            x[i] -= post.l[i * n + k] * x[k];
        }
        x[i] /= post.l[i * n + i];
    }
    post.back(&mut x);
    post.mean = x;
    post
}

impl Post {
    fn back(&self, x: &mut [f64]) {
        let n = self.n;
        for i in (0..n).rev() {
            x[i] /= self.l[i * n + i];
            for k in 0..i {
                x[k] -= self.l[i * n + k] * x[i];
            }
        }
    }
    fn draw(&self, rng: &mut Xoshiro) -> Vec<f64> {
        let u = |r: &mut Xoshiro| (r.random(1 << 24) as f64 + 0.5) / (1 << 24) as f64;
        let mut x: Vec<f64> = (0..self.n).map(|_| (-2.0 * u(rng).ln()).sqrt() * (std::f64::consts::TAU * u(rng)).cos()).collect();
        self.back(&mut x);
        x.iter().zip(&self.mean).map(|(a, b)| a + b).collect()
    }
    /// The worth of member m's arm a under the weights w.
    fn worth(&self, ms: &[Member], w: &[f64], m: usize, a: usize) -> f64 {
        (0..F).map(|k| w[m * F + k] * ms[m].arms[a].f[k]).sum::<f64>() + w[self.at[m] + a]
    }
}

fn score(b: &Battle) -> f32 {
    match b.winner {
        Some(0) => 1.0,
        Some(_) => 0.0,
        None => 0.5,
    }
}

struct Setup<'a> {
    field: &'a [(String, Vec<PokemonSet>)],
    real: Vec<Option<Seen>>,
    /// cumulative weights
    cum: Vec<f64>,
    pilot: String,
    /// one of these a block, at random
    opp: Vec<String>,
    /// Our own previews, `own` ms each, by team and opponent: the plans and their shares.
    own: u64,
    race_human2: Option<&'static vgc::search::human::HumanModel>,
    plans: Mutex<HashMap<(u64, usize), Plans>>,
}

type Plans = std::sync::Arc<Vec<(TeamChoice, f32)>>;

/// A number for a team: its sets and spreads.
fn team_key(team: &[PokemonSet]) -> u64 {
    use std::hash::{Hash, Hasher};
    let mut h = std::hash::DefaultHasher::new();
    to_paste(team).hash(&mut h);
    h.finish()
}

impl Setup<'_> {
    fn draw(&self, r: &mut Xoshiro) -> usize {
        let x = r.random(1 << 24) as f64 / (1 << 24) as f64 * self.cum.last().unwrap();
        self.cum.partition_point(|&c| c <= x).min(self.cum.len() - 1)
    }
    fn foe(&self, seed: u64) -> &str {
        &self.opp[(seed >> 20) as usize % self.opp.len()]
    }
    /// Dragonite's preview with `team` against field team `o`, kept once made.
    fn plans(&self, team: &[PokemonSet], o: usize, b: &Battle) -> Plans {
        let key = (team_key(team), o);
        if let Some(x) = self.plans.lock().unwrap().get(&key) {
            return x.clone();
        }
        PREVIEW_RACE.with(|c| c.set(parse_race("6")));
        RACE_HUMAN2.with(|c| c.set(self.race_human2));
        OPP_PREVIEW_HISTORY.with(|x| *x.borrow_mut() = self.real[o].as_ref().map(|h| h.hist.clone()));
        let r = preview_search(b, 0, self.own, 1, key.0 ^ o as u64, 3, 0.9);
        OPP_PREVIEW_HISTORY.with(|x| *x.borrow_mut() = None);
        let x: Plans = std::sync::Arc::new(r.options.iter().zip(&r.policy).filter(|x| *x.1 >= 0.02).map(|(t, p)| (*t, *p)).collect());
        self.plans.lock().unwrap().entry(key).or_insert(x).clone()
    }
    /// Both sides' picks against field team `o`, by the original team.
    fn picks(&self, team: &[PokemonSet], o: usize, seed: u64) -> [TeamChoice; 2] {
        let b = Battle::new([team, &self.field[o].1]);
        let ours = if self.own > 0 {
            let plans = self.plans(team, o, &b);
            let mut x = Xoshiro::new(seed ^ 0x55).random(1 << 24) as f32 / (1 << 24) as f32 * plans.iter().map(|p| p.1).sum::<f32>();
            plans.iter().find(|p| { x -= p.1; x < 0.0 }).unwrap_or(&plans[0]).0
        } else {
            from_spec(&self.pilot, seed ^ 0x55).team_preview(&b, 0)
        };
        let mut r = Xoshiro::new(seed ^ 0x1EAD);
        let theirs = match &self.real[o] {
            Some(h) => real_pick(&b, 1, &h.hist, &mut r),
            None => from_spec(self.foe(seed), seed ^ 0xAA).team_preview(&b, 1),
        };
        [ours, theirs]
    }
    fn play(&self, team: &[PokemonSet], o: usize, picks: [TeamChoice; 2], seed: u64) -> f32 {
        let mut b = Battle::new([team, &self.field[o].1]);
        let mut rng = Xoshiro::new(seed);
        let mut cx = Ctx::new(&mut rng);
        b.team_preview(&mut cx, picks);
        let (mut p, mut q) = (from_spec(&self.pilot, seed ^ 0x55), from_spec(self.foe(seed), seed ^ 0xAA));
        let mut steps = 0;
        while !b.ended && steps < 200 {
            steps += 1;
            let c = [p.choose(&b, 0), q.choose(&b, 1)];
            b.choose(&mut cx, c);
        }
        score(&b)
    }
}

fn setup<'a>(field: &'a [(String, Vec<PokemonSet>)], leads: &Option<serde_json::Value>, share: f64, pilot: &str, opp: &str, own: (u64, Option<&'static vgc::search::human::HumanModel>)) -> Setup<'a> {
    let real: Vec<Option<Seen>> = field.iter().map(|(n, t)| leads.as_ref().and_then(|v| v.get(n)).map(|v| seen(v, n, t))).collect();
    let met: f64 = real.iter().flatten().map(|r| r.games).sum();
    let rest = real.iter().filter(|r| r.is_none()).count() as f64;
    let share = if met == 0.0 { 0.0 } else if rest == 0.0 { 1.0 } else { share };
    let mut c = 0.0;
    let cum = real
        .iter()
        .map(|r| {
            c += match r {
                Some(r) => share * r.games / met,
                None => (1.0 - share) / rest,
            };
            c
        })
        .collect();
    Setup { field, real, cum, pilot: pilot.into(), opp: opp.split('+').map(String::from).collect(), own: own.0, race_human2: own.1, plans: Default::default() }
}

/// `n` games of `team` on opponents and seeds `from..`, each side picking its four for these very teams. The same numbers mean the
/// same opponents and dice, so two teams' games can be compared one by one.
fn games(su: &Setup, teams: &[Vec<PokemonSet>], from: u64, n: usize, seed0: u64, threads: usize) -> (Vec<Vec<f32>>, Vec<usize>) {
    let foes: Vec<(usize, u64)> = (0..n as u64)
        .map(|k| {
            let mut r = Xoshiro::new(seed0 ^ (from + k + 1).wrapping_mul(0xA076_1D64_78BD_642F));
            (su.draw(&mut r), r.next_u64())
        })
        .collect();
    let next = AtomicUsize::new(0);
    let out = Mutex::new(vec![vec![0f32; n]; teams.len()]);
    std::thread::scope(|s| {
        for _ in 0..threads {
            s.spawn(|| loop {
                // a few games of one team at a time
                let x = next.fetch_add(1, Ordering::SeqCst);
                let (t, k) = (x % teams.len(), x / teams.len() * 16);
                if k >= n {
                    break;
                }
                let r: Vec<f32> = foes[k..(k + 16).min(n)].iter().map(|&(o, seed)| su.play(&teams[t], o, su.picks(&teams[t], o, seed), seed)).collect();
                out.lock().unwrap()[t][k..k + r.len()].copy_from_slice(&r);
            });
        }
    });
    (out.into_inner().unwrap(), foes.iter().map(|x| x.0).collect())
}

/// Mean and standard error of one team's games less another's, the same opponents and dice.
fn ahead(a: &[f32], b: &[f32]) -> (f64, f64) {
    let n = a.len() as f64;
    let mu = a.iter().zip(b).map(|(x, y)| (x - y) as f64).sum::<f64>() / n;
    let var = a.iter().zip(b).map(|(x, y)| ((x - y) as f64 - mu).powi(2)).sum::<f64>() / n;
    (mu, (var / n).sqrt())
}

/// `what=members`: which Pokémon are on the team. Every common set of people's teams (`pool`) is tried in every place, the field shrinking
/// as the games grow, and the best is taken if it is ahead in games none of the others were judged by. Then again from the new team.
fn members(team: &[PokemonSet], pool: &[(String, Vec<PokemonSet>)], su: &mut Setup, kv: &HashMap<String, String>, seed: u64, threads: usize) -> Vec<PokemonSet> {
    let d = dex();
    let num = |k: &str, or: usize| -> usize { kv.get(k).map_or(or, |s| s.parse().unwrap()) };
    let base = |s: &PokemonSet| d.sp(s.species).num;
    let stone = |s: &PokemonSet| d.item(s.item).mega_stone.first().is_some();
    // a set is its item, ability and moves; the spread is the most common one it comes with
    let mut sets: HashMap<(i32, ItemId, Vec<MoveId>), Vec<&PokemonSet>> = HashMap::new();
    let mut seen: HashMap<i32, usize> = HashMap::new();
    for (_, t) in pool {
        for s in t {
            let mut m = s.moves.clone();
            m.sort();
            sets.entry((base(s), s.item, m)).or_default().push(s);
            *seen.entry(base(s)).or_default() += 1;
        }
    }
    // of each species met often enough, its commonest set with each of its two commonest items
    let mut items: HashMap<(i32, ItemId), usize> = HashMap::new();
    for ((n, i, _), v) in &sets {
        *items.entry((*n, *i)).or_default() += v.len();
    }
    let least = num("least", pool.len() / 100);
    let mut cands: Vec<PokemonSet> = vec![];
    let mut species: Vec<(i32, usize)> = seen.into_iter().filter(|x| x.1 >= least).collect();
    species.sort_by_key(|x| (std::cmp::Reverse(x.1), x.0));
    for (n, _) in species {
        let mut it: Vec<(ItemId, usize)> = items.iter().filter(|x| x.0 .0 == n).map(|x| (x.0 .1, *x.1)).collect();
        it.sort_by_key(|x| (std::cmp::Reverse(x.1), x.0));
        for (i, _) in it.into_iter().take(num("items", 2)) {
            let mut v: Vec<_> = sets.iter().filter(|x| x.0 .0 == n && x.0 .1 == i).collect();
            v.sort_by_key(|x| (std::cmp::Reverse(x.1.len()), x.0 .2.clone()));
            let v = v[0].1;
            let best = v.iter().max_by_key(|a| v.iter().filter(|b| b.sp == a.sp && b.nature == a.nature && b.ability == a.ability).count()).unwrap();
            cands.push((*best).clone());
        }
    }
    let locked: Vec<usize> = kv.get("lock").map(|s| s.split(',').map(|x| x.parse().unwrap()).collect()).unwrap_or_default();
    // PLAYERS:GAMES:KEPT, the last stage's games judging the best few by themselves
    let stages: Vec<(String, usize, usize)> = kv.get("race").map_or("human/human:256:120,lite/human+lite:320:40,lite/human+lite:960:12,lite/human+lite:3200:3", |s| s).split(',').map(|s| { let p: Vec<&str> = s.split(':').collect(); (p[0].into(), p[1].parse().unwrap(), p[2].parse().unwrap()) }).collect();
    let mut now = team.to_vec();
    let own = su.own;
    let mut from = 0u64;
    for round in 0..num("rounds", 4) {
        let mut arms: Vec<(usize, Vec<PokemonSet>)> = vec![];
        for m in (0..now.len()).filter(|m| !locked.contains(m)) {
            for c in &cands {
                if now.iter().enumerate().any(|(k, x)| base(x) == base(c) && (k != m || x.item == c.item)) || now.iter().enumerate().any(|(k, x)| k != m && x.item == c.item) {
                    continue;
                }
                let mut t = now.clone();
                t[m] = c.clone();
                if t.iter().filter(|x| stone(x)).count() <= 2 {
                    arms.push((m, t));
                }
            }
        }
        let t0 = std::time::Instant::now();
        println!("\nround {}: {} sets, {} teams one Pokémon away", round + 1, cands.len(), arms.len());
        // what an arm has shown so far with this kind of play
        let mut shown: Vec<(Vec<f32>, Vec<f32>)> = vec![(vec![], vec![]); arms.len()];
        let mut left: Vec<usize> = (0..arms.len()).collect();
        let mut before = String::new();
        for (play, n, keep) in &stages {
            let (a, b) = play.split_once('/').unwrap();
            su.pilot = a.into();
            // hundreds of teams: too many to preview each properly
            su.own = if a == "human" { 0 } else { own };
            su.opp = b.split('+').map(String::from).collect();
            if *play != before {
                shown.iter_mut().for_each(|x| *x = (vec![], vec![]));
                before = play.clone();
            }
            let mut ts: Vec<Vec<PokemonSet>> = left.iter().map(|&i| arms[i].1.clone()).collect();
            ts.push(now.clone());
            let (g, _) = games(su, &ts, from, *n, seed, threads);
            from += *n as u64;
            for (x, &i) in left.iter().enumerate() {
                shown[i].0.extend(&g[x]);
                shown[i].1.extend(&g[left.len()]);
            }
            let worth = |i: usize| ahead(&shown[i].0, &shown[i].1).0;
            left.sort_by(|&x, &y| worth(y).total_cmp(&worth(x)));
            left.truncate(*keep);
            let won = g[ts.len() - 1].iter().sum::<f32>() / *n as f32;
            println!("  {play}, {n} games a team: now {:.1}%; {:.0} s; ahead: {}", 100.0 * won, t0.elapsed().as_secs_f64(),
                left.iter().take(5).map(|&i| { let (mu, se) = ahead(&shown[i].0, &shown[i].1); let m = arms[i].0; format!("{} @ {} for {} {:+.1} ±{:.1}", d.sp(arms[i].1[m].species).name, d.item(arms[i].1[m].item).name, d.sp(now[m].species).name, 100.0 * mu, 196.0 * se) }).collect::<Vec<_>>().join("; "));
        }
        // the best few again, in new games only
        su.own = own;
        let mut ts: Vec<Vec<PokemonSet>> = left.iter().map(|&i| arms[i].1.clone()).collect();
        ts.push(now.clone());
        let n = num("final", 6000);
        let (g, _) = games(su, &ts, from, n, seed, threads);
        from += n as u64;
        let (x, (mu, se)) = (0..left.len()).map(|x| (x, ahead(&g[x], &g[left.len()]))).max_by(|a, b| a.1 .0.total_cmp(&b.1 .0)).unwrap();
        let (m, t) = &arms[left[x]];
        let ok = mu > 0.01 && mu > 1.96 * se;
        println!("  new games: {} @ {} for {}: {:+.2} ±{:.2} points; {}; {:.0} s", d.sp(t[*m].species).name, d.item(t[*m].item).name, d.sp(now[*m].species).name, 100.0 * mu, 196.0 * se, if ok { "taken" } else { "not enough, the team stays" }, t0.elapsed().as_secs_f64());
        if !ok {
            break;
        }
        now = t.clone();
    }
    now
}

fn show(m: &Member, sp: &[u8; 6], nat: usize) -> String {
    let names = ["HP", "Atk", "Def", "SpA", "SpD", "Spe"];
    let parts: Vec<String> = (0..6).filter(|&i| sp[i] > 0).map(|i| format!("{} {}", sp[i], names[i])).collect();
    let _ = m;
    format!("{} {}", dex().natures[nat].name, parts.join(" / "))
}

/// What an arm changes, in words.
fn show_arm(m: &Member, a: usize, sets: bool) -> String {
    let x = &m.arms[a];
    if !sets {
        return show(m, &x.sp, x.nat);
    }
    let d = dex();
    let names = |v: Vec<&MoveId>| v.iter().map(|&&i| d.mv(i).name.clone()).collect::<Vec<_>>().join(", ");
    let mut o = if a == 0 || x.item != m.item { format!("@ {} ", d.item(x.item).name) } else { String::new() };
    let (new, old): (Vec<_>, Vec<_>) = (x.moves.iter().filter(|i| !m.moves.contains(i)).collect(), m.moves.iter().filter(|i| !x.moves.contains(i)).collect());
    if a == 0 {
        o += &names(x.moves.iter().collect());
    } else if !new.is_empty() {
        o += &format!("{} for {}", names(new), names(old));
    }
    o
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let kv: HashMap<String, String> = args[1..].iter().filter_map(|a| a.split_once('=').map(|(k, v)| (k.to_string(), v.to_string()))).collect();
    let pos: Vec<&String> = args[1..].iter().filter(|a| !a.contains('=')).collect();
    if pos.len() < 2 {
        eprintln!("usage: spreadtune TEAMS FIELD [team=N] [stages=...] [block=8] [check=FIELD2] [cgames=20000] [out=FILE] ...");
        std::process::exit(2);
    }
    let get = |k: &str, d: &str| kv.get(k).cloned().unwrap_or_else(|| d.to_string());
    let num = |k: &str, d: usize| -> usize { kv.get(k).map_or(d, |s| s.parse().unwrap()) };
    let read = |f: &str| parse_team_file(&std::fs::read_to_string(f).unwrap()).unwrap();
    let teams = read(pos[0]);
    let field = read(pos[1]);
    let leads: Option<serde_json::Value> = kv.get("leads").map(|f| serde_json::from_str(&std::fs::read_to_string(f).unwrap()).unwrap());
    let (name, team) = &teams[num("team", 0)];
    let (block, threads) = (num("block", 8), num("threads", 4));
    let stages: Vec<(String, String, usize, usize, f64)> = get("stages", "human/human:400000:6:0.2,lite/human+lite:70000:4:1")
        .split(',')
        .map(|s| {
            let p: Vec<&str> = s.split(':').collect();
            let (a, b) = p[0].split_once('/').unwrap();
            (a.into(), b.into(), p[1].parse().unwrap(), p[2].parse().unwrap(), p[3].parse().unwrap())
        })
        .collect();
    let weights: Vec<f64> = stages.iter().map(|s| s.4).collect();
    let share: f64 = get("share", "0.5").parse().unwrap();
    let seed0 = num("seed", 1) as u64;
    let own = (num("own", 400) as u64, kv.get("rh").map(|f| vgc::search::human::load_model(f).expect("rh= file")));
    let mut su = setup(&field, &leads, share, "human", "human", own);
    let locked: Vec<usize> = kv.get("lock").map(|s| s.split(',').map(|x| x.parse().unwrap()).collect()).unwrap_or_default();
    let d = dex();
    let mut rng = Xoshiro::new(seed0 ^ 0x7EA);
    println!("{name}: {} opponents", field.len());

    if get("what", "spreads") == "members" {
        let new = members(team, &read(&get("pool", pos[1])), &mut su, &kv, seed0.wrapping_mul(0x9E37_79B9_7F4A_7C15), threads);
        if let Some(f) = kv.get("check") {
            let field = read(f);
            let play = get("cplay", "lite/human+lite");
            let (a, b) = play.split_once('/').unwrap();
            let su = setup(&field, &leads, share, a, b, own);
            let (g, foes) = games(&su, &[team.clone(), new.clone()], 0, num("cgames", 12_000), !seed0, threads);
            for (label, want) in [("all", None), ("people's teams", Some(false)), ("ladder regulars", Some(true))] {
                let part: Vec<usize> = (0..foes.len()).filter(|&k| want.is_none_or(|w| w == su.real[foes[k]].is_some())).collect();
                if part.is_empty() {
                    continue;
                }
                let of = |t: usize| part.iter().map(|&k| g[t][k]).collect::<Vec<f32>>();
                let (x, y) = (of(0), of(1));
                let mean = |v: &[f32]| 100.0 * v.iter().sum::<f32>() / v.len() as f32;
                let (mu, se) = ahead(&y, &x);
                println!("check, {label}: original {:.2}%, new {:.2}%: {:+.2} ±{:.2} points ({} games each)", mean(&x), mean(&y), 100.0 * mu, 196.0 * se, part.len());
            }
        }
        if let Some(f) = kv.get("out") {
            std::fs::write(f, format!("=== [gen9championsvgc2026regmd] {name}; Dragonite members ===\n\n{}\n", to_paste(&new))).unwrap();
        }
        return;
    }
    let sets = get("what", "spreads") == "sets";
    let min: f64 = get("min", "0.04").parse().unwrap();
    if sets {
        let _ = REST_SD.set(get("rest", "0.02").parse().unwrap());
    }
    let mut ms: Vec<Member> = (0..team.len()).map(|i| member(team, i, &field, &|r| su.draw(r), 200, &mut rng)).collect();
    for (i, m) in ms.iter_mut().enumerate() {
        m.locked = locked.contains(&i);
        m.add(team[i].sp, team[i].nature);
        if m.locked {
            continue;
        }
        if sets {
            m.arms[0].f = [0.0; F];
            let Some(u) = vgc::usage::usage().get_or_base(&d.sp(m.base).name) else { continue };
            let stone = |x: ItemId| d.item(x).mega_stone.first().is_some();
            for (x, _) in u.items.iter().filter(|x| x.1 >= min) {
                if let Some(x) = d.item_id(x) {
                    if !stone(m.item) && !stone(x) && team.iter().all(|t| t.item != x) {
                        m.add_set(x, m.moves.clone());
                    }
                }
            }
            for (x, _) in u.moves.iter().filter(|x| x.1 >= min) {
                let Some(x) = d.move_id(x) else { continue };
                if m.moves.contains(&x) {
                    continue;
                }
                for k in 0..m.moves.len() {
                    let mut v = m.moves.clone();
                    v[k] = x;
                    m.add_set(m.item, v);
                }
            }
            continue;
        }
        // what people run, and the usual shapes with each nature
        if let Some(u) = vgc::usage::usage().get_or_base(&d.sp(m.base).name) {
            let seen: Vec<([u8; 6], usize)> = u.spreads.iter().take(8).filter_map(|(s, _)| vgc::usage::parse_spread(s)).filter_map(|(n, sp)| Some((sp, d.nature_index(&n)?))).collect();
            for (sp, nat) in seen {
                m.add(sp, nat);
            }
        }
        for nat in m.natures.clone() {
            let slow = d.natures[nat].minus == Some(SPE);
            let shapes: [(u8, u8, u8, u8, u8); 5] = if slow { [(32, 32, 1, 1, 0), (32, 2, 16, 16, 0), (32, 16, 9, 9, 0), (2, 32, 16, 16, 0), (32, 32, 0, 2, 0)] } else { [(2, 32, 0, 0, 32), (32, 32, 1, 1, 0), (32, 2, 0, 0, 32), (32, 16, 2, 2, 14), (32, 2, 16, 14, 2)] };
            for (h, a, df, sd, s) in shapes {
                let mut sp = [0u8; 6];
                (sp[HP], sp[m.att], sp[DEF], sp[SPD], sp[SPE]) = (h, a, df, sd, s);
                m.add(sp, nat);
            }
        }
    }
    let grids: Vec<Vec<Arm>> = ms.iter().map(|m| if m.locked || sets { vec![] } else { m.grid() }).collect();

    let mut log: Vec<Game> = vec![];
    let mut nblock = 0usize;
    let t0 = std::time::Instant::now();
    let plan: Vec<usize> = if kv.contains_key("new") { vec![] } else { stages.iter().enumerate().flat_map(|(i, s)| vec![i; s.3]).collect() };
    for (round, &stage) in plan.iter().enumerate() {
        let (ours, theirs, games, rounds, _) = &stages[stage];
        su.pilot = ours.clone();
        su.opp = theirs.split('+').map(String::from).collect();
        let post = fit(&ms, &log, &weights);
        // new candidates: the best of the grid under drawn worths of the features
        if round > 0 {
            for m in 0..ms.len() {
                if ms[m].locked {
                    continue;
                }
                if sets {
                    // two good candidates put together: the item of one, and both their new moves where they fit
                    let order = |w: &[f64]| (1..ms[m].arms.len()).max_by(|&x, &y| w[post.at[m] + x].total_cmp(&w[post.at[m] + y]));
                    let mut mix = vec![];
                    for _ in 0..12 {
                        let (Some(x), Some(y)) = (order(&post.draw(&mut rng)), order(&post.draw(&mut rng))) else { continue };
                        let (a, b, o) = (&ms[m].arms[x], &ms[m].arms[y], &ms[m].arms[0]);
                        let mut v = a.moves.clone();
                        for k in 0..v.len() {
                            if v[k] == o.moves[k] && b.moves[k] != o.moves[k] && !v.contains(&b.moves[k]) {
                                v[k] = b.moves[k];
                            }
                        }
                        mix.push((if a.item != o.item { a.item } else { b.item }, v));
                    }
                    for (i, v) in mix {
                        ms[m].add_set(i, v);
                    }
                    continue;
                }
                let (mut added, mut tries) = (0, 0);
                while added < 8 && tries < 40 && ms[m].arms.len() < 250 {
                    tries += 1;
                    let w = post.draw(&mut rng);
                    let val = |a: &Arm| (0..F).map(|k| w[m * F + k] * a.f[k]).sum::<f64>();
                    let best = grids[m].iter().max_by(|a, b| val(a).total_cmp(&val(b))).unwrap();
                    added += usize::from(ms[m].add(best.sp, best.nat));
                }
            }
        }
        let post = fit(&ms, &log, &weights);
        let blocks = games / rounds / block;
        // each game's arms: the best under a draw of the worths (one in eight at random)
        let draws: Vec<Vec<f64>> = (0..400).map(|_| post.draw(&mut rng)).collect();
        let bests: Vec<[u8; 6]> = draws
            .iter()
            .map(|w| {
                let mut a = [0u8; 6];
                for m in 0..ms.len() {
                    a[m] = (0..ms[m].arms.len()).max_by(|&x, &y| post.worth(&ms, w, m, x).total_cmp(&post.worth(&ms, w, m, y))).unwrap() as u8;
                }
                a
            })
            .collect();
        let su = &su;
        let next = AtomicUsize::new(0);
        let got = Mutex::new(Vec::<(usize, Vec<Game>)>::new());
        std::thread::scope(|s| {
            for _ in 0..threads {
                s.spawn(|| loop {
                    let k = next.fetch_add(1, Ordering::SeqCst);
                    if k >= blocks {
                        break;
                    }
                    let id = nblock + k;
                    let mut r = Xoshiro::new(seed0.wrapping_mul(0x9E37_79B9_7F4A_7C15) ^ (id as u64).wrapping_mul(0xD1B5_4A32_D192_ED03));
                    let o = su.draw(&mut r);
                    let seed = r.next_u64();
                    let picks = su.picks(team, o, seed);
                    let came = picks[0].0.iter().fold(0u8, |a, &i| a | 1 << i);
                    let mut out = vec![];
                    for _ in 0..block {
                        let mut t = team.clone();
                        let mut arms = [0u8; 6];
                        for m in 0..ms.len() {
                            let a = if r.random(8) == 0 { r.random(ms[m].arms.len() as u32) as u8 } else { bests[r.random(400) as usize][m] };
                            // two of them can't hold the same item
                            let i = ms[m].arms[a as usize].item;
                            arms[m] = if t[..m].iter().any(|x| x.item == i) { 0 } else { a };
                            ms[m].arms[arms[m] as usize].put(&mut t[m]);
                        }
                        out.push(Game { block: id as u32, y: su.play(&t, o, picks, seed), arms, came, stage: stage as u8 });
                    }
                    got.lock().unwrap().push((k, out));
                });
            }
        });
        let mut g = got.into_inner().unwrap();
        g.sort_by_key(|x| x.0);
        log.extend(g.into_iter().flat_map(|x| x.1));
        nblock += blocks;
        let new = &log[log.len() - blocks * block..];
        let won = new.iter().map(|g| g.y as f64).sum::<f64>() / new.len() as f64;
        eprintln!("round {}: {} games, {:.1}% won, {:.0} s", round + 1, log.len(), 100.0 * won, t0.elapsed().as_secs_f64());
    }

    // the answer: each member's best, where it is clearly ahead of its original
    let post = fit(&ms, &log, &weights);
    let draws: Vec<Vec<f64>> = (0..2000).map(|_| post.draw(&mut rng)).collect();
    let mut new = team.clone();
    let sure: f64 = get("sure", "0").parse().unwrap();
    if let Some(f) = kv.get("new") {
        new = read(f)[0].1.clone();
    }
    for m in 0..if plan.is_empty() { 0 } else { ms.len() } {
        let mut order: Vec<usize> = (0..ms[m].arms.len()).collect();
        let worth = |a: usize| post.worth(&ms, &post.mean, m, a);
        order.sort_by(|&a, &b| worth(b).total_cmp(&worth(a)));
        let diff = |a: usize| -> (f64, f64) {
            let x: Vec<f64> = draws.iter().map(|w| post.worth(&ms, w, m, a) - post.worth(&ms, w, m, 0)).collect();
            let mu = x.iter().sum::<f64>() / x.len() as f64;
            (mu, (x.iter().map(|v| (v - mu).powi(2)).sum::<f64>() / x.len() as f64).sqrt())
        };
        let n = log.iter().filter(|g| g.came >> m & 1 == 1).count();
        println!("\n{} (brought in {:.0}% of games; now {})", d.sp(ms[m].base).name, 100.0 * n as f64 / log.len() as f64, show_arm(&ms[m], 0, sets));
        for &a in order.iter().take(4) {
            let (mu, sd) = diff(a);
            let plays = log.iter().filter(|g| g.came >> m & 1 == 1 && g.arms[m] as usize == a).count();
            println!("  {:+.2} ±{:.2} points when brought  {}  ({plays} games)", 100.0 * mu, 196.0 * sd, show_arm(&ms[m], a, sets));
        }
        let (mu, sd) = diff(order[0]);
        if order[0] != 0 && mu > sure * sd && !new.iter().enumerate().any(|(k, x)| k != m && x.item == ms[m].arms[order[0]].item) {
            ms[m].arms[order[0]].put(&mut new[m]);
            println!("  taken");
        }
    }

    if let Some(f) = kv.get("log") {
        let mut o = String::new();
        for (m, x) in ms.iter().enumerate() {
            for (a, arm) in x.arms.iter().enumerate() {
                o += &format!("arm {m} {a} {}\t{}\n", show_arm(x, a, sets), arm.f.map(|v| format!("{v:.4}")).join(" "));
            }
        }
        for g in &log {
            o += &format!("{} {} {} {} {}\n", g.block, g.stage, g.y, g.came, g.arms.map(|a| a.to_string()).join(","));
        }
        std::fs::write(f, o).unwrap();
    }

    // the whole new team against the old one, new games, the check's own opponents
    if let Some(f) = kv.get("check") {
        let field = read(f);
        let play = get("cplay", "lite/human+lite");
        let (a, b) = play.split_once('/').unwrap();
        let su = setup(&field, &leads, share, a, b, own);
        let n = num("cgames", 20_000);
        let next = AtomicUsize::new(0);
        let res = Mutex::new(vec![(0f64, 0f64, 0f64); field.len()]);
        std::thread::scope(|s| {
            for _ in 0..threads {
                s.spawn(|| loop {
                    let k = next.fetch_add(1, Ordering::SeqCst);
                    if k >= n {
                        break;
                    }
                    let mut r = Xoshiro::new(!seed0 ^ (k as u64 + 1).wrapping_mul(0xA076_1D64_78BD_642F));
                    let o = su.draw(&mut r);
                    let seed = r.next_u64();
                    let picks = su.picks(team, o, seed);
                    let v = [team, &new].map(|t| su.play(t, o, picks, seed) as f64);
                    let mut x = res.lock().unwrap();
                    x[o].0 += v[0];
                    x[o].1 += v[1];
                    x[o].2 += 1.0;
                });
            }
        });
        let res = res.into_inner().unwrap();
        for (label, want) in [("all", None), ("people's teams", Some(false)), ("ladder regulars", Some(true))] {
            let part: Vec<_> = res.iter().zip(&su.real).filter(|(r, h)| r.2 > 0.0 && want.is_none_or(|w| w == h.is_some())).map(|x| *x.0).collect();
            let g: f64 = part.iter().map(|r| r.2).sum();
            if g == 0.0 {
                continue;
            }
            let (a, b) = (part.iter().map(|r| r.0).sum::<f64>() / g, part.iter().map(|r| r.1).sum::<f64>() / g);
            // errors by opponent
            let se = part.iter().map(|r| (r.1 - r.0 - r.2 * (b - a)).powi(2)).sum::<f64>().sqrt() / g;
            println!("check, {label}: original {:.2}%, tuned {:.2}%: {:+.2} ±{:.2} points ({g} games each)", 100.0 * a, 100.0 * b, 100.0 * (b - a), 196.0 * se);
        }
    }
    if let Some(f) = kv.get("out") {
        std::fs::write(f, format!("=== [gen9championsvgc2026regmd] {name}; {} ===\n\n{}\n", if sets { "Dragonite sets" } else { "Dragonite spreads" }, to_paste(&new))).unwrap();
    }
}
