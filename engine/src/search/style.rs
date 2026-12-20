//! Play styles (`$VGC_STYLE`): the six player archetypes of the team builder's pilots (teambuilder/src/ai.mjs,
//! `PILOTS`), played on the engine's search instead of a one-turn heuristic. Every style runs the same search; they
//! differ in how they take a choice from its result (and minimax in the opponent model it searches against):
//!
//! - `greedy`: the choice worth most against the opponent model (`row_values`), always the same in a position.
//! - `lookahead`: a draw from the search's mixed strategy, the engine's own play.
//! - `minimax`: the equilibrium with no human prior (the opponent is assumed to find its best replies), drawn.
//! - `aggressive`: among the choices within `NEAR` of the best, the one that attacks hardest (damaging moves, both
//!   into one target, a Mega), Protect and switches last.
//! - `cautious`: among the choices within `NEAR` of the best, the one whose worst case over the opponent's plausible
//!   replies (`row_worst`) is best; Protect and switches break ties.
//! - `erratic`: a softmax draw over the choices within `WIDE` of the best (temperature `TEMP`).
use super::SearchResult;
use crate::dex::{dex, Category};
use crate::rng::Rng;
use crate::sim::choice::{Choice, SlotChoice};
use crate::state::Battle;

#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub enum Style {
    Greedy,
    Lookahead,
    Minimax,
    Aggressive,
    Cautious,
    Erratic,
}

/// How far below the best choice's value aggressive and cautious look (win probability).
pub const NEAR: f32 = 0.04;
/// Erratic's temperature: the search's mix is drawn from with each share raised to 1 / TEMP (flatter than the mix).
pub const TEMP: f32 = 2.0;

impl Style {
    pub fn parse(s: &str) -> Option<Style> {
        Some(match s {
            "greedy" => Style::Greedy,
            "lookahead" => Style::Lookahead,
            "minimax" => Style::Minimax,
            "aggressive" => Style::Aggressive,
            "cautious" => Style::Cautious,
            "erratic" => Style::Erratic,
            _ => return None,
        })
    }
    /// `$VGC_STYLE`, if set to a style.
    pub fn from_env() -> Option<Style> {
        std::env::var("VGC_STYLE").ok().and_then(|s| Style::parse(&s))
    }
}

/// What a slot's choice is: (damaging move, its base power, stalling move, switch, mega, single target).
fn slot_kind(b: &Battle, side: usize, k: usize, s: &SlotChoice) -> (bool, u16, bool, bool, bool, i8) {
    match *s {
        SlotChoice::Move { slot, target, mega } => {
            let mi = b.sides[side].active[k];
            if mi as usize >= 6 || slot >= 4 {
                return (true, 50, false, false, mega, target);
            }
            let m = dex().mv(b.sides[side].mons[mi as usize].moves[slot as usize]);
            (m.category != Category::Status, m.base_power, m.stalling, false, mega, target)
        }
        SlotChoice::Switch(_) => (false, 0, false, true, false, 0),
        SlotChoice::Pass => (false, 0, false, false, false, 0),
    }
}

/// How hard a choice attacks (aggressive's preference).
pub fn attack_score(b: &Battle, side: usize, c: &Choice) -> f32 {
    let mut s = 0.0;
    let mut foe_targets = vec![];
    for (k, sc) in c.slots.iter().enumerate() {
        let (dmg, bp, stall, sw, mega, target) = slot_kind(b, side, k, sc);
        if dmg {
            s += 1.0 + (bp.min(150) as f32) / 150.0;
            if target > 0 {
                foe_targets.push(target);
            }
        } else if stall {
            s -= 1.0;
        } else if sw {
            s -= 1.2;
        } else if matches!(sc, SlotChoice::Move { .. }) {
            s -= 0.3;
        }
        if mega {
            s += 0.3;
        }
    }
    if foe_targets.len() == 2 && foe_targets[0] == foe_targets[1] {
        s += 0.5;
    }
    s
}

/// How safe a choice is (cautious's tie-break): Protect and switches.
pub fn caution_score(b: &Battle, side: usize, c: &Choice) -> f32 {
    c.slots.iter().enumerate().map(|(k, sc)| {
        let (_, _, stall, sw, _, _) = slot_kind(b, side, k, sc);
        if stall { 1.0 } else if sw { 0.6 } else { 0.0 }
    }).sum()
}

/// Share of the search's mixed strategy that makes a choice one of the "good" ones a style picks among: in an
/// equilibrium every choice in the mix's support is worth the same, so the style's taste can decide between them.
pub const SUPPORT: f32 = 0.05;

/// The choice a style plays from a search's result (masked choices have row value `f32::MIN`).
pub fn pick(style: Style, b: &Battle, side: usize, r: &SearchResult, rng: &mut dyn Rng) -> Choice {
    let n = r.choices.len();
    let have_rows = r.row_values.len() == n && n > 0;
    let env = |k: &str, d: f32| std::env::var(k).ok().and_then(|x| x.parse().ok()).unwrap_or(d);
    let best_p = (0..n).max_by(|&a, &c| r.policy[a].partial_cmp(&r.policy[c]).unwrap()).unwrap_or(0);
    match style {
        Style::Lookahead => return r.pick(rng),
        Style::Minimax => return if std::env::var("VGC_MINIMAX").as_deref() == Ok("mix") { r.pick(rng) } else { r.choices[best_p] },
        Style::Greedy => return r.choices[best_p],
        _ if !have_rows => return r.choices[best_p],
        _ => {}
    }
    let rv = &r.row_values;
    let top = rv[best_p];
    let near_w = env("VGC_STYLE_NEAR", NEAR);
    let support = env("VGC_STYLE_SUPPORT", SUPPORT);
    // the good choices: the mix's support (and its likeliest), not far below the likeliest in value
    let good: Vec<usize> = (0..n)
        .filter(|&i| i == best_p || (r.policy[i] >= support && rv[i] > f32::MIN && rv[i] >= top - near_w))
        .collect();
    let i = match style {
        Style::Aggressive => *good
            .iter()
            .max_by(|&&a, &&c| {
                let s = |i: usize| attack_score(b, side, &r.choices[i]) + 0.5 * r.policy[i];
                s(a).partial_cmp(&s(c)).unwrap()
            })
            .unwrap(),
        Style::Cautious => *good
            .iter()
            .max_by(|&&a, &&c| {
                let w = |i: usize| r.row_worst.get(i).copied().unwrap_or(rv[i]);
                let s = |i: usize| w(i) + 0.02 * r.policy[i] + 0.01 * caution_score(b, side, &r.choices[i]);
                s(a).partial_cmp(&s(c)).unwrap()
            })
            .unwrap(),
        Style::Erratic => {
            // the mix flattened (each share to the power 1 / temperature), dust left out
            let t = env("VGC_STYLE_TEMP", TEMP);
            let cand: Vec<usize> = (0..n).filter(|&i| r.policy[i] >= 0.01 && rv[i] > f32::MIN).collect();
            let w: Vec<f32> = cand.iter().map(|&i| r.policy[i].powf(1.0 / t)).collect();
            let tot: f32 = w.iter().sum();
            let mut x = rng.random(1 << 24) as f32 / (1u32 << 24) as f32 * tot;
            let mut pick = *cand.last().unwrap_or(&best_p);
            for (&i, &wi) in cand.iter().zip(&w) {
                if x < wi {
                    pick = i;
                    break;
                }
                x -= wi;
            }
            pick
        }
        _ => unreachable!(),
    };
    r.choices[i]
}
