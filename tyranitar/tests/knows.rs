//! The predictors that know the Pokémon
use tyranitar::{battle::*, foresee::*, pilot::chart, player::Mind, team::*};
fn battle() -> Battle { let t = parse_teams(include_str!("../teams/ours.txt"), "t").0; let m = |k: usize| -> Vec<Mon> { t[k].sets.iter().take(4).map(Mon::new).collect() }; Battle::new(&m(0), &m(1), Dice::Fixed(0.5)) }
#[test]
fn shares_for_every_action_on_both_ladders() {
    let b = battle(); let c = chart(&b.sides[0].mons[..4], &b.sides[1].mons[..4]); let mut said = vec![];
    for m in [Mind::standard(), Mind::standard().open()] { assert!(m.readers[0].knows()); let g = expect(&m.readers, &m.judge, &c, &b, 1); assert!(g.len() > 10);
        for k in 0..KINDS { let t: f32 = g.iter().map(|x| x.1[k]).sum(); assert!((t - 1.0).abs() < 1e-3, "kind {k}: {t}"); assert!(g.iter().all(|x| x.1[k] >= 0.0)); } said.push(g.iter().map(|x| x.1[0]).collect::<Vec<_>>()); }
    assert!(said[0].iter().zip(&said[1]).any(|(x, y)| (x - y).abs() > 0.01), "the two ladders are foreseen alike");
}
#[test]
fn it_matters_which_pokemon_it_is() {
    let b = battle(); let m = Mind::standard(); let c = chart(&b.sides[0].mons[..4], &b.sides[1].mons[..4]); let v = view(&m.judge, &c, &b, 1); let f = features(&b, &c, &v, 1); let g = who(&b, &v, 1); let p = m.readers[0].read(&f, &g);
    let mut h = g.clone(); h.iter_mut().for_each(|x| { x[10] = 0.0; x[11] = 0.0; }); let q = m.readers[0].read(&f, &h); assert!(p.iter().zip(&q).any(|(x, y)| (x - y).abs() > 1e-3));
}
