//! Fits the learned evaluation: logistic regression of the result on the feature differences (no bias, so the
//! evaluation stays symmetric), by Newton's method with a little L2. `train_eval OUT.json DATA.csv...`
//! Games are split 80/20 (by game, in file order) to report held-out log loss and accuracy.
use vgc::search::features::{N, NAMES};

fn solve(a: &mut [[f64; N]; N], b: &mut [f64; N]) -> [f64; N] {
    // Gaussian elimination with partial pivoting
    for c in 0..N {
        let piv = (c..N).max_by(|&i, &j| a[i][c].abs().partial_cmp(&a[j][c].abs()).unwrap()).unwrap();
        a.swap(c, piv);
        b.swap(c, piv);
        let d = a[c][c];
        if d.abs() < 1e-12 {
            continue;
        }
        for r in 0..N {
            if r != c {
                let f = a[r][c] / d;
                if f != 0.0 {
                    for k in c..N {
                        a[r][k] -= f * a[c][k];
                    }
                    b[r] -= f * b[c];
                }
            }
        }
    }
    let mut x = [0f64; N];
    for i in 0..N {
        x[i] = if a[i][i].abs() < 1e-12 { 0.0 } else { b[i] / a[i][i] };
    }
    x
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let out = &args[1];
    let mut games: Vec<Vec<(f64, [f64; N])>> = vec![];
    for f in &args[2..] {
        let text = std::fs::read_to_string(f).unwrap();
        let mut last_turn = u32::MAX;
        for line in text.lines() {
            let v: Vec<&str> = line.split(',').collect();
            if v.len() != N + 2 && v.len() != 2 * N + 2 {
                continue;
            }
            let y: f64 = v[0].parse().unwrap();
            let turn: u32 = v[1].parse().unwrap();
            let mut x = [0f64; N];
            let paired = v.len() == 2 * N + 2;
            for i in 0..N {
                x[i] = v[2 + i].parse().unwrap();
                if paired {
                    // side 0's and side 1's features: the model sees the difference
                    x[i] -= v[2 + N + i].parse::<f64>().unwrap();
                }
            }
            if turn <= last_turn || games.is_empty() {
                games.push(vec![]);
            }
            last_turn = turn;
            games.last_mut().unwrap().push((y, x));
        }
    }
    // DROP=name,name: leave features out (their weight stays 0)
    let drop: Vec<usize> = std::env::var("DROP").unwrap_or_default().split(',').filter_map(|n| NAMES.iter().position(|x| x == &n)).collect();
    for g in games.iter_mut() {
        for (_, x) in g.iter_mut() {
            for &i in &drop {
                x[i] = 0.0;
            }
        }
    }
    let split = games.len() * 4 / 5;
    let train: Vec<&(f64, [f64; N])> = games[..split].iter().flatten().collect();
    let test: Vec<&(f64, [f64; N])> = games[split..].iter().flatten().collect();
    eprintln!("{} games, {} train rows, {} test rows", games.len(), train.len(), test.len());
    let lambda = 1e-3 * train.len() as f64;
    let mut w = [0f64; N];
    for it in 0..30 {
        let mut g = [0f64; N];
        let mut h = [[0f64; N]; N];
        for (y, x) in &train {
            let z: f64 = (0..N).map(|i| w[i] * x[i]).sum();
            let p = 1.0 / (1.0 + (-z).exp());
            let r = p - y;
            let s = p * (1.0 - p);
            for i in 0..N {
                g[i] += r * x[i];
                for j in 0..N {
                    h[i][j] += s * x[i] * x[j];
                }
            }
        }
        for i in 0..N {
            g[i] += lambda * w[i];
            h[i][i] += lambda;
        }
        let step = solve(&mut h, &mut g);
        let mut mx = 0f64;
        for i in 0..N {
            w[i] -= step[i];
            mx = mx.max(step[i].abs());
        }
        if mx < 1e-7 {
            eprintln!("converged after {} iterations", it + 1);
            break;
        }
    }
    let eval = |rows: &[&(f64, [f64; N])], w: &[f64; N]| {
        let (mut ll, mut acc, mut n) = (0f64, 0f64, 0f64);
        for (y, x) in rows {
            let z: f64 = (0..N).map(|i| w[i] * x[i]).sum();
            let p = (1.0 / (1.0 + (-z).exp())).clamp(1e-6, 1.0 - 1e-6);
            ll -= y * p.ln() + (1.0 - y) * (1.0 - p).ln();
            if (p > 0.5) == (*y > 0.5) {
                acc += 1.0;
            }
            n += 1.0;
        }
        (ll / n, acc / n)
    };
    let (ll, acc) = eval(&test, &w);
    let (tl, ta) = eval(&train, &w);
    eprintln!("train log loss {tl:.4} acc {ta:.3}; test log loss {ll:.4} acc {acc:.3} (coin: 0.6931)");
    for i in 0..N {
        eprintln!("  {:16} {:+.4}", NAMES[i], w[i]);
    }
    let js = serde_json::json!({"names": NAMES, "w": w.to_vec(), "test_logloss": ll, "test_acc": acc, "rows": train.len()});
    std::fs::write(out, serde_json::to_string_pretty(&js).unwrap()).unwrap();
}
