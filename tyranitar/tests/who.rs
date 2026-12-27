//! Whom the other player seems to be goes from one game to the next
use tyranitar::foresee::*;
#[test] fn who_they_are_is_kept_between_games() {
    let start = [0.65, 0.05, 0.2, 0.05, 0.05];
    for k in 0..KINDS - 1 { let mut w = Watch::new(start, 0.95); w.odds = [0.05; KINDS]; w.odds[k] = 0.8;
        let kept = format!("{:.3}", 0.8 * format!("{:.3}", w.sign()).parse::<f32>().unwrap() + 0.16).parse::<f32>().unwrap(); let mut n = Watch::new(start, 0.95); n.recall(kept);
        assert!((n.odds.iter().sum::<f32>() - 1.0).abs() < 1e-3); assert!(n.odds[k] > 0.62, "{k}: {:?}", n.odds); assert!((0..KINDS).all(|j| j == k || n.odds[j] < start[j]), "{k}: {:?}", n.odds); }
    // nothing kept, a stranger, and what earlier versions kept change nothing
    for kept in [0.0, 0.8 * 0.5 + 0.16, 0.8 * 0.93 + 0.16] { let mut n = Watch::new(start, 0.95); let was = n.odds; n.recall(kept); assert_eq!(was, n.odds); }
}
