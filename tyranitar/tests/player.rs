//! Two players finish a game by themselves with actions the simulator allows
use std::time::Duration;
use tyranitar::{battle::*, bring::pick, pilot::{Bench, MAX_TURNS}, player::*, team::parse_teams};
#[test]
fn a_whole_game() {
    let (t, _) = parse_teams(include_str!("../teams/ours.txt"), "t"); let mut mind = Mind::standard();
    // with predictions in the turns' searches, as on the ladder, and without
    for g in 0..4usize { mind.turn = if g % 2 == 0 { 0.95 } else { 0.0 };
        let six = [&t[g], &t[g + 5]].map(|t| t.sets.iter().map(Mon::new).collect::<Vec<_>>()); let mut p = [0, 1].map(|s| Player::new(&mind, s, six.clone(), Duration::from_millis(10), g as u64));
        let four = [pick(&six[0], &p[0].preview()), pick(&six[1], &p[1].preview())]; for x in &mut p { x.start(&four); }
        let mut b = Battle::new(&four[0], &four[1], Dice::Keyed(g as u64)); let c = tyranitar::pilot::chart(&four[0], &four[1]); b.start(&mut Bench(&c)); let mut turns = 0;
        while !b.over() && b.turn < MAX_TURNS {
            let j = [p[0].choose(&b), p[1].choose(&b)]; p[0].saw(&b, &j[1]); p[1].saw(&b, &j[0]);
            for s in 0..2 { for i in 0..2 { let u = s * 2 + i; match j[s][i] { Act::Move { slot, .. } if slot < 4 => assert!(b.up(u) && b.usable(u) >> slot & 1 == 1), Act::Switch(k) => assert!(b.bench(s).any(|x| x == k)), _ => {} } } }
            b.play_turn([j[0][0], j[0][1], j[1][0], j[1][1]], &mut Bench(&c)); turns += 1;
        }
        assert!(b.over(), "no end after {turns} turns"); assert_eq!(p[0].trust.len(), if mind.turn > 0.0 { turns } else { 0 }); assert!(p[0].trust.iter().all(|t| (0.0..=0.95).contains(t)));
    }
}
/// It still searches when a game has gone on for longer than the pilots play
#[test]
fn a_long_game() {
    let (t, _) = parse_teams(include_str!("../teams/ours.txt"), "t"); let mind = Mind::standard(); let six = [&t[0], &t[5]].map(|t| t.sets.iter().map(Mon::new).collect::<Vec<_>>()); let mut p = Player::new(&mind, 0, six.clone(), Duration::from_millis(300), 1);
    let four = six.each_ref().map(|t| pick(t, &[0, 1, 2, 3])); p.start(&four); let c = tyranitar::pilot::chart(&four[0], &four[1]); let mut b = Battle::new(&four[0], &four[1], Dice::Keyed(1)); b.start(&mut Bench(&c));
    for turn in [MAX_TURNS - 1, MAX_TURNS, 250] { b.turn = turn; let f = p.choose_worlds(&[(b, c)], None); assert!(!f.mix[0].is_empty() && f.value.is_finite() && f.nodes > 1, "turn {turn}: {} positions", f.nodes); }
}
/// The action played is the mix's likeliest, unless told to draw from it
#[test]
fn the_likeliest_or_a_draw() {
    let m = [('a', 0.2), ('b', 0.5), ('c', 0.3)]; assert_eq!(sharpen(&m, 0.0), vec![('b', 1.0)]); assert_eq!(sharpen(&m, 1.0).iter().map(|x| (x.1 * 1e4).round()).collect::<Vec<_>>(), [2000.0, 5000.0, 3000.0]);
    let q = sharpen(&m, 2.0); assert!((q.iter().map(|x| x.1).sum::<f32>() - 1.0).abs() < 1e-5 && q[1].1 > 0.6); assert!(sharpen::<char>(&[], 0.0).is_empty()); assert_eq!(Mind::standard().sharp, 0.0);
}
