use tyranitar::{battle::*, pilot::{chart, Bench}, team::*};
/// Supreme Overlord counts the allies that had fainted when its owner came in: one that falls beside it adds nothing
#[test]
fn supreme_overlord_is_fixed_as_it_comes_in() {
    let t = parse_teams(include_str!("../teams/ours.txt"), "t").0; let k = t.iter().find(|t| t.sets.iter().any(|s| s.ability == "supremeoverlord")).unwrap();
    let mut m: Vec<Mon> = k.sets.iter().map(Mon::new).collect(); let i = k.sets.iter().position(|s| s.ability == "supremeoverlord").unwrap(); m.swap(0, i); m.truncate(4); let c = chart(&m, &m);
    let hit = |fallen: u8, later: u8| { let mut g = Battle::new(&m, &m, Dice::Fixed(0.5)); g.sides[0].fainted = fallen; g.start(&mut Bench(&c)); g.sides[0].fainted += later; let s = (0..4).find(|&s| g.mv(0, s).id == "kowtowcleave").unwrap(); g.expect(0, 2, g.mv(0, s), false) };
    assert_eq!(hit(0, 0), hit(0, 2)); assert_eq!(hit(1, 0), hit(1, 1)); assert!(hit(2, 0) > hit(0, 0));
}
