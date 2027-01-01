//! Tyranitar 1.1: its own `Player`, as `player=1` of `tyranitar/tools/versus.patch` played it.
use std::time::Duration;
use tyranitar::battle::*;
use tyranitar::pilot::{Chart, Joint};
use tyranitar::player::{Mind, Player};
static MIND: std::sync::OnceLock<Mind> = std::sync::OnceLock::new();
pub struct Brain { side: usize, seed: u64, p: Player<'static> }
impl Brain {
    fn player(side: usize, teams: [Vec<Mon>; 2], seed: u64) -> Player<'static> { Player::new(MIND.get_or_init(Mind::standard), side, teams, Duration::from_millis(2000), seed) }
    pub fn new(side: usize, seed: u64) -> Self { Brain { side, seed, p: Self::player(side, [vec![], vec![]], seed) } }
    pub fn preview(&mut self, t: [Vec<Mon>; 2], ms: u64) -> [u8; 4] { let mut p = Self::player(self.side, t, self.seed); p.time = Duration::from_millis(ms * 5 / 6); p.preview() }
    pub fn choose(&mut self, b: &Battle, c: &Chart, ms: u64) -> (Joint, Option<f32>, Vec<(Joint, f32)>) {
        self.p.chart = *c; self.p.time = Duration::from_millis(ms); let j = self.p.choose(b);
        let (value, each) = webstd::kept::<(f32, [Vec<(Joint, f32)>; 2])>().unwrap_or_default(); let mine = |v: f32| if self.side == 0 { v } else { 1.0 - v };
        (j, Some(mine(value)), each[self.side].iter().map(|x| (x.0, mine(x.1))).collect())
    }
    pub fn replace(&mut self, b: &Battle, c: &Chart, open: [bool; 4], ms: u64) -> [u8; 2] { self.p.chart = *c; self.p.time = Duration::from_millis(ms); self.p.replace(b, open) }
    /// The harness doesn't say at whom a move was aimed: every action that looks the same counts, as in Tyranitar 1.2.
    pub fn saw(&mut self, b: &Battle, seen: &[&str]) {
        if seen.iter().all(|x| *x == "-") { return; }
        let o = 1 - self.side; let fits = |j: &Joint| (0..2).all(|k| seen.get(k).map_or(true, |x| *x == "-" || crate::convert::shown(b, o * 2 + k, &j[k]) == *x));
        let mut did: Option<Joint> = None; for g in &mut self.p.watch.last { if fits(&g.0) { g.0 = *did.get_or_insert(g.0); } }
        if let Some(j) = did { self.p.saw(b, &j); } else { self.p.watch.last.clear(); }
    }
}
