//! One mix against several possible opponents
use tyranitar::search::{nash, nash_worlds};
#[test]
fn one_world_is_the_plain_game() {
    let a = [0.9, 0.2, 0.4, 0.3, 0.7, 0.5]; let (p, v) = nash(&a, 2, 3, 3000); let (x, y, w) = nash_worlds(&[a.to_vec()], 2, 3000);
    assert!((v - w[0]).abs() < 2e-3); for i in 0..2 { assert!((p[0][i] - x[i]).abs() < 0.02); } for i in 0..3 { assert!((p[1][i] - y[0][i]).abs() < 0.02); }
}
#[test]
fn one_answer_for_all_worlds() {
    // each world has its own perfect answer and a safe action does nearly as well in both: not knowing the world, play safe
    let (a, b) = (vec![1.0, 0.0, 0.8], vec![0.0, 1.0, 0.8]); let (p, _, v) = nash_worlds(&[a, b], 3, 2000); assert!(p[2] > 0.98, "{p:?}"); assert!(v.iter().all(|v| (v - 0.8).abs() < 0.02));
    // the other side knows which world it is: matching pennies in one, and in the other our first action is simply better by 0.4.
    // Even odds are best for us, and in the pennies it answers 30 to 70 to take that 0.4 back
    let (a, b) = (vec![1.0, 0.0, 0.0, 1.0], vec![0.6, 0.6, 0.2, 0.2]); let (p, q, _) = nash_worlds(&[a, b], 2, 5000); assert!((p[0] - 0.5).abs() < 0.01 && (q[0][0] - 0.3).abs() < 0.01, "{p:?} {q:?}");
}
