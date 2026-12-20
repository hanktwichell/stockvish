//! A debugging aid for game review: plays one turn of a record's position (`tools/logs/ingest.js` output) with the
//! given choices and prints the log and the evaluation after it; with PLAYOUTS, also plays the game out that many
//! times from there with SPEC on both sides and prints player 1's win rate (the position's value under that play).
//!
//!   probe FILE TURN "P1 CHOICE" "P2 CHOICE" [SEEDS] [PLAYOUTS] [SPEC]
use vgc::position::from_json;
use vgc::rng::Xoshiro;
use vgc::sim::Ctx;
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let turn: i64 = a[2].parse().unwrap();
    let line = std::fs::read_to_string(&a[1]).unwrap().lines().find(|l| l.contains(&format!("\"turn\":{turn},"))).unwrap().to_string();
    let v: serde_json::Value = serde_json::from_str(&line).unwrap();
    let b = from_json(&v["state"]).unwrap().battle;
    let l0 = b.legal_choices(0, false);
    let l1 = b.legal_choices(1, false);
    let pick = |s: &str, l: &Vec<vgc::sim::choice::Choice>, side: usize| -> usize {
        l.iter().position(|c| b.choice_string(side, c) == s).unwrap_or_else(|| {
            for c in l { eprintln!("  {}", b.choice_string(side, c)); }
            panic!("no choice {s}")
        })
    };
    let (i, j) = (pick(&a[3], &l0, 0), pick(&a[4], &l1, 1));
    for seed in 0..a.get(5).and_then(|x| x.parse().ok()).unwrap_or(1u64) {
        let mut t = b;
        let mut log = vec![];
        let mut r = Xoshiro::new(seed + 1);
        let mut cx = Ctx::with_log(&mut r, &mut log);
        t.choose(&mut cx, [l0[i], l1[j]]);
        println!("--- seed {seed}: eval {:.3}", vgc::search::eval::evaluate(&t));
        for l in &log { println!("{l}"); }
    }
    let n: usize = a.get(6).and_then(|x| x.parse().ok()).unwrap_or(0);
    let spec = a.get(7).cloned().unwrap_or_else(|| "search:100".into());
    if n > 0 {
        use vgc::search::player::{from_spec, Player};
        let wins = std::sync::atomic::AtomicUsize::new(0);
        let next = std::sync::atomic::AtomicUsize::new(0);
        std::thread::scope(|sc| {
            for _ in 0..4 {
                sc.spawn(|| loop {
                    let g = next.fetch_add(1, std::sync::atomic::Ordering::SeqCst);
                    if g >= n { break; }
                    let mut t = b;
                    let mut r = Xoshiro::new(1000 + g as u64);
                    let mut cx = Ctx::new(&mut r);
                    t.choose(&mut cx, [l0[i], l1[j]]);
                    let mut p0 = from_spec(&spec, 7 * g as u64 + 1);
                    let mut p1 = from_spec(&spec, 7 * g as u64 + 2);
                    let mut steps = 0;
                    while !t.ended && steps < 300 {
                        steps += 1;
                        let c0 = p0.choose(&t, 0);
                        let c1 = p1.choose(&t, 1);
                        t.choose(&mut cx, [c0, c1]);
                    }
                    if t.winner == Some(0) { wins.fetch_add(1, std::sync::atomic::Ordering::SeqCst); }
                });
            }
        });
        let w = wins.load(std::sync::atomic::Ordering::SeqCst);
        println!("playouts: p1 won {w}/{n} = {:.3} ({spec})", w as f64 / n as f64);
    }
}
