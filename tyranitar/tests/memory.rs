//! Earlier games against the same player move what it is expected to do on turn 1, and what we do ourselves
use tyranitar::{battle::*, memory::Memory, pilot::{chart, joints, Bench, Joint}, team::parse_teams};
fn turn_one() -> (Battle, Vec<(Joint, f32)>) {
    let (t, _) = parse_teams(include_str!("../teams/ours.txt"), "t"); let four = [0, 5].map(|i| std::array::from_fn::<Mon, 4, _>(|k| Mon::new(&t[i].sets[k]))); let c = chart(&four[0], &four[1]);
    let mut b = Battle::new(&four[0], &four[1], Dice::Fixed(0.5)); b.start(&mut Bench(&c)); let mut j = vec![]; joints(&b, 1, 14, &mut j); let n = j.len() as f32; for x in &mut j { x.1 = 1.0 / n; } (b, j)
}
fn id(b: &Battle, p: usize) -> String { tyranitar::dex::dex().species[b.m(p).sp as usize].id.clone() }
/// One of its actions with a move aimed at our first Pokémon, as the harness writes it down
fn game(b: &Battle, all: &[(Joint, f32)]) -> (Act, serde_json::Value) {
    let a = all.iter().map(|x| x.0[0]).find(|a| matches!(a, Act::Move { slot, target: 0, .. } if *slot < 4 && b.mv(2, *slot).target == tyranitar::dex::Target::Normal)).expect("an aimed move"); let Act::Move { slot, .. } = a else { unreachable!() };
    let mv = &tyranitar::dex::dex().moves[b.m(2).moves[slot as usize] as usize].id; (a, serde_json::json!({"l": [id(b, 2), id(b, 3)], "b": [id(b, 0), id(b, 1)], "a": [[id(b, 2), mv, id(b, 0), 0]]}))
}
fn share(l: &[(Joint, f32)], a: Act) -> f32 { l.iter().filter(|x| x.0[0] == a).map(|x| x.1).sum() }
#[test]
fn regulars_open_as_they_did() {
    let (b, before) = turn_one(); let (a, g) = game(&b, &before); let m = Memory::read(&serde_json::json!({"oppOpenings": vec![g.clone(); 6]})); assert!(!m.is_empty());
    let mut after = before.clone(); m.recall(&b, 1, &mut after); let (x, y) = (share(&before, a), share(&after, a)); assert!(y > 0.7 && y > x + 0.3, "{x} to {y}"); assert!((after.iter().map(|x| x.1).sum::<f32>() - 1.0).abs() < 1e-4);
    // other leads say nothing
    let mut o = g; o["l"] = serde_json::json!([id(&b, 2), "smeargle"]); let mut same = before.clone(); Memory::read(&serde_json::json!({"oppOpenings": [o]})).recall(&b, 1, &mut same); assert!(same.iter().zip(&before).all(|(x, y)| x.1 == y.1));
    let mut none = before.clone(); Memory::read(&serde_json::Value::Null).recall(&b, 1, &mut none); assert_eq!(none.len(), before.len());
}
#[test]
fn what_won_before_is_worth_more() {
    let (b, all) = turn_one(); let (a, g) = game(&b, &all); let own = |won: i32| { let four: Vec<String> = (0..4).map(|k| tyranitar::dex::dex().species[b.sides[1].mons[k].sp as usize].id.clone()).collect(); let x = serde_json::json!({"l": g["l"], "b": g["b"], "f": four, "a": g["a"], "w": won}); Memory::read(&serde_json::json!({"ownOpenings": {"four": four, "games": vec![x; 8]}})) };
    let mine = all.iter().find(|x| x.0[0] == a).unwrap().0; let other = all.iter().find(|x| x.0[0] != a).unwrap().0;
    let (w, l) = (own(1), own(0)); let (up, down) = (w.worth(&b, 1).unwrap(), l.worth(&b, 1).unwrap()); assert!(up(&mine) > 0.01 && down(&mine) < -0.01, "{} {}", up(&mine), down(&mine)); assert_eq!(up(&other), 0.0); assert!(up(&mine) < 0.2);
    assert!(Memory::default().worth(&b, 1).is_none());
}
