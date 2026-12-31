// how long each kind of layer takes: prof D HD LAYERS FF
use salamence::{big::*, net::Mat}; use std::time::Instant;
fn main() {
    let a: Vec<usize> = std::env::args().skip(1).map(|x| x.parse().unwrap()).collect(); let (d, hd, l, ff) = (a[0], a[1], a[2], a[3]); let n = 60;
    let m = |i: usize, o: usize| { let w = (0..i * o).map(|k| ((k * 7919 % 1000) as f32 / 1000.0 - 0.5) * 0.1).collect(); Pack::new(&Mat { i, o, w }, vec![0.1; o]) };
    let x: Vec<f32> = (0..n * 4 * d.max(ff)).map(|k| (k * 31 % 997) as f32 / 997.0 - 0.5).collect(); let mut y = vec![0f32; n * 4 * d.max(ff)];
    let mut sum = 0.0;
    for (name, i, o) in [("qkv", d, 3 * d), ("out", d, d), ("f1", d, ff), ("f2", ff, d)] {
        let p = m(i, o); let mut best = f64::MAX; for _ in 0..5 { let t = Instant::now(); for _ in 0..2000 { p.run(n, &x, &mut y); } best = best.min(t.elapsed().as_secs_f64() / 2000.0) }
        sum += best; println!("{name} {:.2} us, {:.0} GMAC/s", best * 1e6, (n * i * o) as f64 / best / 1e9);
    }
    println!("tiles {} : matrices {:.2} us a position (6 of 10 tokens)", tiles(), sum * l as f64 * 1e6 / 6.0);
}
