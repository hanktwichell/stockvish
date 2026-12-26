//! Metagross as a player inside the simulator (both sides' sets open), for self-play checks and quick matches:
//! `mg:NET:key=value:...`. NET is a network file, or `rules` for the rules of thumb that start the first round.
//! Keys: ms, steps, mine, theirs, inner, explore, widen, depth, floor (default 0.15: drawn from the strategy's choices of at least that share; 1: always the likeliest, which an opponent with a copy of us can read), pv (preview ms),
//! pfloor, psteps (steps of a preview cell's search), policy (no search: the priors alone), nokeep (a new node's choices from a
//! network pass of their own, as before the batch kept its tokens), nomemo (features without the memory of damage numbers).
use crate::judge::*;
use crate::net::Net;
use crate::preview;
use crate::search::*;
use std::collections::HashMap;
use std::sync::{Mutex, OnceLock};
use std::time::Duration;
use vgc::rng::Xoshiro;
use vgc::search::player::Player;
use vgc::sim::choice::{Choice, TeamChoice};
use vgc::state::*;

pub fn net(path: &str) -> &'static Net {
    static N: OnceLock<Mutex<HashMap<String, &'static Net>>> = OnceLock::new();
    let mut m = N.get_or_init(Default::default).lock().unwrap();
    m.entry(path.to_string()).or_insert_with(|| Box::leak(Box::new(Net::load(path).unwrap_or_else(|e| panic!("{e}")))))
}
/// Habits learned in this process, by the learner's name.
pub fn habits() -> &'static Mutex<HashMap<String, crate::habit::Habit>> { static H: OnceLock<Mutex<HashMap<String, crate::habit::Habit>>> = OnceLock::new(); H.get_or_init(Default::default) }
/// The judge a name stands for.
pub fn judge(name: &str) -> Box<dyn Judge + Send> { if name == "rules" { Box::new(Rules { n: 0 }) } else { Box::new(NetJudge::new(net(name))) } }

pub struct Mg { pub judge: Box<dyn Judge + Send>, pub p: Params, pub floor: f32, /** `rel=`, `sharp=`: see `search::take_with`. */ pub rel: f32, pub sharp: f32, /** `pmix=F`: `search::take_protect`; `sure=S`: the likeliest when its share is at least S, the usual draw otherwise. Both off at 0. */ pub pmix: f32, pub sure: f32, /** `near=D`: see `search::take_near`. */ pub near: f32, pub pfloor: f32, pub pv: u64, pub psteps: usize, pub pm: usize, pub policy: bool, r: Xoshiro, last: Option<f32>,
    /// `habit=CAP`: learn the opponent's habits (`habit.rs`), kept for the whole run under this player's own settings, and let them weigh at most CAP.
    pub cap: f32, key: String }
impl Mg {
    pub fn new(spec: &str, seed: u64) -> Mg {
        let mut it = spec.split(':'); it.next();
        let mut s = Mg { judge: judge(it.next().expect("a network")), p: Params::default(), floor: 0.15, rel: 0.0, sharp: 1.0, pmix: 0.0, sure: 0.0, near: 0.0, pfloor: 0.15, pv: 0, psteps: 24, pm: 10, policy: false, r: Xoshiro::new(seed), last: None, cap: 0.0, key: spec.to_string() };
        s.p.time = Duration::from_millis(100);
        for kv in it {
            let (k, v) = kv.split_once('=').unwrap_or((kv, "1"));
            let f = || v.parse::<f32>().unwrap_or_else(|_| panic!("{kv}"));
            match k { "ms" => s.p.time = Duration::from_millis(f() as u64), "steps" => { s.p.steps = f() as usize; s.p.time = Duration::from_secs(60) } "mine" => s.p.mine = f() as usize, "theirs" => s.p.theirs = f() as usize, "inner" => s.p.inner = f() as usize,
                "explore" => s.p.explore = f(), "exact" => s.judge.exact(true), "nokeep" => s.judge.keep(false), "nomemo" => s.judge.memo(false), "lean" => s.p.lean = f(), "alt" => s.p.alt = f(), "rel" => s.rel = f(), "pmix" => s.pmix = f(), "sure" => s.sure = f(), "near" => s.near = f(), "sharp" => s.sharp = f(), "ralt" => s.p.ralt = f(), "anchor" => s.p.anchor = f(), "widen" => s.p.widen = f(), "depth" => s.p.depth = f() as usize, "floor" => s.floor = f(), "pfloor" => s.pfloor = f(), "pv" => s.pv = f() as u64, "psteps" => s.psteps = f() as usize, "policy" => s.policy = true, "habit" => s.cap = f(), "pm" => s.pm = f() as usize, "pblend" => s.p.pblend = f(), "rp" => s.pv = u64::MAX, _ => panic!("unknown setting {kv}") }
        }
        s
    }
}
impl Player for Mg {
    fn name(&self) -> String { "metagross".into() }
    fn choose(&mut self, b: &Battle, side: usize) -> Choice {
        let l = b.legal_choices(side, true);
        if l.len() == 1 { return l[0]; }
        if self.policy { let s = self.judge.see(b, true); let m: Vec<(Choice, f32)> = s.legal[side].iter().copied().zip(s.prior[side].iter().copied()).collect(); return take(&m, self.floor, &mut self.r); }
        let seed = self.r.next_u64();
        let mut se = Search::new(self.judge.as_mut(), self.p.clone(), seed);
        if self.cap > 0.0 { se.habit = Some(habits().lock().unwrap().entry(self.key.clone()).or_default().clone()); se.cap = self.cap; }
        let f = se.run(&[(1.0, *b)], side, None);
        self.last = Some(f.value);
        if self.pmix > 0.0 { return take_protect(&f.mix, b, side, self.pmix, &mut self.r); }
        if self.sure > 0.0 { let top = f.mix.iter().max_by(|a, b| a.1.total_cmp(&b.1)).unwrap(); if top.1 >= self.sure { return top.0; } }
        take_near(&f.mix, &f.each, self.floor, self.rel, self.sharp, self.near, &mut self.r)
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
