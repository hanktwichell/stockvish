//! Tyranitar 1.0: the pilot of its test games, as `versus/results` played it (width 12:200:0, scout 5000). It takes a millisecond a turn, whatever it's given,
//! and has no win chances to tell.
use tyranitar::battle::*;
use tyranitar::pilot::{self, Bench, Chart, Width, WEIGHTS};
const WIDTH: Width = Width { one: 12, joint: 200, rounds: 0, deep: false };
const SCOUT: usize = 5000;
pub struct Brain { side: usize, seed: u64 }
impl Brain {
    pub fn new(side: usize, seed: u64) -> Self { Brain { side, seed } }
    pub fn preview(&mut self, t: [Vec<Mon>; 2], _ms: u64) -> [u8; 4] { tyranitar::bring::scout(&t[0], &t[1], SCOUT, self.seed).draw(self.side, &mut tyranitar::rng::Rng::new(self.seed ^ 0x5EED)) }
    pub fn choose(&mut self, b: &Battle, c: &Chart, _ms: u64) -> ([Act; 2], Option<f32>, Vec<([Act; 2], f32)>) {
        let a = pilot::choose(b, c, [&WEIGHTS, &WEIGHTS], [WIDTH; 2]); ([a[self.side * 2], a[self.side * 2 + 1]], None, vec![])
    }
    pub fn replace(&mut self, b: &Battle, c: &Chart, open: [bool; 4], _ms: u64) -> [u8; 2] {
        let (mut g, mut r, mut out) = (*b, Bench(c), [NONE; 2]);
        for k in 0..2 { if open[self.side * 2 + k] { out[k] = Replacer::replace(&mut r, &g, self.side * 2 + k); if out[k] != NONE { g.sides[self.side].act[k] = out[k]; } } }
        out
    }
    pub fn saw(&mut self, _b: &Battle, _seen: &[&str]) {}
}
