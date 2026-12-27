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
    // plans are chosen by the search's network, the prediction read from the small one's table
    struct Same<'a>(&'a dyn search::Judge); impl search::Judge for Same<'_> { fn value(&self, b: &tyranitar::battle::Battle, c: &tyranitar::pilot::Chart) -> f32 { self.0.value(b, c) } } let t = openings(&Same(&mind.judge), &a, &b, 0);
    let worth = |m: &[(tyranitar::bring::Plan, f32)]| -> f32 { m.iter().map(|(p, w)| { let i = ps.iter().position(|x| x == p).unwrap(); w * (0..90).map(|j| q[j] * t[i * 90 + j]).sum::<f32>() }).sum() };
    let (none, _) = search::preview(&mind.judge, &a, &[b.clone()], 0, &[], l, 1); let (lean, v) = search::preview(&mind.judge, &a, &[b.clone()], 0, &[(ladder, 0.95)], l, 1);
    assert!(worth(&lean[0]) >= worth(&none[0]) - 1e-3); assert!((0.0..=1.0).contains(&v));
    let top = (0..90).max_by(|x, y| q[*x].total_cmp(&q[*y])).unwrap(); assert!(lean[1].iter().any(|(p, _)| *p == ps[top]), "the likeliest plan is expected");
}
#[test] fn packed_teams_are_read() {
    let t = parse_packed("farigiraf||sitrusberry|armortail|trickroom,helpinghand,psychic,protect|calm|29,,14,,23,||||50|]Indeedee-F||RockyHelmet|PsychicSurge|FollowMe,HelpingHand,TrickRoom,Protect|Sassy|9,,32,,25,||||50|").unwrap();
    assert_eq!(t.len(), 2); assert_eq!(t[0].spread.sp, [29, 0, 14, 0, 23, 0]); assert_eq!(t[1].item_id(), "rockyhelmet"); assert_eq!(t[1].moves.len(), 4); assert!(parse_packed("nobody||||tackle|calm|").is_none());
}
#[test] fn earlier_games_move_the_prediction_and_our_choice() {
    use tyranitar::picks::Past; let ps = plans(6); let v = serde_json::json!({"oppPreview": {"n": 30, "leads": [[1, 0, 24], [2, 3, 6]], "brought": [30, 30, 24, 24, 6, 6]}, "ownResults": {"games": [[[2, 3], [2, 3, 0, 1], 0], [[3, 2], [2, 3, 0, 1], 0], [[0, 1], [0, 1, 2, 3], 1]]}});
    let past = Past::read(&v); assert_eq!((past.leads.len(), past.ours.len()), (2, 3)); let mut q = vec![0.8 / 90.0; 90]; past.recall(&mut q, &ps); assert!((q.iter().sum::<f32>() - 0.8).abs() < 1e-3);
    let lead = |a: u8, b: u8| ps.iter().zip(&q).filter(|(p, _)| p[..2] == [a, b]).map(|x| x.1).sum::<f32>(); assert!(lead(0, 1) > 0.4 && lead(2, 3) > lead(4, 5)); let w = past.worth(&ps); let at = |a: u8, b: u8| w[ps.iter().position(|p| p[..2] == [a, b]).unwrap()];
    assert!(at(0, 1) > 0.0 && at(2, 3) < 0.0 && at(4, 5) == 0.0); let mut z = vec![0.8 / 90.0; 90]; Past::default().recall(&mut z, &ps); assert!(z.iter().all(|x| *x == 0.8 / 90.0)); assert!(Past::default().worth(&ps).iter().all(|x| *x == 0.0));
}
/// Who may be in the back follows from what was expected at preview and whom they have shown
#[test]
fn the_back_follows_from_the_leads() {
    use tyranitar::bring::backs;
    let all = [([0, 1, 2, 3], 0.4), ([1, 0, 2, 4], 0.2), ([0, 1, 4, 5], 0.0), ([0, 2, 1, 3], 0.4)];
    let get = |v: &[(Vec<u8>, f32)], b: &[u8]| v.iter().find(|x| x.0 == b).map_or(0.0, |x| x.1);
    let v = backs(&all, Some([1, 0]), &[0, 1], 0.1); assert_eq!(v.len(), 3); assert!((v.iter().map(|x| x.1).sum::<f32>() - 1.0).abs() < 1e-5);
    assert!((get(&v, &[2, 3]) - (0.9 * 2.0 / 3.0 + 0.1 / 3.0)).abs() < 1e-5); assert!((get(&v, &[4, 5]) - 0.1 / 3.0).abs() < 1e-5);   // unexpected, not impossible
    // a third one seen; the leads forgotten, so the plan that led otherwise counts too
    let v = backs(&all, None, &[0, 1, 2], 0.0); assert_eq!(v.len(), 2); assert!((get(&v, &[3]) - 0.8).abs() < 1e-5 && (get(&v, &[4]) - 0.2).abs() < 1e-5);
    assert!(backs(&all, Some([4, 5]), &[4, 5], 0.1).is_empty());
}
