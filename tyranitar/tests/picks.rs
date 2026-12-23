//! Predicting what the other side brings, and planning against it
use std::time::Duration;
use tyranitar::{battle::Mon, bring::plans, picks::sheet, player::Mind, search::{self, openings, LIMITS}, team::*};

fn six(k: usize) -> Vec<Mon> { parse_teams(include_str!("../teams/ours.txt"), "ours").0[k].sets.iter().map(Mon::new).collect() }

#[test] fn a_prediction_is_a_share_for_every_plan() {
    let (mind, ps, a, b) = (Mind::standard(), plans(6), six(0), six(1)); let t = openings(&mind.judge, &a, &b, 0); assert_eq!(t.len(), 90 * 90);
    for r in &mind.picks { let q = r.read(&sheet(&t, &ps, &b, &a), &ps); assert_eq!(q.len(), 90); assert!((q.iter().sum::<f32>() - 1.0).abs() < 1e-4 && q.iter().all(|x| *x >= 0.0)); }
}
#[test] fn the_table_does_not_depend_on_which_side_we_are() {
    let mind = Mind::standard(); let (a, b) = (six(2), six(3)); let (x, y) = (openings(&mind.judge, &a, &b, 0), openings(&mind.judge, &a, &b, 1)); let far = x.iter().zip(&y).map(|(p, q)| (p - q).abs()).fold(0.0, f32::max); assert!(far < 0.02, "{far}");
}
#[test] fn preview_expects_what_is_predicted_and_gains_by_it() {
    let (mind, ps, a, b) = (Mind::standard(), plans(6), six(0), six(1)); let mut l = LIMITS; l.time = Duration::ZERO;    // the first look only: no search, no dice
    let t = openings(&mind.judge, &a, &b, 0); let ladder = &mind.picks[0]; let q = ladder.read(&sheet(&t, &ps, &b, &a), &ps);
    let worth = |m: &[(tyranitar::bring::Plan, f32)]| -> f32 { m.iter().map(|(p, w)| { let i = ps.iter().position(|x| x == p).unwrap(); w * (0..90).map(|j| q[j] * t[i * 90 + j]).sum::<f32>() }).sum() };
    let (none, _) = search::preview(&mind.judge, &a, &[b.clone()], 0, &[], l, 1); let (lean, v) = search::preview(&mind.judge, &a, &[b.clone()], 0, &[(ladder, 0.95)], l, 1);
    assert!(worth(&lean[0]) >= worth(&none[0]) - 1e-3); assert!((0.0..=1.0).contains(&v));
    let top = (0..90).max_by(|x, y| q[*x].total_cmp(&q[*y])).unwrap(); assert!(lean[1].iter().any(|(p, _)| *p == ps[top]), "the likeliest plan is expected");
}
#[test] fn packed_teams_are_read() {
    let t = parse_packed("farigiraf||sitrusberry|armortail|trickroom,helpinghand,psychic,protect|calm|29,,14,,23,||||50|]Indeedee-F||RockyHelmet|PsychicSurge|FollowMe,HelpingHand,TrickRoom,Protect|Sassy|9,,32,,25,||||50|").unwrap();
    assert_eq!(t.len(), 2); assert_eq!(t[0].spread.sp, [29, 0, 14, 0, 23, 0]); assert_eq!(t[1].item_id(), "rockyhelmet"); assert_eq!(t[1].moves.len(), 4); assert!(parse_packed("nobody||||tackle|calm|").is_none());
}
