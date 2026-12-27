//! What a preview learns of one pair of plans goes to those like it; and the judge's 8-bit layers say what the full ones do
use tyranitar::{battle::*, bring::plans, pilot::*, rng::Rng, search::*, team::*, value::*};
#[test] fn plans_alike_learn_from_each_other() {
    let p = plans(6); let m = p.len(); let mut r = Rng::new(4); let fixed = vec![0.5f32; m * m]; let mut sum = vec![(0.0f32, 0.0f32); m * m];
    // leading 2 is worth 0.08 more than the first look thinks, facing 1 in front 0.05 less
    let real = |k: usize| { let (a, b) = (&p[k / m], &p[k % m]); 0.08 * a[..2].contains(&2) as u8 as f32 - 0.05 * b[..2].contains(&1) as u8 as f32 };
    for _ in 0..400 { let k = r.below(m * m); sum[k].0 += 0.5 + real(k) + 0.06 * (r.f() as f32 - 0.5); sum[k].1 += 1.0; }
    let got = alike(&[(&fixed, &sum)], &p, &p, 30.0); let far = |v: &dyn Fn(usize) -> f32| (0..m * m).map(|k| (v(k) - real(k)).powi(2)).sum::<f32>(); assert!(far(&|k| got[k]) < 0.1 * far(&|_| 0.0));
    let none = alike(&[(&fixed, &vec![(0.0, 0.0); m * m])], &p, &p, 30.0); assert!(none.iter().all(|x| *x == 0.0));
}
#[test] fn the_quick_judge_agrees_with_the_exact_one() {
    let raw = include_bytes!("../data/judge.net"); let (quick, exact) = (Deep::load(raw), Deep::with(raw, false)); let t = parse_teams(include_str!("../teams/ours.txt"), "ours").0; let mut r = Rng::new(3); let (mut n, mut sum) = (0, 0.0f64);
    for _ in 0..40 { let f = [0, 1].map(|_| t[r.below(t.len())].sets.iter().skip(r.below(3)).take(4).map(Mon::new).collect::<Vec<_>>()); let c = chart(&f[0], &f[1]); let mut b = Battle::new(&f[0], &f[1], Dice::Keyed(r.next())); b.start(&mut Bench(&c));
        while !b.over() && b.turn < 15 { let d = (quick.value(&b, &c) - exact.value(&b, &c)).abs(); assert!(d < 0.04, "{d}"); sum += d as f64; n += 1; let x = choose(&b, &c, [&WEIGHTS; 2], [FAST; 2]); b.play_turn(x, &mut Bench(&c)); } }
    assert!(sum / (n as f64) < 0.005, "{}", sum / n as f64);
}
