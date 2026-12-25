//! How close the two engines' matrix-game solvers get in the rounds their searches give them (`panel/gap/README.md`).
//! `solvecheck GAMES SEED`: random games of the sizes the searches use (cell = 0.5 + row effect + column effect + noise,
//! clamped to 0..1), solved by `metagross::search::solve` and `salamence::search::solve` from the starts the searches
//! use; printed: mean distance of the returned value from the game's value, and mean exploitability of the strategies
//! (what a best answer gains over the game's value, both sides added).
use salamence::search::Game;
use vgc::rng::Xoshiro;

fn exploit(m: &[f32], n: usize, k: usize, x: &[f32], y: &[f32]) -> f32 {
    // side 0 (rows) wants high: its best answer to y, and the columns' best answer to x
    let br0 = (0..n).map(|i| (0..k).map(|j| m[i * k + j] * y[j]).sum::<f32>()).fold(f32::MIN, f32::max);
    let br1 = (0..k).map(|j| (0..n).map(|i| m[i * k + j] * x[i]).sum::<f32>()).fold(f32::MAX, f32::min);
    br0 - br1
}
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let games: usize = a.get(1).map_or(2000, |x| x.parse().unwrap());
    let mut r = Xoshiro::new(a.get(2).map_or(1, |x| x.parse().unwrap()));
    let mut u = |s: f32| (r.next_f64() as f32 - 0.5) * 2.0 * s;
    println!("| game | solver | rounds | value off by | exploitability |\n|---|---|---|---|---|");
    for &(n, k, noise) in &[(5usize, 5usize, 0.15f32), (6, 6, 0.15), (16, 14, 0.15), (24, 16, 0.15), (5, 5, 0.05), (16, 14, 0.05)] {
        // rounds: Metagross new node 60, revisit 30 (regrets halved), root 300; Salamence 120, 40, 400
        let plans: [(&str, usize); 6] = [("mg", 30), ("mg", 60), ("mg", 300), ("sal", 40), ("sal", 120), ("sal", 400)];
        let mut tot = vec![(0f64, 0f64); plans.len()];
        for _ in 0..games {
            let (ro, co): (Vec<f32>, Vec<f32>) = ((0..n).map(|_| u(0.2)).collect(), (0..k).map(|_| u(0.2)).collect());
            let m: Vec<f32> = (0..n * k).map(|q| (0.5 + ro[q / k] + co[q % k] + u(noise)).clamp(0.0, 1.0)).collect();
            let mut g = Game::new([n, k]); g.m = m.clone();
            let exact = salamence::search::solve(&mut g, 20_000);
            for (z, &(who, it)) in plans.iter().enumerate() {
                let start = 0.1 / n as f32;
                let (v, x, y) = if who == "mg" {
                    let mut reg = [vec![start; n], vec![0.1 / k as f32; k]]; let mut mix = [vec![0.0; n], vec![0.0; k]];
                    let v = metagross::search::solve(&m, n, k, &mut reg, &mut mix, it);
                    (v, mix[0].clone(), mix[1].clone())
                } else {
                    let mut g = Game::new([n, k]); g.m = m.clone(); g.reg = [vec![start; n], vec![0.1 / k as f32; k]];
                    let v = salamence::search::solve(&mut g, it);
                    (v, g.mix[0].clone(), g.mix[1].clone())
                };
                tot[z].0 += (v - exact).abs() as f64; tot[z].1 += exploit(&m, n, k, &x, &y) as f64;
            }
        }
        for (z, (who, it)) in plans.iter().enumerate() { println!("| {n}x{k}, noise {noise} | {who} | {it} | {:.4} | {:.4} |", tot[z].0 / games as f64, tot[z].1 / games as f64) }
    }
}
