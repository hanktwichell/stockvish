//! Salamence as a player for quick matches inside the simulator, where both sides' sets are open.
//! `sal:NET:key=value:...` with ms, steps, mine, theirs, inner, explore, widen, base, floor (1 = always the likeliest),
//! pv (preview ms), pvnet (another network for the preview), pfloor, policy=1 (no search: the policy alone).
use crate::habit::Habit;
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
    m.entry(format!("{} {path}", crate::big::eight())).or_insert_with(|| Box::leak(Box::new(Net::load(path).unwrap_or_else(|e| panic!("{path}: {e}")))))
}

/// The second opinion's network, with 8-bit weights or not whatever the others have.
fn top_net(eight: bool, path: &str) -> &'static Net { let was = crate::big::EIGHT.get(); crate::big::EIGHT.set(eight); let n = net(path); crate::big::EIGHT.set(was); n }

pub struct Sal { pub net: &'static Net, pub p: Params, pub st: Store, pub floor: f32, pub pfloor: f32, pub pv: u64, pub psub: usize, pub policy: bool, pub judge: usize, pub people: Option<(&'static Net, Store)>, pub grid: bool, pub wide: Option<(&'static Net, Store)>, pub look: Option<(&'static Net, Store)>, pub lshare: f32, pub top: Option<(&'static Net, Store)>, pub belief: Belief, pub habit: Option<Habit>, seen: Vec<Vec<(Choice, [f32; 4])>>, r: Xoshiro, last: Option<f32> }
impl Sal {
    pub fn new(spec: &str, seed: u64) -> Sal {
        let mut it = spec.split(':'); it.next();
        // w8=1: 8-bit weights for every network; w8=battle: for the battle network only
        let all = spec.split(':').any(|x| x == "w8=1") || std::env::var("SAL_EIGHT").map_or(false, |x| x != "0");
        crate::big::EIGHT.set(all || spec.split(':').any(|x| x == "w8=battle"));
        let battle = net(it.next().expect("a network"));
        crate::big::EIGHT.set(all);
        let mut s = Sal { net: battle, p: Params::default(), st: Store::new(), floor: 1.0, pfloor: 1.0, pv: 0, psub: 0, policy: false, judge: 0, people: None, grid: false, wide: None, look: None, lshare: 0.3, top: None, belief: Belief::new([0.25, 0.25, 0.25, 0.25], 0.7), habit: None, seen: vec![], r: Xoshiro::new(seed), last: None };
        s.p.time = Duration::from_millis(100);
        for kv in it {
            let (k, v) = kv.split_once('=').unwrap_or((kv, "1"));
            let f = || v.parse::<f32>().unwrap_or_else(|_| panic!("{kv}"));
            match k { "ms" => s.p.time = Duration::from_millis(f() as u64), "steps" => { s.p.steps = f() as usize; s.p.time = Duration::from_secs(60) } "mine" => s.p.mine = f() as usize, "theirs" => s.p.theirs = f() as usize, "inner" => s.p.inner = f() as usize,
                "explore" => s.p.explore = f(), "widen" => s.p.widen = f(), "base" => s.p.base = f() as usize, "depth" => s.p.depth = f() as usize, "floor" => s.floor = f(), "pfloor" => s.pfloor = f(), "pv" => s.pv = f() as u64, "psub" => s.psub = f() as usize, "policy" => s.policy = true, "people" => s.people = Some((net(if v == "ladder" { concat!(env!("CARGO_MANIFEST_DIR"), "/nets/ladder.bin") } else { v }), Store::new())), "pvnet" => s.wide = Some((net(if v == "own" { concat!(env!("CARGO_MANIFEST_DIR"), "/nets/v15-preview.bin") } else { v }), Store::new())), "look" => s.look = Some((net(v), Store::new())), "lshare" => s.lshare = f(), "top" => s.top = Some((top_net(spec.split(':').any(|x| x == "t8=1"), match v { "own" => concat!(env!("CARGO_MANIFEST_DIR"), "/nets/v15-preview.bin"), "wide" => concat!(env!("CARGO_MANIFEST_DIR"), "/nets/v18-wide.bin"), _ => v }), Store::new())), "tw" => s.p.tw = f(), "tc" => s.p.tc = f() > 0.0, "tk" => s.p.tk = f(), "td" => s.p.td = f() as usize, "tm" => s.p.tm = f() > 0.0, "sib" => s.p.sib = f(), "sk" => s.p.sk = f(), "ph" => s.belief.odds[0] = f(), "pe" => s.belief.odds[1] = f(), "ps" => s.belief.odds[2] = f(), "plean" => s.p.plean = f(), "learn" => s.p.learn = f() > 0.0, "wont" => s.p.wont = f(), "pgames" => s.p.pgames = f(), "pmost" => s.p.pmost = f(), "pn" => s.p.pn = f() as usize, "pvgrid" => s.grid = f() > 0.0, "w8" => (), "t8" => (), "habit" => s.habit = Some(Habit::load(if v == "ladder" { concat!(env!("CARGO_MANIFEST_DIR"), "/nets/habit.json") } else { v }).unwrap_or_else(|e| panic!("{v}: {e}"))), "sway" => s.p.sway = f(), "cap" => s.belief.cap = f(), "temp" => s.p.temp = f(), "judge" => s.judge = f() as usize, "oracle" => s.p.oracle = true, _ => panic!("unknown setting {kv}") }
        }
        s.belief.odds[3] = (1.0 - s.belief.odds[0] - s.belief.odds[1] - s.belief.odds[2]).max(0.0);
        s
    }
}
impl Player for Sal {
    fn name(&self) -> String { "salamence".into() }
    fn choose(&mut self, b: &Battle, side: usize) -> Choice {
        let l = b.legal_choices(side, false);
        if l.len() == 1 { return l[0]; }
        if self.policy { let z = self.net.see(b, &mut self.st); let p = self.net.policy(b, &z, &self.st, side, &l); let m: Vec<(Choice, f32)> = l.into_iter().zip(p).collect(); return take(&m, self.floor, &mut self.r); }
        let mut j = Playouts { net: self.net, k: self.judge, r: Xoshiro::new(self.r.next_u64()) };
        let mut p = self.p.clone(); p.types = self.belief.types();
        let mut z = Search::new(self.net, &mut self.st, p, self.r.next_u64());
        if self.judge > 0 { z.judge = Some(&mut j) }
        if let Some((n, st)) = self.people.as_mut() { z.people = Some((*n, st)) }
        if let Some((n, st)) = self.top.as_mut() { z.top = Some((*n, st)) }
        let f = z.run(&[(1.0, *b)], side, None);
        self.last = Some(f.value); self.seen = f.types;
        take(&f.mix, self.floor, &mut self.r)
    }
    fn team_preview(&mut self, b: &Battle, side: usize) -> TeamChoice {
        let mut p = self.p.clone(); p.steps = 40; p.mine = 12; p.theirs = 12; p.time = Duration::from_millis(200);
        let (n, st, w) = match self.wide.as_mut() { Some((n, st)) if !self.grid => (*n, st, None), w => (self.net, &mut self.st, w.map(|(n, st)| (*n, st))) };
        let f = crate::preview::preview(n, st, &[(1.0, *b)], side, Duration::from_millis(self.pv), &p, self.psub, self.r.next_u64(), None, self.habit.as_ref(), w, self.look.as_mut().map(|(n, st)| (self.lshare, &**n, st)));
        crate::preview::take(&f.mix, self.pfloor, &mut self.r)
    }
    fn observe(&mut self, _: &Battle, _: usize, c: Choice) { for m in std::mem::take(&mut self.seen) { self.belief.saw(&[(1.0, &m)], |x| *x == c) } }
    fn rng(&mut self) -> &mut Xoshiro { &mut self.r }
    fn last_value(&self) -> Option<f32> { self.last }
}
pub fn from_spec(spec: &str, seed: u64) -> Box<dyn Player> { if spec.starts_with("sal:") { Box::new(Sal::new(spec, seed)) } else { vgc::search::player::from_spec(spec, seed) } }

#[cfg(test)]
mod tests {
    /// The second opinion changes nothing but what it is asked for: without a share and without menus the play is the same.
    #[test]
    fn a_second_opinion_without_a_share_changes_nothing() {
        use super::*; use crate::search::Search;
        let n = |x: &str| format!("{}/nets/{x}.bin", env!("CARGO_MANIFEST_DIR"));
        let teams = vgc::team::parse_team_file(&std::fs::read_to_string(concat!(env!("CARGO_MANIFEST_DIR"), "/teams/dev.txt")).unwrap()).unwrap();
        let mut b = Battle::new([&teams[0].1, &teams[1].1]);
        let o = crate::preview::options(6); b.team_preview(&mut vgc::sim::Ctx::new(&mut Xoshiro::new(3)), [o[0], o[1]]);
        let run = |w: &str| { let mut s = Sal::new(&format!("sal:{}:steps=60:top=own{w}", n("v17-battle")), 1); let mut p = s.p.clone(); p.types = [0.0; 3];
            let mut z = Search::new(s.net, &mut s.st, p, 5); let (n, st) = s.top.as_mut().unwrap(); z.top = Some((*n, st)); let f = z.run(&[(1.0, b)], 0, None); (f.value, f.mix.iter().map(|x| x.1).collect::<Vec<_>>()) };
        let plain = { let mut s = Sal::new(&format!("sal:{}:steps=60", n("v17-battle")), 1); let p = s.p.clone(); let f = Search::new(s.net, &mut s.st, p, 5).run(&[(1.0, b)], 0, None); (f.value, f.mix.iter().map(|x| x.1).collect::<Vec<_>>()) };
        assert_eq!(run(":tw=0:tm=0"), plain);
        let with = run(":tw=0.5"); assert_ne!(with, plain); assert!(with.0 > 0.0 && with.0 < 1.0);
    }
    /// `w8=battle` rounds the battle network alone: the same file is a different network from `w8=1`'s only for the others.
    #[test]
    fn eight_bits_for_the_battle_network_only() {
        let n = |x: &str| format!("{}/nets/{x}.bin", env!("CARGO_MANIFEST_DIR"));
        let of = |w: &str| { let s = super::Sal::new(&format!("sal:{}:pvnet={}{w}", n("v17-battle"), n("v17-battle")), 1); (s.net as *const _ as usize, s.wide.unwrap().0 as *const _ as usize) };
        let (none, battle, all) = (of(""), of(":w8=battle"), of(":w8=1"));
        assert_eq!(none.0, none.1); assert_eq!(battle.1, none.1); assert_eq!(all.0, all.1); assert_eq!(battle.0, all.0);
        if std::is_x86_feature_detected!("avx512vnni") && std::is_x86_feature_detected!("avx512bw") { assert_ne!(battle.0, battle.1); }
    }
}
