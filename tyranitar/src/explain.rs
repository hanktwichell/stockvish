//! What a change of spread buys, in a player's terms: who it now outspeeds, whose hit it now takes, whom it now knocks
//! out, and what it gives up, over the current field.
use crate::battle::*;
use crate::dex::*;
use crate::opt::{speed_of, Foes};
use crate::pilot::{best_hit, mega_form};
use crate::team::*;
use std::collections::HashMap;

/// The best hit of `a` on `b`: name, and the least and most it does as a share of `b`'s HP
fn best(a: &Mon, b: &Mon) -> Option<(&'static str, f64, f64)> {
    let (a, b) = (mega_form(a), mega_form(b)); let g = crate::pilot::duel(&a, &b); let hp = b.stats[0] as f64; let _ = best_hit(&g, 0, 2);
    (0..a.nm).filter_map(|s| { let m = g.mv(0, s); if m.cat == Cat::Status || matches!(m.fx, Fx::FakeOut | Fx::FirstImpression) { return None; } let sp = matches!(m.target, Target::Foes | Target::AllAdjacent);
        Some((m.name.as_str(), g.at_roll(0, 2, m, sp, 85) as f64 / hp, g.at_roll(0, 2, m, sp, 100) as f64 / hp)) }).max_by(|x, y| x.2.total_cmp(&y.2))
}
pub struct Line { pub good: bool, pub share: f64, pub text: String }
pub fn lines(set: &Set, new: Spread, foes: &Foes) -> Vec<Line> {
    let d = dex(); let mut t = set.clone(); t.spread = new; let (o, n) = (Mon::new(set), Mon::new(&t));
    let mut all: HashMap<(bool, u8, String, String), f64> = HashMap::new();
    for (f, w) in &foes.mons {
        let who = d.species[mega_form(f).sp as usize].name.clone(); let w = w * 6.0; let mut add = |good, kind, what: String| *all.entry((good, kind, who.clone(), what)).or_default() += w;
        let (a, b, s) = (speed_of(&o), speed_of(&n), speed_of(f));
        if b > s && a <= s { add(true, 0, String::new()); } if a > s && b <= s { add(false, 0, String::new()); }
        if let (Some(x), Some(y)) = (best(f, &o), best(f, &n)) { if y.2 < 1.0 && x.2 >= 1.0 { add(true, 1, y.0.into()); } else if x.2 < 1.0 && y.2 >= 1.0 { add(false, 1, y.0.into()); } else if y.2 < 0.5 && x.2 >= 0.5 && x.2 < 1.0 { add(true, 2, y.0.into()); } else if x.2 < 0.5 && y.2 >= 0.5 && y.2 < 1.0 { add(false, 2, y.0.into()); } }
        if let (Some(x), Some(y)) = (best(&o, f), best(&n, f)) { if y.1 >= 1.0 && x.1 < 1.0 { add(true, 3, y.0.into()); } else if x.1 >= 1.0 && y.1 < 1.0 { add(false, 3, x.0.into()); } }
    }
    let mut v: Vec<Line> = all.into_iter().filter(|x| x.1 >= 0.02).map(|((good, k, who, mv), share)| Line { good, share, text: match (k, good) {
        (0, true) => format!("outspeeds {who}"), (0, _) => format!("no longer outspeeds {who}"), (1, true) => format!("survives {who}'s {mv}"), (1, _) => format!("can fall to {who}'s {mv}"),
        (2, true) => format!("survives two of {who}'s {mv}"), (2, _) => format!("can fall to two of {who}'s {mv}"), (_, true) => format!("always knocks out {who} with {mv}"), (_, _) => format!("can miss the knockout on {who} with {mv}") } }).collect();
    v.sort_by(|a, b| b.share.total_cmp(&a.share).then(a.text.cmp(&b.text))); v
}
