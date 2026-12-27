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

use crate::sim::choice::Choice;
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

/// `f` with what the network has made of each set so far: one network a thread.
fn with_sets<T>(net: &'static Net, f: impl FnOnce(&mut Store) -> T) -> T {
    thread_local! { static SETS: std::cell::RefCell<(usize, Store)> = std::cell::RefCell::new((0, Store::new())); }
    SETS.with(|s| {
        let mut s = s.borrow_mut();
        let id = net as *const Net as usize;
        if s.0 != id || s.1.full() {
            *s = (id, Store::new());
        }
        f(&mut s.1)
    })
}

/// Side 0's win chance.
pub fn value(net: &'static Net, b: &Battle) -> f32 {
    with_sets(net, |s| net.value(b, s))
}

/// How the network would play: its chances of each side's choices (none for a side without any), from one look at the position.
pub fn policies(net: &'static Net, b: &Battle, choices: [&[Choice]; 2]) -> [Vec<f32>; 2] {
    with_sets(net, |s| {
        let seen = net.see(b, s);
        [0, 1].map(|k| if choices[k].is_empty() { vec![] } else { net.policy(b, &seen, s, k, choices[k]) })
    })
}

/// People's choices as the human model and this network together see them. Alone the network, which never saw a person play, tells
/// ladder players' choices as well as the human model does, and the two mixed do so better than either (docs/ENGINE.md, Dec 27).
#[derive(Copy, Clone)]
pub struct Mix {
    /// Its share in what the search expects of the other side this turn.
    pub reply: f32,
    /// Its share in the games played on, both sides (the move race; team preview's race where `preview` is set).
    pub play: f32,
    pub preview: f32,
    pub net: &'static Net,
}

/// `REPLY,PLAY[,PREVIEW]@FILE`, as in `0.3,0.5@data/candidates/salamence_net.bin`.
pub fn parse_mix(s: &str) -> Option<Mix> {
    let (w, f) = s.split_once('@')?;
    let mut w = w.split(',').map(|x| x.parse::<f32>().ok().map(|x| x.clamp(0.0, 1.0)));
    let (reply, play, preview) = (w.next()??, w.next()??, w.next().unwrap_or(Some(0.0))?);
    Some(Mix { reply, play, preview, net: load(f).ok()? })
}

thread_local! {
    /// A player's own mix (spec `pm=`), over the environment's (`$VGC_POLICY_MIX`).
    pub static MIX: std::cell::Cell<Option<Mix>> = const { std::cell::Cell::new(None) };
}

pub fn mix() -> Option<Mix> {
    static ENV: std::sync::OnceLock<Option<Mix>> = std::sync::OnceLock::new();
    MIX.with(|c| c.get()).or_else(|| *ENV.get_or_init(|| std::env::var("VGC_POLICY_MIX").ok().map(|v| parse_mix(&v).expect("$VGC_POLICY_MIX=REPLY,PLAY[,PREVIEW]@FILE"))))
}

/// `q` (chances of `choices`, adding up to 1) with share `w` of the network's.
pub fn mix_in(net: &'static Net, w: f32, b: &Battle, side: usize, choices: &[Choice], q: &mut [f32]) {
    if w > 0.0 && choices.len() > 1 {
        let p = policies(net, b, if side == 0 { [choices, &[]] } else { [&[], choices] });
        q.iter_mut().zip(&p[side]).for_each(|(q, p)| *q = (1.0 - w) * *q + w * p);
    }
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
    #[test]
    fn the_mix_changes_what_is_expected_and_nothing_when_off() {
        use crate::search::player::{HumanPlayer, Player};
        let at = |f: &str| format!("{}/{f}", env!("CARGO_MANIFEST_DIR"));
        let file = at("data/candidates/salamence_net.bin");
        let m = parse_mix(&format!("0.3,0.5@{file}")).unwrap();
        assert!((m.reply, m.play, m.preview) == (0.3, 0.5, 0.0) && parse_mix("0.3@x").is_none() && parse_mix(&format!("0.3,0.5,z@{file}")).is_none());
        let t = crate::team::parse_team_file(&std::fs::read_to_string(at("data/teams_dragonite_members.txt")).unwrap()).unwrap();
        let mut b = Battle::new([&t[2].1, &t[3].1]);
        let mut r = Xoshiro::new(3);
        b.team_preview(&mut Ctx::new(&mut r), [TeamChoice([0, 1, 2, 3]), TeamChoice([5, 4, 1, 0])]);
        // chances stay chances
        let c = b.legal_choices(1, false);
        let was = crate::search::human::model().unwrap().joint_probs(&b, 1, &c);
        let mut q = was.clone();
        mix_in(m.net, 0.0, &b, 1, &c, &mut q);
        assert_eq!(q, was);
        mix_in(m.net, 0.5, &b, 1, &c, &mut q);
        assert!((q.iter().sum::<f32>() - 1.0).abs() < 1e-3 && q.iter().zip(&was).any(|(a, b)| (a - b).abs() > 0.01));
        // both sides at once choose as each alone does
        for net in [None, Some((0.5, m.net))] {
            for seed in 0..20 {
                let (mut p, mut o) = (HumanPlayer::pair(seed, net), HumanPlayer::pair(seed, net));
                assert_eq!(HumanPlayer::both(&mut p, &b), [o[0].choose(&b, 0), o[1].choose(&b, 1)]);
            }
        }
    }
}
