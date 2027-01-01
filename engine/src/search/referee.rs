//! The referee: which of two choices is better, by playing both to the battle's end on the same games. Each game takes one guess at
//! what is hidden, a reply drawn from the human model, and quick play by both sides from there. For a second opinion on a move
//! another engine would make (`serve`: the state's `second`, `$VGC_REFEREE`), and for `offeval`.

use super::player::from_spec;
use super::{advance, reduced_candidates};
use crate::rng::{Rng, Xoshiro};
use crate::sim::choice::Choice;
use crate::sim::Ctx;
use crate::state::Battle;

/// Our choice's share of wins against theirs over `k` games, both sides played on by the player `spec`.
pub fn play_out(spec: &str, b: &Battle, side: usize, ours: Choice, theirs: Choice, k: u32, seed: u64) -> f32 {
    let mut rng = Xoshiro::new(seed);
    let ch = if side == 0 { [ours, theirs] } else { [theirs, ours] };
    let mut won = 0.0;
    for g in 0..k {
        let mut t = *b;
        let mut cx = Ctx::new(&mut rng);
        advance(&mut t, &mut cx, ch);
        let mut pa = from_spec(spec, seed ^ (g as u64 + 1) << 8);
        let mut pb = from_spec(spec, seed ^ (g as u64 + 1) << 8 ^ 0xABCDEF);
        let mut steps = 0;
        while !t.ended && steps < 200 {
            steps += 1;
            let c0 = pa.choose(&t, 0);
            let c1 = pb.choose(&t, 1);
            pa.observe(&t, 0, c1);
            pb.observe(&t, 1, c0);
            t.choose(&mut cx, [c0, c1]);
        }
        won += if t.ended {
            match t.winner {
                Some(w) if w as usize == side => 1.0,
                Some(_) => 0.0,
                None => 0.5,
            }
        } else {
            let v = super::eval::evaluate(&t);
            if side == 0 { v } else { 1.0 - v }
        };
    }
    won / k as f32
}

/// What the opponent may choose on each guess, by the human model.
pub struct Replies(Vec<(Battle, Vec<Choice>, Vec<f32>)>);

impl Replies {
    /// None without a human model.
    pub fn new(boards: &[Battle], opp: usize) -> Option<Replies> {
        let hm = super::human::model()?;
        Some(Replies(
            boards
                .iter()
                .map(|b| {
                    let c = reduced_candidates(b, opp);
                    let q = hm.joint_probs(b, opp, &c);
                    (*b, c, q)
                })
                .filter(|x| !x.1.is_empty())
                .collect(),
        ))
        .filter(|r: &Replies| !r.0.is_empty())
    }

    /// Our choice in game `g`, played on by `judge` (`play:SPEC`): the same guess, reply and dice for every choice of ours.
    pub fn value(&self, g: u32, side: usize, ours: Choice, judge: &str, seed: u64) -> f32 {
        let s = seed ^ (g as u64 + 1) << 20;
        let (b, c, q) = &self.0[g as usize % self.0.len()];
        let mut x = Xoshiro::new(s ^ 0x4EF).random(1 << 20) as f32 / (1 << 20) as f32 * q.iter().sum::<f32>();
        let k = q.iter().position(|q| { x -= q; x < 0.0 }).unwrap_or(0);
        play_out(judge.strip_prefix("play:").unwrap_or(judge), b, side, ours, c[k], 1, s)
    }
}

/// How much more often the first choice wins than the second, after 32, 64, 128... of `games` games.
pub fn compare(rep: &Replies, side: usize, pair: [Choice; 2], games: u32, judge: &str, seed: u64) -> Vec<f32> {
    let (mut sum, mut out) = (0.0, vec![]);
    for g in 0..games {
        let v = pair.map(|c| rep.value(g, side, c, judge, seed));
        sum += v[0] - v[1];
        if (g + 1).is_power_of_two() && g >= 31 {
            out.push(sum / (g + 1) as f32);
        }
    }
    out
}

/// `$VGC_REFEREE` (`MARGIN/GAMES`): this engine's choice stands against the state's `second` only when it wins that much more often.
pub fn from_env() -> Option<(f32, u32)> {
    let v = std::env::var("VGC_REFEREE").ok()?;
    let (m, g) = v.split_once('/')?;
    Some((m.parse().ok()?, g.parse::<u32>().ok()?.max(32)))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn both_choices_play_the_same_games() {
        let f = format!("{}/data/teams_dragonite_members.txt", env!("CARGO_MANIFEST_DIR"));
        let t = crate::team::parse_team_file(&std::fs::read_to_string(f).unwrap()).unwrap();
        let mut b = Battle::new([&t[0].1, &t[1].1]);
        let mut rng = Xoshiro::new(4);
        b.team_preview(&mut Ctx::new(&mut rng), [crate::sim::choice::TeamChoice([0, 1, 2, 3]); 2]);
        let theirs = reduced_candidates(&b, 1);
        let q = vec![1.0; theirs.len()];
        let r = Replies(vec![(b, theirs, q)]);
        let ours = reduced_candidates(&b, 0);
        assert_eq!(compare(&r, 0, [ours[0]; 2], 64, "play:human", 3), [0.0, 0.0]);
        let (x, y) = (ours[0], ours[ours.len() - 1]);
        let (d, e) = (compare(&r, 0, [x, y], 64, "play:human", 3), compare(&r, 0, [y, x], 64, "play:human", 3));
        assert!(d.iter().zip(&e).all(|(d, e)| (d + e).abs() < 1e-6), "{d:?} {e:?}");
    }
}
