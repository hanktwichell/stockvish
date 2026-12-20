//! Matching what a logged Pokémon did (`tools/logs/ingest.js`'s `acts` entries) to the engine's options for its
//! slot: shared by `logacts` (training data for the human policy) and `review` (game review).
use crate::dex::dex;
use crate::sim::choice::SlotChoice;
use crate::state::{Battle, Pos};
use serde_json::Value;

pub fn norm(s: &str) -> String {
    s.chars().filter(|c| c.is_ascii_alphanumeric()).collect::<String>().to_ascii_lowercase()
}

/// Why an act couldn't be matched (for counts).
pub enum Miss {
    /// The Pokémon in the log isn't active and alive in the position.
    NotActive,
    /// A switch whose target isn't among the options.
    Switch,
    /// A move (or target) that isn't among the options.
    Move,
}

/// The index among `opts` (the slot's unpruned options, `Battle::slot_options(side, slot, false)`) of what the
/// Pokémon at (`side`, `slot`) did: `act` is `{"move", "target": [side, slot] | null, "mega"}` or `{"switchTo"}`.
/// A move matches by its slot and Mega Evolution, then by target; with no target given, only if one option fits.
pub fn match_act(b: &Battle, side: usize, slot: usize, opts: &[SlotChoice], act: &Value) -> Result<usize, Miss> {
    let d = dex();
    let p = Pos::new(side, slot);
    if !b.is_active_alive(p) {
        return Err(Miss::NotActive);
    }
    let m = b.m(p);
    if let Some(sp) = act["switchTo"].as_str() {
        let want = norm(sp);
        return opts
            .iter()
            .position(|o| match *o {
                SlotChoice::Switch(i) => {
                    let t = &b.sides[side].mons[i as usize];
                    let n1 = norm(&d.sp(t.species).name);
                    let n2 = norm(&d.sp(t.base_species).name);
                    want == n1 || want == n2 || want.starts_with(&n2)
                }
                _ => false,
            })
            .ok_or(Miss::Switch);
    }
    let mv = act["move"].as_str().unwrap_or("");
    let mega = act["mega"].as_bool().unwrap_or(false);
    let ms = match d.move_id(mv) {
        Some(id) if id == crate::ids::ids().m_struggle => Some(4u8),
        Some(id) => (0..m.nmoves as usize).find(|&i| m.moves[i] == id).map(|i| i as u8),
        None => None,
    };
    let Some(ms) = ms else { return Err(Miss::Move) };
    let loc = act["target"].as_array().map(|t| {
        let (ts, tk) = (t[0].as_i64().unwrap_or(0) as usize, t[1].as_i64().unwrap_or(0) as i8);
        if ts != side {
            tk + 1
        } else {
            -(tk + 1)
        }
    });
    let cands: Vec<usize> = opts
        .iter()
        .enumerate()
        .filter(|(_, o)| matches!(o, SlotChoice::Move { slot, mega: mg, .. } if *slot == ms && *mg == mega))
        .map(|(i, _)| i)
        .collect();
    let by_target = cands.iter().copied().find(|&i| match opts[i] {
        SlotChoice::Move { target, .. } => Some(target) == loc,
        _ => false,
    });
    by_target.or_else(|| if cands.len() == 1 { Some(cands[0]) } else { None }).ok_or(Miss::Move)
}
