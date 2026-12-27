//! Trust in the predictions follows how well they do
use tyranitar::{battle::*, foresee::*, team::parse_teams};
fn battle() -> Battle { let (t, _) = parse_teams(include_str!("../teams/ours.txt"), "t"); let m: Vec<Mon> = t[0].sets.iter().map(Mon::new).collect(); let f = [m[0], m[1], m[2], m[3]]; Battle::new(&f, &f, Dice::Fixed(0.5)) }
fn act(slot: u8) -> [Act; 2] { [Act::Move { slot, target: 0, mega: false }, Act::Switch(2)] }
#[test]
fn trust_follows_the_record() {
    let b = battle(); let said = || vec![(act(0), [0.7, 0.0, 0.0, 0.0, 0.2]), (act(1), [0.1, 0.0, 0.0, 0.0, 0.4]), (act(2), [0.2, 0.0, 0.0, 0.0, 0.4])];
    let mut w = Watch::new([0.8, 0.0, 0.0, 0.0, 0.2], 0.95); let first = w.trust(); assert!((first - 0.76).abs() < 1e-3);
    w.guess(said()); w.saw(&b, 1, &act(0)); let up = w.trust(); assert!(up > first && up <= 0.95);
    // nothing was guessed here, so nothing is learned
    w.saw(&b, 1, &act(1)); assert_eq!(w.trust(), up);
    for _ in 0..8 { w.guess(said()); w.saw(&b, 1, &act(1)); } assert!(w.trust() < 0.05, "{}", w.trust());
    // and a player who changes is noticed
    for _ in 0..8 { w.guess(said()); w.saw(&b, 1, &act(0)); } assert!(w.trust() > 0.9, "{}", w.trust()); assert_eq!(w.odds[1], 0.0);
}
#[test]
fn it_tells_the_players_apart() {
    let b = battle(); let said = || vec![(act(0), [0.7, 0.1, 0.0, 0.0, 0.3]), (act(1), [0.1, 0.8, 0.0, 0.0, 0.4]), (act(2), [0.2, 0.1, 0.0, 0.0, 0.3])]; let mut w = Watch::new([0.45, 0.45, 0.0, 0.0, 0.1], 0.95);
    let even = w.mix(&said()); assert!((even[0].1 - 0.4).abs() < 1e-3); for _ in 0..4 { w.guess(said()); w.saw(&b, 1, &act(1)); }
    assert!(w.odds[1] > 0.8, "{:?}", w.odds); let m = w.mix(&said()); assert!(m[1].1 > 0.7 && (m.iter().map(|x| x.1).sum::<f32>() - 1.0).abs() < 1e-3, "{m:?}");
}
