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

/// Showdown's speedSort: a selection sort that shuffles each run of ties with the battle's RNG (so a fixed RNG
/// orders ties as Showdown's does). `cmp(a, b)` is Less when `a` acts first.
pub fn speed_sort<T>(cx: &mut Ctx, list: &mut [T], cmp: impl Fn(&T, &T) -> std::cmp::Ordering) {
    use std::cmp::Ordering::*;
    let n = list.len();
    if n < 2 {
        return;
    }
    let mut sorted = 0;
    // the indices tied for the next place (on the stack for the usual small lists)
    let mut stack = [0usize; 128];
    let mut heap: Vec<usize> = Vec::new();
    let next: &mut [usize] = if n <= stack.len() {
        &mut stack[..n]
    } else {
        heap.resize(n, 0);
        &mut heap[..]
    };
    while sorted + 1 < n {
        let mut len = 1;
        next[0] = sorted;
        for i in sorted + 1..n {
            match cmp(&list[next[0]], &list[i]) {
                Less => {}
                Greater => {
                    next[0] = i;
                    len = 1;
                }
                Equal => {
                    next[len] = i;
                    len += 1;
                }
            }
        }
        for (i, &index) in next[..len].iter().enumerate() {
            if index != sorted + i {
                list.swap(sorted + i, index);
            }
        }
        let k = len;
        if k > 1 {
            // prng.shuffle(list, sorted, sorted + k)
            let (mut start, end) = (sorted, sorted + k);
            while start + 1 < end {
                let j = cx.rng.range(start as u32, end as u32) as usize;
                if j != start {
                    list.swap(start, j);
                }
                start += 1;
            }
        }
        sorted += k;
    }
}
