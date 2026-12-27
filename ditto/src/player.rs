//! Ditto as a player for quick matches inside the simulator, where both sides' sets are open.
//! `dit:NET:key=value:...` with ms, steps, mine, theirs, inner, explore, widen, base, floor (1 = always the likeliest),
//! policy (no search: the policy alone). `hum:PEOPLE:...`: a person, see `Hum`.
use crate::net::*;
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
    m.entry(path.to_string()).or_insert_with(|| Box::leak(Box::new(Net::load(path).unwrap_or_else(|e| panic!("{path}: {e}")))))
}

pub struct Dit { pub net: &'static Net, pub p: Params, pub st: Store, pub floor: f32, pub policy: bool, pub people: Option<(&'static Net, Store)>, pub belief: Belief, pub crew: Vec<Crew>, seen: Vec<Vec<(Choice, [f32; 4])>>, r: Xoshiro, last: Option<f32> }
impl Dit {
    pub fn new(spec: &str, seed: u64) -> Dit {
        let mut it = spec.split(':'); it.next();
        let mut s = Dit { net: net(it.next().expect("a network")), p: Params::default(), st: Store::new(), floor: 1.0, policy: false, people: None, belief: Belief::new([0.25, 0.25, 0.25, 0.25], 0.7), crew: vec![], seen: vec![], r: Xoshiro::new(seed), last: None };
        s.p.time = Duration::from_millis(100);
        for kv in it {
            let (k, v) = kv.split_once('=').unwrap_or((kv, "1"));
            let f = || v.parse::<f32>().unwrap_or_else(|_| panic!("{kv}"));
            match k {
                "ms" => s.p.time = Duration::from_millis(f() as u64),
                "steps" => { s.p.steps = f() as usize; s.p.time = Duration::from_secs(60) }
                "mine" => s.p.mine = f() as usize, "theirs" => s.p.theirs = f() as usize, "inner" => s.p.inner = f() as usize,
                "explore" => s.p.explore = f(), "widen" => s.p.widen = f(), "base" => s.p.base = f() as usize, "depth" => s.p.depth = f() as usize, "threads" => s.p.threads = f() as usize,
                "floor" => s.floor = f(), "policy" => s.policy = true, "people" => s.people = Some((net(v), Store::new())),
                "ph" => s.belief.odds[0] = f(), "pe" => s.belief.odds[1] = f(), "ps" => s.belief.odds[2] = f(),
                "sway" => s.p.sway = f(), "cap" => s.belief.cap = f(), "temp" => s.p.temp = f(), "edge" => s.p.edge = f(), "keep" => s.p.keep = f(), "fade" => s.p.fade = f(), "tree" => s.p.tree = f() > 0.0, "habit" => s.p.habit = f(), "oracle" => s.p.oracle = true,
                _ => panic!("unknown setting {kv}"),
            }
        }
        s.belief.odds[3] = (1.0 - s.belief.odds[0] - s.belief.odds[1] - s.belief.odds[2]).max(0.0);
        s
    }
}
impl Player for Dit {
    fn name(&self) -> String { "ditto".into() }
    fn choose(&mut self, b: &Battle, side: usize) -> Choice {
        let l = b.legal_choices(side, false);
        if l.len() == 1 { return l[0]; }
        if self.st.full() { self.st = Store::new() }
        if self.policy { let z = self.net.see(b, &mut self.st); let p = self.net.policy(b, &z, &self.st, side, &l); let m: Vec<(Choice, f32)> = l.into_iter().zip(p).collect(); return take(&m, self.floor, &mut self.r); }
        let mut p = self.p.clone(); p.types = self.belief.types();
        let mut z = Search::new(self.net, &mut self.st, p, self.r.next_u64());
        if let Some((n, st)) = self.people.as_mut() { z.people = Some((*n, st)) }
        z.crew = Some(&mut self.crew);
        let f = z.run(&[(1.0, *b)], side, None);
        self.last = Some(f.value); self.seen = f.types;
        take(&f.mix, self.floor, &mut self.r)
    }
    /// The first six in the order dealt: these games have no preview.
    fn team_preview(&mut self, b: &Battle, side: usize) -> TeamChoice { let mut t = [0u8; 4]; for i in 0..4.min(b.sides[side].n as usize) { t[i] = i as u8 } TeamChoice(t) }
    fn observe(&mut self, _: &Battle, _: usize, c: Choice) { for m in std::mem::take(&mut self.seen) { self.belief.saw(&[(1.0, &m)], |x| *x == c) } }
    fn rng(&mut self) -> &mut Xoshiro { &mut self.r }
    fn last_value(&self) -> Option<f32> { self.last }
}

thread_local! {
    /// What this thread's last choice was drawn from, when its player says (the arena's `$LUCK`).
    pub static DRAWN: std::cell::RefCell<Vec<(Choice, f32)>> = const { std::cell::RefCell::new(vec![]) };
}
/// Someone who plays like the ladder's people: `hum:PEOPLE:net=NET[:beta=B]`. Draws a choice from what people find likely, tilted to what looks good a turn
/// ahead (`beta`, in log-odds a twentieth of win chance). `lab.py`'s fit to real replies: 0.94 of the policy's logarithm and 0.32.
pub struct Hum { people: &'static Net, net: &'static Net, st: Store, sp: Store, beta: f32, r: Xoshiro }
impl Hum {
    pub fn new(spec: &str, seed: u64) -> Hum {
        let mut it = spec.split(':'); it.next(); let people = net(it.next().expect("a network")); let (mut own, mut beta) = (people, 0.32);
        for kv in it { match kv.split_once('=') { Some(("net", v)) => own = net(v), Some(("beta", v)) => beta = v.parse().expect("beta"), _ => panic!("unknown setting {kv}") } }
        Hum { people, net: own, st: Store::new(), sp: Store::new(), beta, r: Xoshiro::new(seed) }
    }
}
impl Player for Hum {
    fn name(&self) -> String { "person".into() }
    fn choose(&mut self, b: &Battle, side: usize) -> Choice { let l = b.legal_choices(side, false); self.among(b, side, l) }
    fn team_preview(&mut self, b: &Battle, side: usize) -> TeamChoice { let mut t = [0u8; 4]; for i in 0..4.min(b.sides[side].n as usize) { t[i] = i as u8 } TeamChoice(t) }
    fn rng(&mut self) -> &mut Xoshiro { &mut self.r }
}
impl Hum {
    /// A choice among these.
    pub fn among(&mut self, b: &Battle, side: usize, l: Vec<Choice>) -> Choice {
        const LOOK: usize = 8;
        if l.len() == 1 { return l[0]; }
        if self.st.full() { self.st = Store::new() } if self.sp.full() { self.sp = Store::new() }
        let z = self.people.see(b, &mut self.sp); let p = self.people.policy(b, &z, &self.sp, side, &l);
        let mut m: Vec<(Choice, f32)> = l.into_iter().zip(p).collect();
        if self.beta > 0.0 {
            m.sort_by(|a, b| b.1.total_cmp(&a.1)); m.truncate(16);
            let o = b.legal_choices(1 - side, false); let q: Vec<(Choice, f32)> = o.iter().copied().zip(self.people.policy(b, &z, &self.sp, 1 - side, &o)).collect();
            let look: Vec<(Choice, u64)> = (0..LOOK).map(|_| (take(&q, 0.0, &mut self.r), self.r.next_u64())).collect();
            let mut out = Vec::with_capacity(m.len() * LOOK);
            for (c, _) in &m { for (d, g) in &look { let mut t = *b; t.choose(&mut vgc::sim::Ctx::new(&mut Xoshiro::new(*g)), if side == 0 { [*c, *d] } else { [*d, *c] }); out.push(t) } }
            let v = self.net.values(&out.iter().collect::<Vec<_>>(), &mut self.st);
            let v: Vec<f32> = out.iter().zip(v).map(|(b, v)| { let v = if b.ended { match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 } } else { v }; if side == 0 { v } else { 1.0 - v } }).collect();
            let mut s: Vec<f32> = m.iter().enumerate().map(|(i, x)| 0.94 * x.1.max(1e-6).ln() + self.beta * v[i * LOOK..(i + 1) * LOOK].iter().sum::<f32>() / LOOK as f32 / 0.05).collect();
            softmax(&mut s); for (x, y) in m.iter_mut().zip(s) { x.1 = y }
        }
        let c = take(&m, 0.0, &mut self.r); DRAWN.set(m); c
    }
}
pub fn from_spec(spec: &str, seed: u64) -> Box<dyn Player> { if spec.starts_with("dit:") { Box::new(Dit::new(spec, seed)) } else if spec.starts_with("hum:") { Box::new(Hum::new(spec, seed)) } else { vgc::search::player::from_spec(spec, seed) } }
