//! Metagross as a player inside the simulator (both sides' sets open), for self-play checks and quick matches:
//! `mg:NET:key=value:...`. NET is a network file, or `rules` for the rules of thumb that start the first round.
//! Keys: ms, steps, mine, theirs, inner, explore, widen, depth, floor (default 0.15: drawn from the strategy's choices of at least that share; 1: always the likeliest, which an opponent with a copy of us can read), pv (preview ms),
//! pfloor, psteps (steps of a preview cell's search), policy (no search: the priors alone), nokeep (a new node's choices from a
//! network pass of their own, as before the batch kept its tokens), nomemo (features without the memory of damage numbers).
use crate::judge::*;
use crate::net::Net;
use crate::wide::Net as Wide;
use crate::preview;
use crate::search::*;
use std::collections::HashMap;
use std::sync::{Mutex, OnceLock};
use std::time::Duration;
use vgc::rng::Xoshiro;
use vgc::search::player::Player;
use vgc::sim::choice::{Choice, TeamChoice};
use vgc::state::*;

/// Which network a file holds: 64 wide, 128 wide or with pair facts (a file that can't be read is left to `net` to complain about).
fn kind(path: &str) -> u8 { static N: OnceLock<Mutex<HashMap<String, u8>>> = OnceLock::new(); *N.get_or_init(Default::default).lock().unwrap().entry(path.to_string()).or_insert_with(|| if crate::net::tensors(path).is_ok_and(|t| t.contains_key("rel")) { 2 } else { (crate::net::width(path) == Some(crate::wide::D)) as u8 }) }
pub fn pairs(path: &str) -> &'static crate::pairs::Pairs {
    static N: OnceLock<Mutex<HashMap<String, &'static crate::pairs::Pairs>>> = OnceLock::new();
    let mut m = N.get_or_init(Default::default).lock().unwrap();
    m.entry(path.to_string()).or_insert_with(|| Box::leak(Box::new(crate::pairs::Pairs::load(path).unwrap_or_else(|e| panic!("{e}")))))
}
pub fn wide(path: &str) -> &'static Wide {
    static N: OnceLock<Mutex<HashMap<String, &'static Wide>>> = OnceLock::new();
    let mut m = N.get_or_init(Default::default).lock().unwrap();
    m.entry(path.to_string()).or_insert_with(|| Box::leak(Box::new(Wide::load(path).unwrap_or_else(|e| panic!("{e}")))))
}
pub fn net(path: &str) -> &'static Net {
    static N: OnceLock<Mutex<HashMap<String, &'static Net>>> = OnceLock::new();
    let mut m = N.get_or_init(Default::default).lock().unwrap();
    m.entry(path.to_string()).or_insert_with(|| Box::leak(Box::new(Net::load(path).unwrap_or_else(|e| panic!("{e}")))))
}
/// Habits learned in this process, by the learner's name.
pub fn habits() -> &'static Mutex<HashMap<String, crate::habit::Habit>> { static H: OnceLock<Mutex<HashMap<String, crate::habit::Habit>>> = OnceLock::new(); H.get_or_init(Default::default) }
/// The judge a name stands for.
pub fn judge(name: &str) -> Box<dyn Judge + Send> { if name == "rules" { return Box::new(Rules { n: 0 }); } match kind(name) { 2 => Box::new(NetJudge::new(pairs(name))), 1 => Box::new(NetJudge::new(wide(name))), _ => Box::new(NetJudge::new(net(name))) } }

pub struct Mg { pub judge: Box<dyn Judge + Send>, pub p: Params, pub floor: f32, /** `rel=`, `sharp=`: see `search::take_with`. */ pub rel: f32, pub sharp: f32, /** `near=D`: see `search::take_near`. */ pub near: f32, /** `tiep=B`, `tiem=B`: see `search::take_tie` (by first guesses, by the win chance against the opponent's first guesses). */ pub tiep: f32, pub tiem: f32, pub pfloor: f32, pub pv: u64, pub psteps: usize, pub pm: usize, pub policy: bool, r: Xoshiro, last: Option<f32>,
    /// `habit=CAP`: learn the opponent's habits (`habit.rs`), kept for the whole run under this player's own settings, and let them weigh at most CAP.
    pub cap: f32, key: String,
    /// `people=NET:plean=S:pown=O`: share S of the opponent is expected to choose as NET (a network of people's choices; `ladder`: this folder's `nets/ladder.bin`) says, mixed with share O of our own first guesses.
    pub people: Option<Box<dyn Judge + Send>>, pub plean: f32, pub pown: f32 }
impl Mg {
    pub fn new(spec: &str, seed: u64) -> Mg {
        let mut it = spec.split(':'); it.next();
        let mut s = Mg { judge: judge(it.next().expect("a network")), p: Params::default(), floor: 0.15, rel: 0.0, sharp: 1.0, near: 0.0, tiep: 0.0, tiem: 0.0, pfloor: 0.15, pv: 0, psteps: 24, pm: 10, policy: false, r: Xoshiro::new(seed), last: None, cap: 0.0, key: spec.to_string(), people: None, plean: 0.3, pown: 0.5 };
        s.p.time = Duration::from_millis(100);
        for kv in it {
            let (k, v) = kv.split_once('=').unwrap_or((kv, "1"));
            let f = || v.parse::<f32>().unwrap_or_else(|_| panic!("{kv}"));
            if k == "people" { s.people = Some(judge(if v == "ladder" { concat!(env!("CARGO_MANIFEST_DIR"), "/nets/ladder.bin") } else { v })); continue; }
            match k { "plean" => s.plean = f(), "pown" => s.pown = f(), "ms" => s.p.time = Duration::from_millis(f() as u64), "steps" => { s.p.steps = f() as usize; s.p.time = Duration::from_secs(60) } "mine" => s.p.mine = f() as usize, "theirs" => s.p.theirs = f() as usize, "inner" => s.p.inner = f() as usize,
                "explore" => s.p.explore = f(), "exact" => s.judge.exact(true), "nokeep" => s.judge.keep(false), "nomemo" => s.judge.memo(false), "lean" => s.p.lean = f(), "share" => s.p.share = f(), "alt" => s.p.alt = f(), "rel" => s.rel = f(), "near" => s.near = f(), "tiep" => s.tiep = f(), "tiem" => s.tiem = f(), "sharp" => s.sharp = f(), "ralt" => s.p.ralt = f(), "anchor" => s.p.anchor = f(), "widen" => s.p.widen = f(), "depth" => s.p.depth = f() as usize, "floor" => s.floor = f(), "pfloor" => s.pfloor = f(), "pv" => s.pv = f() as u64, "psteps" => s.psteps = f() as usize, "policy" => s.policy = true, "habit" => s.cap = f(), "pm" => s.pm = f() as usize, "pblend" => s.p.pblend = f(), "rp" => s.pv = u64::MAX, _ => panic!("unknown setting {kv}") }
        }
        s
    }
}
impl Mg {
    /// What people would choose for the side `foe` in each world, as `Search::people` wants it. Empty without `people=`.
    pub fn people(&mut self, worlds: &[(f32, Battle)], foe: usize) -> Vec<(Vec<Choice>, Vec<f32>)> {
        let Some(h) = self.people.as_mut() else { return vec![] };
        worlds.iter().map(|w| {
            let (a, own) = (h.see(&w.1, true), self.judge.see(&w.1, true));
            let q = a.prior[foe].iter().zip(&own.prior[foe]).map(|(x, y)| (1.0 - self.pown) * x + self.pown * y).collect();
            (a.legal[foe].clone(), q)
        }).collect()
    }
    /// The choice to play from what a search found, by this player's settings.
    pub fn pick(&mut self, f: &Found) -> Choice {
        if self.tiep > 0.0 { return take_tie(&f.mix, &f.prior, self.tiep); }
        if self.tiem > 0.0 { return take_tie(&f.mix, &f.model, self.tiem); }
        take_near(&f.mix, &f.each, self.floor, self.rel, self.sharp, self.near, &mut self.r)
    }
}
impl Player for Mg {
    fn name(&self) -> String { "metagross".into() }
    fn choose(&mut self, b: &Battle, side: usize) -> Choice {
        let l = b.legal_choices(side, true);
        if l.len() == 1 { return l[0]; }
        if self.policy { let s = self.judge.see(b, true); let m: Vec<(Choice, f32)> = s.legal[side].iter().copied().zip(s.prior[side].iter().copied()).collect(); return take(&m, self.floor, &mut self.r); }
        let seed = self.r.next_u64();
        let people = if self.plean > 0.0 { self.people(&[(1.0, *b)], 1 - side) } else { vec![] };
        let mut se = Search::new(self.judge.as_mut(), self.p.clone(), seed);
        if !people.is_empty() { se.people = people; se.plean = self.plean; }
        if self.cap > 0.0 { se.habit = Some(habits().lock().unwrap().entry(self.key.clone()).or_default().clone()); se.cap = self.cap; }
        let f = se.run(&[(1.0, *b)], side, None);
        self.last = Some(f.value);
        self.pick(&f)
    }
    fn team_preview(&mut self, b: &Battle, side: usize) -> TeamChoice {
        if self.pv == u64::MAX { return vgc::search::player::random_preview(b.sides[side].n as usize, &mut self.r); }
        let mut p = self.p.clone(); p.steps = self.psteps; p.mine = self.pm; p.theirs = self.pm;
        let seed = self.r.next_u64();
        let f = preview::preview(self.judge.as_mut(), &[(1.0, *b)], side, Duration::from_millis(self.pv), &p, 0, seed);
        preview::take(&f.mix, self.pfloor, &mut self.r)
    }
    fn observe(&mut self, b: &Battle, side: usize, opp: Choice) {
        if self.cap <= 0.0 || b.request != RequestKind::Move { return; }
        let foe = 1 - side;
        let s = self.judge.see(b, true);
        let (legal, of) = crate::habit::facts(b, foe);
        if legal != s.legal[foe] { return; }
        let hit: Vec<bool> = legal.iter().map(|c| *c == opp).collect();
        habits().lock().unwrap().entry(self.key.clone()).or_default().learn(&s.prior[foe], &of, &hit);
    }
    fn rng(&mut self) -> &mut Xoshiro { &mut self.r }
    fn last_value(&self) -> Option<f32> { self.last }
}
