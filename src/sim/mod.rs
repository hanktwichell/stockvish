//! The battle simulator: Showdown's Gen 9 doubles mechanics with the Champions mod, for the format's legal pool.
//!
//! The structure follows Showdown's (`sim/battle.ts`, `sim/battle-actions.ts`): an action queue sorted by
//! order / priority / speed, moves run through the same hit steps, residual effects sorted by their Showdown order.
//! Event handlers are written out as plain functions that check the abilities, items and conditions involved.

pub mod battle;
pub mod choice;
pub mod damage;
pub mod effects;
pub mod moves;

use crate::rng::Rng;

/// What the simulator needs while it runs: randomness and an optional protocol log.
pub struct Ctx<'a> {
    pub rng: &'a mut dyn Rng,
    pub log: Option<&'a mut Vec<String>>,
}

impl<'a> Ctx<'a> {
    pub fn new(rng: &'a mut dyn Rng) -> Ctx<'a> {
        Ctx { rng, log: None }
    }
    pub fn with_log(rng: &'a mut dyn Rng, log: &'a mut Vec<String>) -> Ctx<'a> {
        Ctx { rng, log: Some(log) }
    }
    #[inline]
    pub fn logging(&self) -> bool {
        self.log.is_some()
    }
    #[inline]
    pub fn add(&mut self, f: impl FnOnce() -> String) {
        if let Some(l) = self.log.as_mut() {
            l.push(f());
        }
    }
    #[inline]
    pub fn random(&mut self, n: u32) -> u32 {
        self.rng.random(n)
    }
    #[inline]
    pub fn chance(&mut self, num: u32, den: u32) -> bool {
        self.rng.chance(num, den)
    }
}

/// Showdown's 4096-based modifiers.
pub const M1: u32 = 4096;

#[inline]
pub fn modv(m: f64) -> u32 {
    (m * 4096.0) as u32
}

/// chainModify: combine two modifiers the way Showdown does.
#[inline]
pub fn chain(prev: u32, next: u32) -> u32 {
    ((prev as u64 * next as u64 + 2048) >> 12) as u32
}

/// battle.modify(value, modifier/4096).
#[inline]
pub fn apply_mod(value: u32, m: u32) -> u32 {
    ((value as u64 * m as u64 + 2047) / 4096) as u32
}
