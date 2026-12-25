//! Metagross as a player inside the simulator (both sides' sets open), for self-play checks and quick matches:
//! `mg:NET:key=value:...`. NET is a network file, or `rules` for the rules of thumb that start the first round.
//! Keys: ms, steps, mine, theirs, inner, explore, widen, depth, floor (1: always the likeliest choice), pv (preview ms),
//! pfloor, psteps (steps of a preview cell's search), policy (no search: the priors alone).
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
/// The judge a name stands for.
pub fn judge(name: &str) -> Box<dyn Judge + Send> { if name == "rules" { Box::new(Rules { n: 0 }) } else { Box::new(NetJudge::new(net(name))) } }

pub struct Mg { pub judge: Box<dyn Judge + Send>, pub p: Params, pub floor: f32, pub pfloor: f32, pub pv: u64, pub psteps: usize, pub policy: bool, r: Xoshiro, last: Option<f32> }
impl Mg {
    pub fn new(spec: &str, seed: u64) -> Mg {
        let mut it = spec.split(':'); it.next();
        let mut s = Mg { judge: judge(it.next().expect("a network")), p: Params::default(), floor: 1.0, pfloor: 1.0, pv: 0, psteps: 24, policy: false, r: Xoshiro::new(seed), last: None };
        s.p.time = Duration::from_millis(100);
        for kv in it {
            let (k, v) = kv.split_once('=').unwrap_or((kv, "1"));
            let f = || v.parse::<f32>().unwrap_or_else(|_| panic!("{kv}"));
            match k { "ms" => s.p.time = Duration::from_millis(f() as u64), "steps" => { s.p.steps = f() as usize; s.p.time = Duration::from_secs(60) } "mine" => s.p.mine = f() as usize, "theirs" => s.p.theirs = f() as usize, "inner" => s.p.inner = f() as usize,
                "explore" => s.p.explore = f(), "widen" => s.p.widen = f(), "depth" => s.p.depth = f() as usize, "floor" => s.floor = f(), "pfloor" => s.pfloor = f(), "pv" => s.pv = f() as u64, "psteps" => s.psteps = f() as usize, "policy" => s.policy = true, _ => panic!("unknown setting {kv}") }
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
        let f = Search::new(self.judge.as_mut(), self.p.clone(), seed).run(&[(1.0, *b)], side, None);
        self.last = Some(f.value);
        take(&f.mix, self.floor, &mut self.r)
    }
    fn team_preview(&mut self, b: &Battle, side: usize) -> TeamChoice {
        let mut p = self.p.clone(); p.steps = self.psteps; p.mine = 10; p.theirs = 10;
        let seed = self.r.next_u64();
        let f = preview::preview(self.judge.as_mut(), &[(1.0, *b)], side, Duration::from_millis(self.pv), &p, 0, seed);
        preview::take(&f.mix, self.pfloor, &mut self.r)
    }
    fn rng(&mut self) -> &mut Xoshiro { &mut self.r }
    fn last_value(&self) -> Option<f32> { self.last }
}
