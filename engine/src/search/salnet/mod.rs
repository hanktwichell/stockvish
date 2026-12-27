//! Salamence's network (`salamence/src/{enc,facts,net,big}.rs`, v1.4), read by team preview's race: the win chance as it sees the
//! first position after both sides' plans, mixed into each game's result (`preview::PREVIEW_LOOK`, the player's `lk=W/FILE`).
//! Trained on Salamence's games against itself, it predicts who wins a ladder game better than our value network does. Copied
//! rather than depended on: `salamence` builds on this crate. Its file format and feature code belong together, so take all
//! four files again if the network is ever replaced (only `vgc::` became `crate::`).
#![allow(clippy::all)]
pub mod big;
pub mod enc;
pub mod facts;
pub mod net;

use crate::state::Battle;
use net::{Net, Store};

/// A network from its file; leaked, as players live for the process, and read once.
pub fn load(path: &str) -> std::io::Result<&'static Net> {
    static ALL: std::sync::Mutex<Vec<(String, &'static Net)>> = std::sync::Mutex::new(vec![]);
    let mut all = ALL.lock().unwrap();
    if let Some(x) = all.iter().find(|x| x.0 == path) {
        return Ok(x.1);
    }
    let n: &'static Net = Box::leak(Box::new(Net::load(path)?));
    all.push((path.to_string(), n));
    Ok(n)
}

/// Side 0's win chance. What the network makes of each set is kept, one network a thread.
pub fn value(net: &'static Net, b: &Battle) -> f32 {
    thread_local! { static SETS: std::cell::RefCell<(usize, Store)> = std::cell::RefCell::new((0, Store::new())); }
    SETS.with(|s| {
        let mut s = s.borrow_mut();
        let id = net as *const Net as usize;
        if s.0 != id || s.1.full() {
            *s = (id, Store::new());
        }
        net.value(b, &mut s.1)
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::rng::Xoshiro;
    use crate::sim::{choice::TeamChoice, Ctx};

    /// The values Salamence's own code gives (v1.4, with and without matrix tiles within 0.002): a change to the dex's order of
    /// species, moves, items or abilities, or to the state the features read, would show here.
    #[test]
    fn the_network_says_what_it_says_in_salamence() {
        let at = |f: &str| format!("{}/{f}", env!("CARGO_MANIFEST_DIR"));
        let net = load(&at("data/candidates/salamence_net.bin")).unwrap();
        let t = crate::team::parse_team_file(&std::fs::read_to_string(at("data/teams_dragonite_members.txt")).unwrap()).unwrap();
        for (i, j, want) in [(0, 1, 0.5332), (1, 0, 0.6048), (2, 3, 0.6816), (3, 1, 0.4755)] {
            let mut b = Battle::new([&t[i].1, &t[j].1]);
            let mut r = Xoshiro::new(7);
            b.team_preview(&mut Ctx::new(&mut r), [TeamChoice([0, 1, 2, 3]), TeamChoice([2, 4, 5, 0])]);
            let v = value(net, &b);
            assert!((v - want).abs() < 0.005, "{i} against {j}: {v}, not {want}");
        }
    }
}
