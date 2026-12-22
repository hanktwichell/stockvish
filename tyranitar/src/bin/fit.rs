//! Fits the pilots' evaluation on their own games: `fit TEAMS GAMES ROUNDS OUT`. Logistic regression (Newton, ridge) of who
//! won on what the board looked like each turn; each round plays with the last round's weights.
use tyranitar::{battle::*, pilot::*, rng::Rng, team::*};
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let (teams, _) = parse_teams(&std::fs::read_to_string(&a[1]).unwrap(), "t");
    let (n, rounds): (usize, usize) = (a[2].parse().unwrap(), a[3].parse().unwrap());
    let mut w = WEIGHTS;
    for round in 0..rounds {
        let data: Vec<Vec<([f32; NF], f32)>> = std::thread::scope(|s| (0..4).map(|k| { let teams = &teams; let w = &w; s.spawn(move || {
            let mut out = vec![]; let mut r = Rng::new((round * 1000 + k) as u64 + 5);
            for _ in 0..n / 4 {
                let mut pick = || { let mut t = teams[r.below(teams.len())].sets.clone(); r.shuffle(&mut t); t.truncate(4); t.iter().map(Mon::new).collect::<Vec<_>>() };
                let (x, y) = (pick(), pick()); let mut seen = vec![];
                let v = play_with(&x, &y, r.next(), [w, w], [FULL, FULL], &mut |b, c| seen.push(feats(b, c)));
                for f in seen { out.push((f, v)); }
            }
            out
        }) }).collect::<Vec<_>>().into_iter().map(|h| h.join().unwrap()).collect());
        let mut v = [0.0f64; NF]; let total: usize = data.iter().map(|d| d.len()).sum(); let mut loss = 0.0;
        for it in 0..12 {
            let mut h = vec![[0.0f64; NF]; NF]; let mut g = [0.0f64; NF]; loss = 0.0;
            for (f, y) in data.iter().flatten() {
                let z: f64 = f.iter().zip(&v).map(|(a, b)| *a as f64 * b).sum(); let p = 1.0 / (1.0 + (-z).exp()); let y = *y as f64;
                loss -= y * p.max(1e-9).ln() + (1.0 - y) * (1.0 - p).max(1e-9).ln(); let q = p * (1.0 - p);
                for i in 0..NF { if f[i] == 0.0 { continue; } g[i] += (y - p) * f[i] as f64; for j in 0..=i { h[i][j] += q * f[i] as f64 * f[j] as f64; } }
            }
            for i in 0..NF { for j in 0..i { h[j][i] = h[i][j]; } h[i][i] += 5.0; g[i] -= 5.0 * v[i]; }
            // Gauss-Jordan
            let mut m: Vec<Vec<f64>> = (0..NF).map(|i| { let mut r = h[i].to_vec(); r.push(g[i]); r }).collect();
            for i in 0..NF { let p = (i..NF).max_by(|&x, &y| m[x][i].abs().total_cmp(&m[y][i].abs())).unwrap(); m.swap(i, p); let d = m[i][i]; for x in &mut m[i] { *x /= d; } let row = m[i].clone(); for k in 0..NF { if k != i { let f = m[k][i]; for j in i..=NF { m[k][j] -= f * row[j]; } } } }
            let step: f64 = (0..NF).map(|i| m[i][NF].abs()).sum(); for i in 0..NF { v[i] += m[i][NF]; }
            if step < 1e-4 { let _ = it; break; }
        }
        for i in 0..NF { w[i] = v[i] as f32; }
        eprintln!("round {round}: {total} positions, log loss {:.4}", loss / total as f64);
        std::fs::write(&a[4], format!("[{}]\n", w.iter().map(|x| format!("{x:.4}")).collect::<Vec<_>>().join(", "))).unwrap();
    }
}
