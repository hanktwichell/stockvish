//! What Showdown's request offers goes before what we believe of our own Pokemon: answers stay among what is offered.
use ditto::table::guesses;
use vgc::rng::Xoshiro;
use vgc::sim::choice::SlotChoice;

/// Our choices for the first slot, as the request words them, in every guess; and whether Struggle is among them.
fn ours(species: &str, item: &str, moves: &[&str], volatiles: &[&str], options: &[&str]) -> Vec<Vec<String>> { both(species, item, moves, volatiles, options).into_iter().map(|x| x.0).collect() }
fn both(species: &str, item: &str, moves: &[&str], volatiles: &[&str], options: &[&str]) -> Vec<(Vec<String>, bool)> {
    let mon = |sp: &str, item: &str, moves: &[&str], active: Option<u8>, vol: &[&str]| {
        serde_json::json!({"species": sp, "baseSpecies": sp, "ability": "", "item": item, "moves": moves, "hpPercent": 100,
            "active": active, "fainted": false, "volatiles": vol, "revealed": true, "brought": 1})
    };
    let side = |first| serde_json::json!({"conditions": {}, "megaUsed": false, "pokemon": [first,
        mon("whimsicott", "mentalherb", &["encore", "moonblast", "tailwind", "protect"], Some(1), &[]), mon("gengar", "lifeorb", &["shadowball", "sludgebomb", "protect", "disable"], None, &[])]});
    let state = serde_json::json!({"request": "move", "side": 0, "turn": 4, "field": {},
        "sides": [side(mon(species, item, moves, Some(0), volatiles)), side(mon("garchomp", "lifeorb", &["earthquake", "protect", "dragonclaw", "rockslide"], Some(0), &[]))],
        "options": [options, ["move 1 1", "move 1 2", "move 2 1", "move 2 2", "move 3", "move 4", "switch 3"]]});
    guesses(&state, 4, &mut Xoshiro::new(7)).unwrap().iter().map(|(_, p)| {
        let mut l: Vec<String> = p.battle.legal_choices(p.side, false).iter().map(|c| p.battle.choice_string(p.side, c).split(", ").next().unwrap().to_string()).collect();
        l.sort(); l.dedup(); (l, p.battle.slot_options(p.side, 0, false).iter().any(|o| matches!(o, SlotChoice::Move { slot: 4, .. })))
    }).collect()
}
const KROOK: [&str; 4] = ["highhorsepower", "knockoff", "stoneedge", "gunkshot"];

#[test]
fn a_locked_move_disabled_leaves_struggle() {
    // before and after Struggle was used: the lock is on the disabled move all the same
    for last in ["lastmove:knockoff", "lastmove:struggle"] {
        for l in ours("krookodile", "choiceband", &KROOK, &[last, "disable:3:knockoff"], &["move 1", "switch 3"]) { assert_eq!(l, ["move 1", "switch 3"], "{last}") }
    }
}
/// Earthquake takes no target, so the request writes it as it writes Struggle.
#[test]
fn struggle_is_not_a_first_move_without_target() {
    let set = ["earthquake", "knockoff", "stoneedge", "gunkshot"]; let offer = ["move 1", "switch 3"];
    for (last, struggle) in [("lastmove:struggle", true), ("lastmove:earthquake", false)] {
        for (l, s) in both("krookodile", "choiceband", &set, &[last, "disable:3:knockoff"], &offer) { assert_eq!((l, s), (offer.map(String::from).to_vec(), struggle), "{last}") }
    }
}
#[test]
fn a_lock_outlives_struggle() {
    let offer = ["move 2 1", "move 2 2", "move 2 -2", "switch 3"];
    for l in ours("krookodile", "choiceband", &KROOK, &["lastmove:struggle"], &offer) { assert!(l.iter().all(|x| offer.contains(&x.as_str())), "{l:?}") }
}
#[test]
fn struggle_is_not_last_resort() {
    let set = ["lastresort", "fakeout"];
    for l in ours("kangaskhan", "silkscarf", &set, &["lastmove:fakeout", "disable:3:fakeout"], &["move 1", "switch 3"]) { assert_eq!(l, ["move 1", "switch 3"]) }
    // and where it may be chosen, it is
    for l in ours("kangaskhan", "silkscarf", &set, &["lastmove:fakeout", "fakeoutused"], &["move 1 1", "move 1 2", "move 1 -2", "switch 3"]) { assert!(l.iter().any(|x| x == "move 1 1") && !l.iter().any(|x| x == "move 1"), "{l:?}") }
}
#[test]
fn nothing_changes_for_the_free() {
    let offer = ["move 1 1", "move 2 1", "move 3 1", "move 4 1", "switch 3"];
    for l in ours("krookodile", "lifeorb", &KROOK, &["lastmove:knockoff"], &offer) { assert!(offer.iter().all(|x| l.iter().any(|y| y == x)), "{l:?}") }
}
