//! `port NET TEAMS HABIT.json`: the lab's preview without searches (time 0) with and without the ladder model; must print the same as the same program built on Salamence v1.4 itself.
use salamence::{habit::Habit, net::Store, player::Sal, preview::{preview, HABIT}};
use std::time::Duration;
fn main() {
    let a: Vec<String> = std::env::args().collect(); let teams = lab::read_teams(&a[2]); let h: &'static Habit = Box::leak(Box::new(Habit::load(&a[3]).unwrap()));
    for g in 0..6usize { let b = vgc::state::Battle::new([&teams[g * 7].1, &teams[g * 11 + 3].1]); for s in 0..2 { for lean in [0.5f32, 0.0] {
        let q = Sal::new(&format!("sal:{}:learn=1", a[1]), 0); let mut p = q.p.clone(); p.steps = 40; p.mine = 12; p.theirs = 12; HABIT.set((lean > 0.0).then_some((h, lean)));
        let f = preview(q.net, &mut Store::new(), &[(1.0, b)], s, Duration::ZERO, &p, 0, 77 + g as u64, None);
        println!("{g} {s} {lean} {:.6} {}", f.value, f.mix.iter().map(|x| format!("{:.5}", x.1)).collect::<Vec<_>>().join(" ")); } } }
}
