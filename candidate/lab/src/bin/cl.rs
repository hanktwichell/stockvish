//! `cl A B PAIRS THREADS SEED TEAMS OUT [same|own]`: paired matches in the simulator with what each side knows set by its spec. `$SECS`: no new pair after that.
//! Players: `mg:NET:key=value:...` (Metagross's search and keys, `floor=1` unless given) with, on top:
//!   sets=Q back=Q worlds=N   closed sheets: what is known (`lab::Level`); without any of them the sheet is open
//!   blind=T                  the search answers, with share T, an opponent that cannot see our own sets
//!   tell=Q                   told the other side's coming choice by a predictor: right with chance Q, else a draw from the network's first guess;
//!   trust=T                  how much of the opponent is believed to follow it (default 1)
//!   menu                     the other side's real choice is always on the menu;  miss: only counted
//!   roll=K                   a position is worth the mean of K games played out by the network's first guesses, not the network's value
//!   look                     one turn ahead only
//!   late=S:left=N            S steps when at most N Pokémon are left in all
//!   val=NET / own1=NET      the win chance / side 1's first guesses (from its own seat) of another network
//!   plan=Q                   (own previews) told the other side's plan by a predictor right with chance Q, else a draw from what we expect
//! or `fix:K:SPEC` (one fixed habit, `lab::fixed`), `sw:NET:...` (Salamence's search with sets=, back=, worlds= and val=: `lab::sal`), `sal:NET:...`, `br:NET:...` (exploiter), or one of the shared simulator's. Tellers choose second. The dice depend on SEED and the pair alone.
//! `LUCK=SAL_NET`: a last column `L<x>` holds the luck of the dice in A's score of the pair: on every turn, what that network says of the position that came, less its mean over 64 other
//! throws of the same turn. Given the choices, both are draws from one bag, so the luck is 0 on average whatever the network thinks, and score less luck is as honest as the score and steadier.
//! `SHADOW=file;SPEC;SPEC... TIMES=K` (`sw:` players, both sides the same spec): on every decision of either seat the seat's own spec chooses K times (its own choice in the game is one of them) and each SPEC
//! K times, all with the same clock and knowledge and each with its own dice and belief. What a choice is worth: the mean win chance after the turn over the same 32 throws, against each of the K choices of
//! the other seat, by each network of `JUDGES=NET,mg=NET,...`. The same search often chooses differently twice, so one choice against one says little and K against K says about K times as much for its cost.
//! A line of the file: pair, game, seat, SPEC number, decisions, how often a choice of SPEC and one of the seat's own spec differ (sum), then for every judge the sum over the game of SPEC's worth less its
//! own spec's, in points of win chance (`shadow.py`).
use lab::*;
use metagross::judge::*;
use metagross::player::Mg;
use metagross::preview;
use metagross::search::*;
use std::io::Write;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use std::time::Duration;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::{random_preview, Player};
use vgc::sim::choice::{Choice, TeamChoice};
use vgc::sim::Ctx;
use vgc::state::*;

/// A position is worth the mean of `k` playouts by the network's own first guesses. A turn costs one look at both sides' choices.
struct Roll { j: Box<dyn Judge + Send>, k: usize, r: Xoshiro }
impl Judge for Roll {
    fn see(&mut self, b: &Battle, p: bool) -> Seen { self.j.see(b, p) }
    fn count(&self) -> u64 { self.j.count() }
    fn values(&mut self, ts: &[Battle]) -> Vec<f32> {
        ts.iter().map(|b| { if b.ended { return terminal(b); }
            let mut s = 0.0;
            for _ in 0..self.k {
                let mut t = *b; let mut n = 0; let mut gr = Xoshiro::new(self.r.next_u64());
                while !t.ended && n < 200 { n += 1; let z = self.j.see(&t, true); let c = [0, 1].map(|q| z.legal[q][draw(&z.prior[q], &mut self.r)]); t.choose(&mut Ctx::new(&mut gr), c); }
                s += terminal(&t);
            }
            s / self.k as f32 }).collect()
    }
}

/// Counts that explain a result. 0-7 `rightness`; 8 turns told, 9 log chance of what came under the network's first guess, 10 under the predictor, 11 first guess right, 12 predictor's first right,
/// 13 searched, 14 their choice off our menu, 15-17 `read` (n, sum, squares), 18 previews told, 19/20 log chance of their plan before and after, 21 first right before
type T = [f64; 24];

/// `val=NET`: the choices of one network, the values of another.
struct Two { moves: Box<dyn Judge + Send>, worth: Box<dyn Judge + Send> }
impl Judge for Two {
    fn see(&mut self, b: &Battle, policy: bool) -> Seen { if !policy { return self.worth.see(b, false); } let mut s = self.moves.see(b, true); s.value = self.worth.see(b, false).value; s }
    fn count(&self) -> u64 { self.worth.count() }
    fn values(&mut self, ts: &[Battle]) -> Vec<f32> { self.worth.values(ts) }
}

/// `own1=NET`: side 1's first guesses as NET gives them when it looks from side 1. The search reads both sides' guesses from side 0's view, but a network taught by results (`train_pg.py`) only ever had lessons on the mover's own slots.
struct Own1 { j: Box<dyn Judge + Send>, net: metagross::net::Net }
impl Judge for Own1 {
    fn see(&mut self, b: &Battle, policy: bool) -> Seen { let mut s = self.j.see(b, policy); if policy && !b.ended { let mut f = metagross::feat::Feat::new(b, 1, true); let o = self.net.eval(&f, true); s.prior[1] = joint(&f, &o.logits, 1); s.legal[1] = std::mem::take(&mut f.legal[1]) } s }
    fn count(&self) -> u64 { self.j.count() }
    fn values(&mut self, ts: &[Battle]) -> Vec<f32> { self.j.values(ts) }
}

/// `with=SAL_NET`: the value is the mean of ours and Salamence's network's, in log odds. Two networks of different build, trained on different games.
struct Both { own: Box<dyn Judge + Send>, net: &'static salamence::net::Net, st: salamence::net::Store }
fn mean(a: f32, b: f32) -> f32 { let l = |x: f32| { let x = x.clamp(1e-4, 1.0 - 1e-4); (x / (1.0 - x)).ln() }; 1.0 / (1.0 + (-0.5 * (l(a) + l(b))).exp()) }
impl Judge for Both {
    fn see(&mut self, b: &Battle, policy: bool) -> Seen { let mut s = self.own.see(b, policy); if !b.ended { if self.st.full() { self.st = salamence::net::Store::new() } s.value = mean(s.value, self.net.value(b, &mut self.st)) } s }
    fn count(&self) -> u64 { self.own.count() }
    fn values(&mut self, ts: &[Battle]) -> Vec<f32> { if self.st.full() { self.st = salamence::net::Store::new() } let o = self.net.values(&ts.iter().collect::<Vec<_>>(), &mut self.st); self.own.values(ts).into_iter().zip(o).zip(ts).map(|((a, b), t)| if t.ended { a } else { mean(a, b) }).collect() }
}

struct Cp { mg: Mg, lv: Option<Level>, /** with `blind`: what the pictured opponent knows of us, `bsets=Q` our sets, `bback=Q` our back two (open sheets: bsets=1) */ bl: Level, blind: f32, tell: Option<f32>, trust: f32, menu: bool, miss: bool, late: usize, left: usize, plan: Option<f32>, look: bool, /** `ask=SPEC` (commas for colons): players asked `asks` times each what they would do in the other seat; the search leans on their answers by `trust` */ ask: Vec<Box<dyn Player>>, /** `pred=NET`: another network's first guess at their move, weighed by `askw` against our own network's */ pred: Option<Box<dyn Judge + Send>>, /** `hab=CAP`: this opponent's own habits, learned over the whole run as a tilt on that first guess; the lean may grow to CAP */ hab: f32, key: String, seen: Option<(Vec<Choice>, Vec<f32>, Vec<[f32; metagross::feat::OF]>)>, asks: usize, /** weight of the answers against the network's own first guess */ askw: f32, r: Xoshiro, grid: Vec<f32>, me_top: usize, theirs: Vec<(Choice, f32)>, cols: usize, t: T }
enum P { C(Cp), S(lab::sal::Sw), O(Box<dyn Player>) }
fn level(p: &P) -> Option<Level> { match p { P::C(c) => c.lv, P::S(c) => Some(c.lv), _ => None } }
fn make(spec: &str, seed: u64) -> P {
    if spec.starts_with("sal:") { return P::O(Box::new(salamence::player::Sal::new(spec, seed))); }
    if spec.starts_with("sw:") { return P::S(lab::sal::Sw::new(spec, seed)); }
    if spec.starts_with("br:") { return P::O(exploit::make(spec, seed)); }
    if spec.starts_with("fix:") { return P::O(Box::new(lab::fixed::Fixed::new(spec, seed))); }
    // `mgp:`: Metagross's own player as it is, for `habit=CAP` (learns this opponent's habits over the whole run, trusted only as far as they predict)
    if let Some(x) = spec.strip_prefix("mgp:") { return P::O(Box::new(Mg::new(&format!("mg:{x}"), seed))); }
    if !spec.starts_with("mg:") { return P::O(vgc::search::player::from_spec(spec, seed)); }
    let mut own = vec![];
    let keys = ["sets", "back", "worlds", "blind", "tell", "trust", "menu", "miss", "roll", "look", "late", "left", "plan", "val", "own1", "with", "ask", "asks", "askw", "pred", "hab", "bsets", "bback"];
    let rest: Vec<&str> = spec.split(':').filter(|x| { let m = keys.contains(&x.split('=').next().unwrap()); if m { own.push(*x) } !m }).collect();
    let mut c = Cp { mg: Mg::new(&rest.join(":"), seed), lv: None, bl: Level { sets: 0.0, back: 0.0, n: 1 }, blind: 0.0, tell: None, trust: 1.0, menu: false, miss: false, late: 0, left: 0, plan: None, look: false, ask: vec![], pred: None, hab: 0.0, key: spec.to_string(), seen: None, asks: 1, askw: 0.8, r: Xoshiro::new(seed ^ 0xc1), grid: vec![], me_top: 0, theirs: vec![], cols: 0, t: [0.0; 24] };
    if !spec.contains("floor=") { c.mg.floor = 1.0 }
    let l0 = Level { sets: 0.0, back: 0.0, n: 6 };
    for kv in own { let (k, v) = kv.split_once('=').unwrap_or((kv, "1"));
        if k == "val" { let j = std::mem::replace(&mut c.mg.judge, Box::new(Rules { n: 0 })); c.mg.judge = Box::new(Two { moves: j, worth: metagross::player::judge(v) }); continue; }
        if k == "own1" { let j = std::mem::replace(&mut c.mg.judge, Box::new(Rules { n: 0 })); c.mg.judge = Box::new(Own1 { j, net: metagross::net::Net::load(v).unwrap() }); continue; }
        if k == "pred" { c.pred = Some(metagross::player::judge(v)); if c.trust == 1.0 { c.trust = 0.5 } continue; }
        if k == "ask" { c.ask.push(match make(&v.replace(',', ":"), seed ^ 0xa5c ^ c.ask.len() as u64) { P::C(z) => Box::new(z.mg), P::S(z) => Box::new(z.s), P::O(o) => o }); if c.trust == 1.0 { c.trust = 0.5 } continue; }
        if k == "with" { let j = std::mem::replace(&mut c.mg.judge, Box::new(Rules { n: 0 })); c.mg.judge = Box::new(Both { own: j, net: salamence::player::net(v), st: salamence::net::Store::new() }); continue; }
        let f: f32 = v.parse().unwrap();
        match k { "sets" => c.lv.get_or_insert(l0).sets = f, "back" => c.lv.get_or_insert(l0).back = f, "worlds" => c.lv.get_or_insert(l0).n = f as usize, "blind" => c.blind = f, "tell" => c.tell = Some(f), "trust" => c.trust = f, "menu" => c.menu = true, "miss" => c.miss = true,
            "roll" => { let j = std::mem::replace(&mut c.mg.judge, Box::new(Rules { n: 0 })); c.mg.judge = Box::new(Roll { j, k: f as usize, r: Xoshiro::new(seed ^ 0x4011) }) } "look" => c.look = true, "late" => c.late = f as usize, "left" => c.left = f as usize, "asks" => c.asks = f as usize, "askw" => c.askw = f, "hab" => c.hab = f, "bsets" => c.bl.sets = f, "bback" => c.bl.back = f, "plan" => c.plan = Some(f), _ => unreachable!() } }
    if c.look { c.mg.p.steps = 0; c.mg.p.time = Duration::ZERO }
    P::C(c)
}
impl Cp {
    fn choose(&mut self, b: &Battle, side: usize, g: Option<(&Guess, &Guess)>, k: &Known, real: Option<Choice>) -> Choice {
        self.grid.clear();
        let l = b.legal_choices(side, true);
        if l.len() == 1 { return l[0]; }
        let foe = 1 - side;
        let mut w = vec![(1.0, *b)];
        let mut alts = vec![];
        if let (Some(lv), Some((g, own))) = (self.lv, g) {
            w = g.worlds(b, foe, k, lv.n, &mut self.r);
            rightness(b, foe, k, &w, self.t[..8].as_mut().try_into().unwrap());
            if self.blind > 0.0 && b.request == RequestKind::Move { for z in &w { alts.push(own.worlds(&z.1, side, k, 2, &mut self.r).into_iter().map(|x| x.1).collect()) } }
        }
        if self.mg.policy && self.lv.is_none() { let s = self.mg.judge.see(b, true); let m: Vec<(Choice, f32)> = s.legal[side].iter().copied().zip(s.prior[side].iter().copied()).collect(); return take(&m, self.mg.floor, &mut self.r); }
        let mut p = self.mg.p.clone();
        if self.late > 0 && b.pokemon_left(0) as usize + b.pokemon_left(1) as usize <= self.left { p.steps = self.late }
        let mut tell = None;
        if let (Some(c), true) = (real, self.tell.is_some() || self.miss || self.menu) {
            let s = self.mg.judge.see(b, true);
            if s.legal[foe].len() > 1 { if let (Some(at), Some(q)) = (s.legal[foe].iter().position(|x| *x == c), self.tell) {
                let pr = &s.prior[foe];
                let sig = if (self.r.next_f64() as f32) < q { at } else { draw(pr, &mut self.r) };
                // the predictor's honest chances once it has spoken
                let post: Vec<f32> = (0..pr.len()).map(|i| if i == sig { q + (1.0 - q) * pr[i] } else { (1.0 - q) * pr[i] }).collect();
                let top = |v: &[f32]| (0..v.len()).max_by(|&a, &b| v[a].total_cmp(&v[b])).unwrap();
                self.t[8] += 1.0; self.t[9] += (pr[at].max(1e-3) as f64).ln(); self.t[10] += (post[at].max(1e-3) as f64).ln(); self.t[11] += (top(pr) == at) as u8 as f64; self.t[12] += (top(&post) == at) as u8 as f64;
                tell = Some((s.legal[foe].iter().copied().zip(post).collect::<Vec<_>>(), self.trust));
            } }
        }
        if !self.ask.is_empty() || self.pred.is_some() {
            let s = self.mg.judge.see(b, true);
            if s.legal[foe].len() > 1 {
                let pr = &s.prior[foe];
                let n = ((self.ask.len() + self.pred.is_some() as usize) * self.asks) as f32;
                let mut post: Vec<f32> = pr.iter().map(|x| (1.0 - self.askw) * x).collect();
                if let Some(j) = self.pred.as_mut() { let z = j.see(b, true); if z.legal[foe] == s.legal[foe] { for (a, x) in post.iter_mut().zip(&z.prior[foe]) { *a += self.askw * self.asks as f32 / n * x } } else { for (a, x) in post.iter_mut().zip(pr) { *a += self.askw * self.asks as f32 / n * x } } }
                for q in self.ask.iter_mut() { for _ in 0..self.asks { let c = q.choose(b, foe); match s.legal[foe].iter().position(|x| *x == c) { Some(i) => post[i] += self.askw / n, None => for (a, x) in post.iter_mut().zip(pr) { *a += self.askw / n * x } } } }
                if let Some(at) = real.and_then(|c| s.legal[foe].iter().position(|x| *x == c)) {
                    let top = |v: &[f32]| (0..v.len()).max_by(|&a, &b| v[a].total_cmp(&v[b])).unwrap();
                    self.t[8] += 1.0; self.t[9] += (pr[at].max(1e-3) as f64).ln(); self.t[10] += (post[at].max(1e-3) as f64).ln(); self.t[11] += (top(pr) == at) as u8 as f64; self.t[12] += (top(&post) == at) as u8 as f64;
                }
                let mut lean = self.trust;
                if self.hab > 0.0 && b.request == RequestKind::Move {
                    let (legal, of) = metagross::habit::facts(b, foe);
                    if legal == s.legal[foe] {
                        let mut h = metagross::player::habits().lock().unwrap(); let h = h.entry(self.key.clone()).or_default();
                        let new = if h.trust(self.hab) > 0.0 { h.probs(&post, &of) } else { post.clone() };
                        lean = lean.max(h.trust(self.hab));
                        self.seen = Some((legal, std::mem::replace(&mut post, new), of));
                    }
                }
                tell = Some((s.legal[foe].iter().copied().zip(post).collect::<Vec<_>>(), lean));
            }
        }
        let seed = self.r.next_u64();
        let mut se = Search::new(self.mg.judge.as_mut(), p, seed);
        se.tell = tell;
        if self.menu { se.sure = real }
        if !alts.is_empty() { se.blind = alts; se.trust = self.blind }
        let f = se.run(&w, side, None);
        self.theirs = f.theirs[0].clone(); self.cols = self.theirs.len(); self.grid = f.grid.clone();
        if let (Some(c), None) = (real, self.lv) { self.t[13] += 1.0; if !self.theirs.iter().any(|x| x.0 == c) { self.t[14] += 1.0 } }
        let c = take(&f.mix, self.mg.floor, &mut self.r);
        self.me_top = f.mix.iter().position(|x| x.0 == c).unwrap();
        c
    }
    /// After the turn: how much better their choice was against the one we played than what their strategy would get on average, in units of win chance.
    fn read(&mut self, opp: Choice) -> Option<f64> {
        if let Some((legal, p, of)) = self.seen.take() { let hit: Vec<bool> = legal.iter().map(|c| *c == opp).collect(); metagross::player::habits().lock().unwrap().entry(self.key.clone()).or_default().learn(&p, &of, &hit); }
        if self.grid.is_empty() || self.cols < 2 || self.lv.is_some() { return None; }
        let row = &self.grid[self.me_top * self.cols..(self.me_top + 1) * self.cols];
        let j = self.theirs.iter().position(|x| x.0 == opp)?;
        let mean: f32 = row.iter().zip(&self.theirs).map(|(v, x)| v * x.1).sum();
        let d = (mean - row[j]) as f64;
        self.t[15] += 1.0; self.t[16] += d; self.t[17] += d * d;
        Some(d)
    }
    fn preview(&mut self, b: &Battle, side: usize, real: Option<TeamChoice>) -> TeamChoice {
        let Some(q) = self.plan else { return self.mg.team_preview(b, side) };
        let mut p = self.mg.p.clone(); p.steps = self.mg.psteps; p.mine = self.mg.pm; p.theirs = self.mg.pm;
        let (n, m) = (self.r.next_u64(), self.r.next_u64());
        let f = preview::preview(self.mg.judge.as_mut(), &[(1.0, *b)], side, Duration::ZERO, &p, 0, n);
        // what we expect of them: our own preview's idea, with an even share
        let k = f.theirs.len() as f32;
        let pr: Vec<f32> = f.theirs.iter().map(|x| 0.7 * x.1 + 0.3 / k).collect();
        let set = |c: &TeamChoice| { let mut a = [c.0[0], c.0[1]]; a.sort(); let mut b = [c.0[2], c.0[3]]; b.sort(); (a, b) };
        let real = real.unwrap();
        let at = f.theirs.iter().position(|x| set(&x.0) == set(&real)).unwrap();
        let sig = if (self.r.next_f64() as f32) < q { at } else { draw(&pr, &mut self.r) };
        let post: Vec<f32> = (0..pr.len()).map(|i| if i == sig { q + (1.0 - q) * pr[i] } else { (1.0 - q) * pr[i] }).collect();
        let top = |v: &[f32]| (0..v.len()).max_by(|&a, &b| v[a].total_cmp(&v[b])).unwrap();
        self.t[18] += 1.0; self.t[19] += (pr[at] as f64).ln(); self.t[20] += (post[at] as f64).ln(); self.t[21] += (top(&pr) == at) as u8 as f64; self.t[22] += (top(&post) == at) as u8 as f64;
        let f = preview::preview_with(self.mg.judge.as_mut(), &[(1.0, *b)], side, Duration::from_millis(self.mg.pv), &p, 0, m, Some((&post, self.trust.min(0.99))));
        preview::take(&f.mix, self.mg.pfloor, &mut self.r)
    }
}
enum Eye { S(&'static salamence::net::Net, salamence::net::Store), M(Box<dyn Judge + Send>) }
impl Eye {
    fn new(x: &str) -> Eye { match x.strip_prefix("mg=") { Some(p) => Eye::M(metagross::player::judge(p)), None => Eye::S(salamence::player::net(x), salamence::net::Store::new()) } }
    fn mean(&mut self, bs: &[Battle]) -> f64 {
        let v = match self { Eye::S(n, st) => { if st.full() { *st = salamence::net::Store::new() } n.values(&bs.iter().collect::<Vec<_>>(), st) } Eye::M(j) => j.values(bs) };
        v.iter().map(|x| *x as f64).sum::<f64>() / v.len() as f64
    }
}
fn oracle(p: &P) -> bool { matches!(p, P::C(c) if c.tell.is_some() || c.menu || c.miss || c.plan.is_some() || !c.ask.is_empty() || c.pred.is_some()) }

fn main() {
    let a: Vec<String> = std::env::args().collect();
    if a.len() < 8 { eprintln!("cl A B PAIRS THREADS SEED TEAMS OUT [same|own]"); std::process::exit(2); }
    let (pairs, threads, seed): (usize, usize, u64) = (a[3].parse().unwrap(), a[4].parse().unwrap(), a[5].parse().unwrap());
    let teams = read_teams(&a[6]);
    let same = a.get(8).map_or(true, |x| x == "same");
    let pool = Pool::new(&if a[1].contains("worlds") || a[2].contains("worlds") || a[1].contains("sets=") || a[2].contains("sets=") { read_teams(&std::env::var("POOL").unwrap_or("w/mg/engine/teams/ladder/regmd-bo3.txt.gz".into())) } else { vec![] });
    let limit: f64 = std::env::var("SECS").ok().and_then(|x| x.parse().ok()).unwrap_or(f64::MAX);
    let mut done = vec![false; pairs];
    let mut old: Vec<(f64, usize)> = vec![];
    let head = format!("# {} | {} | seed {} | {} | {}", a[1], a[2], seed, a[6], if same { "same fours" } else { "own previews" });
    for l in std::fs::read_to_string(&a[7]).unwrap_or_default().lines() {
        assert!(!l.starts_with('#') || l == head, "{} holds other games: {l}", a[7]);
        let v: Vec<&str> = l.split_whitespace().collect();
        if v.len() < 3 || v[0].starts_with('#') { continue; }
        let g: usize = v[0].parse().unwrap();
        if g < pairs && !done[g] { done[g] = true; old.push((v[1].parse().unwrap(), v[2].parse().unwrap())) }
    }
    let mut out = std::fs::OpenOptions::new().create(true).append(true).open(&a[7]).unwrap();
    if old.is_empty() { writeln!(out, "{head}").unwrap() }
    let (out, next, res, tal, swt) = (Mutex::new(out), AtomicUsize::new(0), Mutex::new(old), Mutex::new([[0f64; 24]; 2]), Mutex::new([[0f64; 6]; 2]));
    let t0 = std::time::Instant::now();
    let shade = std::env::var("SHADOW").ok(); let shade: Vec<&str> = shade.as_deref().unwrap_or("").split(';').filter(|x| !x.is_empty()).collect();
    let dark = shade.first().map(|p| Mutex::new(std::fs::OpenOptions::new().create(true).append(true).open(p).unwrap())); let shade = &shade[shade.len().min(1)..];
    let times: usize = std::env::var("TIMES").ok().map_or(1, |x| x.parse().unwrap());
    let eyes = std::env::var("JUDGES").unwrap_or_default();
    let luck = std::env::var("LUCK").ok().map(|p| salamence::player::net(&p));
    std::thread::scope(|sc| for _ in 0..threads { let (next, res, teams, a, out, done, pool, tal, swt, dark, eyes) = (&next, &res, &teams, &a, &out, &done, &pool, &tal, &swt, &dark, &eyes); sc.spawn(move || {
        let mut eyes: Vec<Eye> = eyes.split(',').filter(|x| !x.is_empty()).map(Eye::new).collect();
        loop {
            let g = next.fetch_add(1, Ordering::SeqCst);
            if g >= pairs || t0.elapsed().as_secs_f64() > limit { break; }
            if done[g] { continue; }
            let mut r = Xoshiro::new(seed.wrapping_mul(7_919).wrapping_add(g as u64));
            let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
            let fours = [random_preview(teams[x].1.len(), &mut r), random_preview(teams[y].1.len(), &mut r)];
            let (mut score, mut turns) = (0.0, 0);
            let mut reads = String::new();
            let mut lucky = 0f64; let mut lst = salamence::net::Store::new(); let mut xr = Xoshiro::new(seed.wrapping_mul(104_729).wrapping_add(g as u64) ^ 0x10c4);
            for game in 0..2 {
                // game 0: A has team x and is side 0; game 1: A has team y and is side 1
                let mut pl = [make(&a[1 + game], r.next_u64()), make(&a[2 - game], r.next_u64())];
                let (s0, s1, s2) = (r.next_u64(), r.next_u64(), r.next_u64());
                let last = if oracle(&pl[0]) { 0 } else { 1 };
                let b0 = Battle::new([&teams[x].1, &teams[y].1]);
                let mut picks = fours;
                if !same { for s in [1 - last, last] { let known = picks[1 - s]; picks[s] = match &mut pl[s] { P::C(c) => c.preview(&b0, s, Some(known)), P::S(c) => c.preview(&b0, s), P::O(o) => o.team_preview(&b0, s) } } }
                let mut b = preview::start(&b0, picks, s0);
                let mut gr = Xoshiro::new(s1);
                let mut lr = Xoshiro::new(s2);
                let mut k = Known::start(&b);
                let six = [&teams[x].1[..], &teams[y].1[..]];
                // gs[s]: what side 1-s guesses of side s
                let gs = [0, 1].map(|s| { let l = level(&pl[1 - s]).unwrap_or(Level { sets: 1.0, back: 1.0, n: 1 }); Guess::new(pool, six[s], picks[s], l, &mut lr) });
                // how each side pictures what the other thinks of it: with nothing but the pool
                let mir = [0, 1].map(|s| Guess::new(pool, six[s], picks[s], match &pl[s] { P::C(c) => c.bl, _ => Level { sets: 0.0, back: 0.0, n: 1 } }, &mut lr));
                let mut n = 0;
                // the shadows' own dice come from the pair alone, so the game is the same with and without them
                let mut sr = Xoshiro::new(seed.wrapping_mul(15_485_863).wrapping_add((2 * g + game) as u64));
                // sh[0]: the seats' own spec again, one short; then each SPEC
                let mut sh: Vec<[Vec<lab::sal::Sw>; 2]> = if shade.is_empty() { vec![] } else { assert_eq!(a[1], a[2]); std::iter::once((a[1].as_str(), times - 1)).chain(shade.iter().map(|x| (*x, times))).map(|(x, k)| [0, 1].map(|_| (0..k).map(|_| lab::sal::Sw::new(x, sr.next_u64())).collect())).collect() };
                let mut tally = vec![[(0usize, 0f64, vec![0f64; eyes.len()]), (0, 0.0, vec![0f64; eyes.len()])]; shade.len()];
                while !b.ended && n < 300 {
                    n += 1;
                    let mut ch = [b.legal_choices(0, true)[0], b.legal_choices(1, true)[0]];
                    for s in [1 - last, last] {
                        let real = if s == last { Some(ch[1 - s]) } else { None };
                        ch[s] = match &mut pl[s] { P::C(c) => c.choose(&b, s, Some((&gs[1 - s], &mir[s])), &k, real), P::S(c) => c.choose(&b, s, &gs[1 - s], &k), P::O(o) => o.choose(&b, s) };
                    }
                    if !sh.is_empty() {
                        let seeds: Vec<u64> = (0..32).map(|_| sr.next_u64()).collect(); let free = [0, 1].map(|s| b.legal_choices(s, false).len() > 1);
                        let mut made: Vec<[Vec<Choice>; 2]> = sh.iter_mut().map(|two| { let mut o = [vec![], vec![]]; for s in 0..2 { if free[s] { for x in two[s].iter_mut() { o[s].push(x.choose(&b, s, &gs[1 - s], &k)); x.observe(ch[1 - s]) } } } o }).collect();
                        for s in 0..2 { made[0][s].push(ch[s]) }
                        let mut known: Vec<([Choice; 2], Vec<f64>)> = vec![];
                        let mut worth = |c: [Choice; 2]| -> Vec<f64> {
                            if let Some(x) = known.iter().find(|x| x.0 == c) { return x.1.clone(); }
                            let l: Vec<Battle> = seeds.iter().map(|&x| { let mut z = b; z.choose(&mut Ctx::new(&mut Xoshiro::new(x)), c); z }).collect();
                            let v: Vec<f64> = eyes.iter_mut().map(|e| e.mean(&l)).collect(); known.push((c, v.clone())); v
                        };
                        for s in 0..2 { if !free[s] { continue; }
                            let mut against = |own: &[Choice]| -> Vec<f64> { let mut t = vec![]; for &x in own { for &y in &made[0][1 - s] { let v = worth(if s == 0 { [x, y] } else { [y, x] }); if t.is_empty() { t = v } else { for (a, b) in t.iter_mut().zip(v) { *a += b } } } } let n = (own.len() * made[0][1 - s].len()) as f64; t.iter().map(|x| if s == 0 { x / n } else { 1.0 - x / n }).collect() };
                            let was = against(&made[0][s]);
                            for q in 1..made.len() {
                                let is = against(&made[q][s]); let y = &mut tally[q - 1][s]; y.0 += 1;
                                y.1 += made[q][s].iter().map(|x| made[0][s].iter().filter(|z| *z != x).count()).sum::<usize>() as f64 / (times * times) as f64;
                                for ((t, i), w) in y.2.iter_mut().zip(is).zip(&was) { *t += 100.0 * (i - w) }
                            }
                        }
                    }
                    for s in 0..2 { let c = ch[1 - s]; match &mut pl[s] { P::C(z) => { if b.request == RequestKind::Move { if let Some(d) = z.read(c) { if s == game { reads.push_str(&format!(" {d:.4}")) } } } } P::S(z) => z.observe(c), P::O(o) => o.observe(&b, s, c) } }
                    let was = b;
                    b.choose(&mut Ctx::new(&mut gr), ch);
                    if let Some(net) = luck {
                        if lst.full() { lst = salamence::net::Store::new() }
                        let mut o = vec![b]; for _ in 0..64 { let mut z = was; let mut dr = Xoshiro::new(xr.next_u64()); z.choose(&mut Ctx::new(&mut dr), ch); o.push(z) }
                        let v: Vec<f64> = o.iter().map(|z| if z.ended { match z.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 } } else { net.value(z, &mut lst) as f64 }).collect();
                        let l = v[0] - v[1..].iter().sum::<f64>() / 64.0; lucky += if game == 0 { l } else { -l };
                    }
                    k.after(&was, &b);
                }
                if let Some(f) = dark { let mut f = f.lock().unwrap(); for (q, two) in tally.iter().enumerate() { for s in 0..2 { let y = &two[s]; writeln!(f, "{g} {game} {s} {q} {} {:.3} {}", y.0, y.1, y.2.iter().map(|x| format!("{x:.4}")).collect::<Vec<_>>().join(" ")).unwrap() } } }
                let w0 = match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 };
                score += if game == 0 { w0 } else { 1.0 - w0 };
                turns += b.turn as usize;
                let mut t = tal.lock().unwrap();
                for s in 0..2 { if let P::C(c) = &pl[s] { let who = if s == game { 0 } else { 1 }; for i in 0..24 { t[who][i] += c.t[i] } } }
                for s in 0..2 { if let P::S(c) = &pl[s] { let who = if s == game { 0 } else { 1 }; let mut q = swt.lock().unwrap(); for i in 0..6 { q[who][i] += c.t[i] } } }
            }
            writeln!(out.lock().unwrap(), "{g} {} {turns}{}", score / 2.0, if luck.is_some() { format!(" L{:.5}", lucky / 2.0) } else if std::env::var("READS").is_ok() { reads } else { String::new() }).unwrap();
            res.lock().unwrap().push((score / 2.0, turns));
        }
    }); });
    let v = res.into_inner().unwrap();
    let n = v.len() as f64;
    let m = v.iter().map(|x| x.0).sum::<f64>() / n;
    let se = (v.iter().map(|x| (x.0 - m).powi(2)).sum::<f64>() / (n - 1.0).max(1.0) / n).sqrt();
    println!("{} | {}: {:.1}% ± {:.1} ({} games, {:.1} turns, {:.0} s)", a[1], a[2], 100.0 * m, 196.0 * se, v.len() * 2, v.iter().map(|x| x.1).sum::<usize>() as f64 / (2.0 * n), t0.elapsed().as_secs_f64());
    for (w, t) in swt.into_inner().unwrap().iter().enumerate() { if t[0] > 0.0 { println!("  {}: {:.0} steps, {:.1} worlds and {:.2} s a turn; {:.0} searches a preview", ["A", "B"][w], t[1] / t[0], t[2] / t[0], t[3] / t[0], t[5] / t[4].max(1.0)) } }
    let mx = [0, 1].map(|i| metagross::player::MIXED[i].load(std::sync::atomic::Ordering::Relaxed));
    if mx[0] > 0 { println!("  mixp drew on {:.1}% of {} move decisions", 100.0 * mx[1] as f64 / mx[0] as f64, mx[0]) }
    for (w, t) in tal.into_inner().unwrap().iter().enumerate() {
        let q = |a: usize, b: usize| t[a] / t[b].max(1.0);
        let who = ["A", "B"][w];
        if t[4] > 0.0 { println!("  {who} guesses: item {:.3}, unseen move {:.3}, whole set {:.3}, a back Pokémon {:.3}", q(1, 0), q(3, 2), q(5, 4), q(7, 6)) }
        if t[8] > 0.0 { println!("  {who} told: log chance of what came {:.3} before, {:.3} after (+{:.3}); first guess right {:.3} before, {:.3} after ({} turns)", q(9, 8), q(10, 8), q(10, 8) - q(9, 8), q(11, 8), q(12, 8), t[8]) }
        if t[13] > 0.0 { println!("  {who}: their choice was off the menu in {:.1}% of {} positions", 100.0 * q(14, 13), t[13]) }
        if t[15] > 0.0 { let (m, s) = (q(16, 15), q(17, 15)); println!("  {who} was read: {:+.4} a turn, spread {:.4}, {} turns", m, (s - m * m).sqrt(), t[15]) }
        if t[18] > 0.0 { println!("  {who} told plans: log chance {:.3} before, {:.3} after; first guess right {:.3} before, {:.3} after", q(19, 18), q(20, 18), q(21, 18), q(22, 18)) }
    }
}
