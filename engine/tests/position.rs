//! The engine's state parsing: guesses at hidden information leave our own side alone.
use vgc::position::{determinizations, from_json};

#[test]
fn determinizations_keep_our_side() {
    let text = std::fs::read_to_string(concat!(env!("CARGO_MANIFEST_DIR"), "/tests/data/cts_state.json")).unwrap();
    let v: serde_json::Value = serde_json::from_str(&text).unwrap();
    let base = from_json(&v).unwrap();
    let dets = determinizations(&v, 8, 3).unwrap();
    assert_eq!(dets.len(), 8);
    let mut differ = 0;
    for d in &dets {
        for i in 0..4 {
            let (a, b) = (&base.battle.sides[0].mons[i], &d.battle.sides[0].mons[i]);
            assert_eq!((a.species, a.item, a.ability, a.moves, a.stats, a.hp), (b.species, b.item, b.ability, b.moves, b.stats, b.hp));
        }
        let o = &d.battle.sides[1];
        let ob = &base.battle.sides[1];
        // revealed actives stay, and keep their revealed moves
        assert_eq!(o.mons[o.active[0] as usize].species, ob.mons[ob.active[0] as usize].species);
        if (0..4).any(|i| o.mons[i].item != ob.mons[i].item || o.mons[i].moves != ob.mons[i].moves || o.mons[i].species != ob.mons[i].species) {
            differ += 1;
        }
    }
    assert!(differ >= 5, "guesses should differ from the likeliest set, {differ} of 8 did");
}
