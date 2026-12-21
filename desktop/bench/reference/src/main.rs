//! `reference MS THREADS [SEED]`: position JSON lines in, one JSON line out for each: the value of every choice
//! after a long search (`vgc::advise::best` with no limit on how many choices it lists).
use std::io::{BufRead, Write};

fn main() {
    let arg = |i: usize, d: u64| std::env::args().nth(i).and_then(|s| s.parse().ok()).unwrap_or(d);
    let (ms, threads, seed) = (arg(1, 5000), arg(2, 4), arg(3, 1));
    let out = std::io::stdout();
    for line in std::io::stdin().lock().lines() {
        let v: serde_json::Value = serde_json::from_str(&line.expect("stdin")).expect("position JSON");
        let r = vgc::advise::best(&v, ms, threads as usize, seed, usize::MAX, 0.9);
        writeln!(out.lock(), "{r}").unwrap();
    }
}
