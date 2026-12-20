//! Fits the network evaluation (src/search/mlp.rs) on self-play data with both sides' features (selfgen's paired
//! format): `train_mlp OUT.json DATA.csv... [hidden=16] [epochs=40] [lr=0.003] [l2=1e-4] [seed=1]`.
//! Games split 80/20 in file order; the epoch with the best held-out log loss is kept.
use std::collections::HashMap;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::features::N;
use vgc::search::mlp::Mlp;

type Row = (f32, [f32; N], [f32; N]);

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let kv: HashMap<String, String> =
        args[2..].iter().filter_map(|a| a.split_once('=').map(|(k, v)| (k.to_string(), v.to_string()))).collect();
    let get = |k: &str, d: &str| kv.get(k).cloned().unwrap_or_else(|| d.to_string());
    let hidden: usize = get("hidden", "16").parse().unwrap();
    let epochs: usize = get("epochs", "40").parse().unwrap();
    let lr: f32 = get("lr", "0.003").parse().unwrap();
    let l2: f32 = get("l2", "1e-4").parse().unwrap();
    let seed: u64 = get("seed", "1").parse().unwrap();
    let mut games: Vec<Vec<Row>> = vec![];
    for f in args[2..].iter().filter(|a| !a.contains('=')) {
        let text = std::fs::read_to_string(f).unwrap();
        let mut last = u32::MAX;
        for line in text.lines() {
            let v: Vec<&str> = line.split(',').collect();
            if v.len() != 2 * N + 2 {
                continue;
            }
            let y: f32 = v[0].parse().unwrap();
            let turn: u32 = v[1].parse().unwrap();
            let mut a = [0f32; N];
            let mut c = [0f32; N];
            for i in 0..N {
                a[i] = v[2 + i].parse().unwrap();
                c[i] = v[2 + N + i].parse().unwrap();
            }
            if turn <= last || games.is_empty() {
                games.push(vec![]);
            }
            last = turn;
            games.last_mut().unwrap().push((y, a, c));
        }
    }
    let split = games.len() * 4 / 5;
    let mut train: Vec<Row> = games[..split].iter().flatten().cloned().collect();
    let test: Vec<Row> = games[split..].iter().flatten().cloned().collect();
    eprintln!("{} games, {} train rows, {} test rows", games.len(), train.len(), test.len());
    // standardization over both sides
    let mut mean = vec![0f32; N];
    let mut sq = vec![0f32; N];
    for (_, a, c) in &train {
        for i in 0..N {
            mean[i] += a[i] + c[i];
            sq[i] += a[i] * a[i] + c[i] * c[i];
        }
    }
    let n = 2.0 * train.len() as f32;
    let std: Vec<f32> = (0..N).map(|i| ((sq[i] / n - (mean[i] / n).powi(2)).max(1e-6)).sqrt()).collect();
    let mean: Vec<f32> = mean.iter().map(|m| m / n).collect();
    let mut net = Mlp::new(hidden, mean, std, seed);
    let np = net.n_params();
    let (mut m1, mut m2) = (vec![0f32; np], vec![0f32; np]);
    let (b1, b2) = (0.9f32, 0.999f32);
    let mut t = 0i32;
    let mut rng = Xoshiro::new(seed);
    let loss = |net: &Mlp, rows: &[Row]| -> (f64, f64) {
        let (mut l, mut acc) = (0f64, 0f64);
        for (y, a, c) in rows {
            let p = (1.0 / (1.0 + (-net.logit(a, c)).exp())).clamp(1e-6, 1.0 - 1e-6) as f64;
            l -= *y as f64 * p.ln() + (1.0 - *y as f64) * (1.0 - p).ln();
            if (p > 0.5) == (*y > 0.5) {
                acc += 1.0;
            }
        }
        (l / rows.len() as f64, acc / rows.len() as f64)
    };
    let mut best = (f64::MAX, net.clone(), 0);
    let batch = 256;
    for ep in 0..epochs {
        for i in (1..train.len()).rev() {
            let j = rng.random(i as u32 + 1) as usize;
            train.swap(i, j);
        }
        for chunk in train.chunks(batch) {
            let mut grad = vec![0f32; np];
            for (y, a, c) in chunk {
                let p = 1.0 / (1.0 + (-net.logit(a, c)).exp());
                net.backward(a, c, (p - y) / chunk.len() as f32, &mut grad);
            }
            // L2 on the weights (all parameters, small)
            let params: Vec<f32> = net.w1.iter().chain(&net.b1).chain(&net.v).chain(&net.wl).copied().collect();
            t += 1;
            let mut step = vec![0f32; np];
            for k in 0..np {
                let g = grad[k] + l2 * params[k];
                m1[k] = b1 * m1[k] + (1.0 - b1) * g;
                m2[k] = b2 * m2[k] + (1.0 - b2) * g * g;
                let mh = m1[k] / (1.0 - b1.powi(t));
                let vh = m2[k] / (1.0 - b2.powi(t));
                step[k] = lr * mh / (vh.sqrt() + 1e-8);
            }
            net.apply(&step);
        }
        let (tl, ta) = loss(&net, &test);
        if tl < best.0 {
            best = (tl, net.clone(), ep);
        }
        if ep % 5 == 4 || ep + 1 == epochs {
            let (rl, _) = loss(&net, &train);
            eprintln!("epoch {ep}: train {rl:.4}, test {tl:.4} acc {ta:.3}");
        }
    }
    let (tl, ta) = loss(&best.1, &test);
    eprintln!("best epoch {}: test log loss {tl:.4} acc {ta:.3}", best.2);
    let mut js = best.1.to_json();
    js["test_logloss"] = serde_json::json!(tl);
    std::fs::write(&args[1], serde_json::to_string(&js).unwrap()).unwrap();
}
