//! Zero-sum matrix games: regret matching+ with alternating updates and linearly weighted averages.

pub struct Solution {
    /// Row player's (maximizer's) mixed strategy.
    pub row: Vec<f32>,
    /// Column player's (minimizer's) mixed strategy.
    pub col: Vec<f32>,
    /// Value of the game under the average strategies (row's expected payoff).
    pub value: f32,
}

fn strategy_from(regret: &[f32], out: &mut [f32]) {
    let s: f32 = regret.iter().sum();
    if s > 0.0 {
        for (o, r) in out.iter_mut().zip(regret) {
            *o = r / s;
        }
    } else {
        let u = 1.0 / out.len() as f32;
        out.iter_mut().for_each(|o| *o = u);
    }
}

/// The game's value with only the payoffs its solution needs computed (double oracle): solve among a few rows and
/// columns, give each side its best reply to the other's mix out of all its choices, and go on until neither gains
/// more than `eps`. Returns the value (within `eps` of the whole matrix's) and how many payoffs were computed.
pub fn solve_lazy(rows: usize, cols: usize, iters: usize, eps: f32, mut pay: impl FnMut(usize, usize) -> f32) -> (f32, usize) {
    if rows == 0 || cols == 0 {
        return (0.5, 0);
    }
    let mut m = vec![f32::NAN; rows * cols];
    let mut done = 0;
    let mut at = |i: usize, j: usize| {
        let x = &mut m[i * cols + j];
        if x.is_nan() {
            *x = pay(i, j);
            done += 1;
        }
        *x
    };
    // the start: the column that hurts row 0 most, the row that answers it best
    let arg = |n: usize, f: &mut dyn FnMut(usize) -> f32| {
        let mut b = (0, f32::MIN);
        for k in 0..n {
            let v = f(k);
            if v > b.1 {
                b = (k, v);
            }
        }
        b
    };
    let j0 = arg(cols, &mut |j| -at(0, j)).0;
    let i0 = arg(rows, &mut |i| at(i, j0)).0;
    let (mut rs, mut cs) = (vec![i0], vec![j0]);
    loop {
        let sub: Vec<f32> = rs.iter().flat_map(|&i| cs.iter().map(move |&j| (i, j))).map(|(i, j)| at(i, j)).collect();
        let sol = solve(&sub, rs.len(), cs.len(), iters);
        // choices played under 1% of the time don't pull a whole row or column of payoffs in
        let mix = |ks: &[usize], p: &[f32]| -> Vec<(usize, f32)> {
            let keep: Vec<(usize, f32)> = ks.iter().copied().zip(p.iter().copied()).filter(|x| x.1 >= 0.01).collect();
            let z: f32 = keep.iter().map(|x| x.1).sum();
            keep.into_iter().map(|(k, x)| (k, x / z)).collect()
        };
        let (x, y) = (mix(&rs, &sol.row), mix(&cs, &sol.col));
        let (bi, up) = arg(rows, &mut |i| y.iter().map(|&(j, q)| q * at(i, j)).sum());
        let (bj, lo) = arg(cols, &mut |j| -x.iter().map(|&(i, p)| p * at(i, j)).sum::<f32>());
        let (up, lo) = (up, -lo);
        let (new_i, new_j) = (!rs.contains(&bi), !cs.contains(&bj));
        if up - lo <= 2.0 * eps || (!new_i && !new_j) {
            return ((up + lo) / 2.0, done);
        }
        if new_i {
            rs.push(bi);
        }
        if new_j {
            cs.push(bj);
        }
    }
}

/// Solves the game with payoff matrix `m` (row-major, `rows` x `cols`, payoff to the row player).
pub fn solve(m: &[f32], rows: usize, cols: usize, iters: usize) -> Solution {
    assert_eq!(m.len(), rows * cols);
    if rows == 0 || cols == 0 {
        return Solution { row: vec![1.0; rows.min(1)], col: vec![1.0; cols.min(1)], value: 0.5 };
    }
    let mut rr = vec![0f32; rows];
    let mut rc = vec![0f32; cols];
    let mut x = vec![0f32; rows];
    let mut y = vec![0f32; cols];
    let mut ax = vec![0f64; rows];
    let mut ay = vec![0f64; cols];
    let mut ur = vec![0f32; rows];
    let mut uc = vec![0f32; cols];
    for t in 1..=iters {
        // row player
        strategy_from(&rc, &mut y);
        strategy_from(&rr, &mut x);
        for i in 0..rows {
            let row = &m[i * cols..(i + 1) * cols];
            ur[i] = row.iter().zip(&y).map(|(a, b)| a * b).sum();
        }
        let v: f32 = ur.iter().zip(&x).map(|(a, b)| a * b).sum();
        for i in 0..rows {
            rr[i] = (rr[i] + ur[i] - v).max(0.0);
        }
        strategy_from(&rr, &mut x);
        // column player against the updated row strategy
        uc.iter_mut().for_each(|u| *u = 0.0);
        for i in 0..rows {
            let xi = x[i];
            if xi == 0.0 {
                continue;
            }
            let row = &m[i * cols..(i + 1) * cols];
            for j in 0..cols {
                uc[j] += xi * row[j];
            }
        }
        let vc: f32 = uc.iter().zip(&y).map(|(a, b)| a * b).sum();
        for j in 0..cols {
            rc[j] = (rc[j] + vc - uc[j]).max(0.0);
        }
        let w = t as f64;
        for i in 0..rows {
            ax[i] += w * x[i] as f64;
        }
        strategy_from(&rc, &mut y);
        for j in 0..cols {
            ay[j] += w * y[j] as f64;
        }
    }
    let sx: f64 = ax.iter().sum();
    let sy: f64 = ay.iter().sum();
    let row: Vec<f32> = ax.iter().map(|a| (a / sx) as f32).collect();
    let col: Vec<f32> = ay.iter().map(|a| (a / sy) as f32).collect();
    let mut value = 0f32;
    for i in 0..rows {
        for j in 0..cols {
            value += row[i] * col[j] * m[i * cols + j];
        }
    }
    Solution { row, col, value }
}

/// A Bayesian game: the column player is one of several types (blocks of columns `[start, start+len)` with prior
/// weight `w`), each with its own strategy; the row player plays one strategy against the mixture. Payoff matrix as
/// in `solve`, over all blocks' columns. The returned `col` holds each block's strategy (each sums to 1).
pub fn solve_blocks(m: &[f32], rows: usize, blocks: &[(usize, usize, f32)], iters: usize) -> Solution {
    let cols: usize = blocks.iter().map(|b| b.1).sum();
    assert_eq!(m.len(), rows * cols);
    if blocks.len() == 1 {
        return solve(m, rows, cols, iters);
    }
    let wsum: f32 = blocks.iter().map(|b| b.2).sum::<f32>().max(1e-9);
    let mut cw = vec![0f32; cols];
    for &(st, len, w) in blocks {
        cw[st..st + len].iter_mut().for_each(|x| *x = w / wsum);
    }
    let mut rr = vec![0f32; rows];
    let mut rc = vec![0f32; cols];
    let mut x = vec![0f32; rows];
    let mut y = vec![0f32; cols];
    let mut ax = vec![0f64; rows];
    let mut ay = vec![0f64; cols];
    let mut ur = vec![0f32; rows];
    let mut uc = vec![0f32; cols];
    let ystrat = |rc: &[f32], y: &mut [f32]| {
        for &(st, len, _) in blocks {
            strategy_from(&rc[st..st + len], &mut y[st..st + len]);
        }
    };
    for t in 1..=iters {
        ystrat(&rc, &mut y);
        strategy_from(&rr, &mut x);
        for i in 0..rows {
            let row = &m[i * cols..(i + 1) * cols];
            ur[i] = row.iter().zip(&y).zip(&cw).map(|((a, b), w)| a * b * w).sum();
        }
        let v: f32 = ur.iter().zip(&x).map(|(a, b)| a * b).sum();
        for i in 0..rows {
            rr[i] = (rr[i] + ur[i] - v).max(0.0);
        }
        strategy_from(&rr, &mut x);
        uc.iter_mut().for_each(|u| *u = 0.0);
        for i in 0..rows {
            let xi = x[i];
            if xi == 0.0 {
                continue;
            }
            let row = &m[i * cols..(i + 1) * cols];
            for j in 0..cols {
                uc[j] += xi * row[j];
            }
        }
        for &(st, len, _) in blocks {
            let vc: f32 = (st..st + len).map(|j| uc[j] * y[j]).sum();
            for j in st..st + len {
                rc[j] = (rc[j] + vc - uc[j]).max(0.0);
            }
        }
        let w = t as f64;
        for i in 0..rows {
            ax[i] += w * x[i] as f64;
        }
        ystrat(&rc, &mut y);
        for j in 0..cols {
            ay[j] += w * y[j] as f64;
        }
    }
    let sx: f64 = ax.iter().sum();
    let row: Vec<f32> = ax.iter().map(|a| (a / sx) as f32).collect();
    let mut col = vec![0f32; cols];
    for &(st, len, _) in blocks {
        let sy: f64 = ay[st..st + len].iter().sum::<f64>().max(1e-12);
        for j in st..st + len {
            col[j] = (ay[j] / sy) as f32;
        }
    }
    let mut value = 0f32;
    for i in 0..rows {
        for j in 0..cols {
            value += row[i] * col[j] * cw[j] * m[i * cols + j];
        }
    }
    Solution { row, col, value }
}

/// How much each player could gain by deviating from (row, col): (row gain, column gain).
pub fn exploitability(m: &[f32], rows: usize, cols: usize, row: &[f32], col: &[f32]) -> (f32, f32) {
    let mut v = 0f32;
    let mut best_r = f32::MIN;
    for i in 0..rows {
        let u: f32 = (0..cols).map(|j| m[i * cols + j] * col[j]).sum();
        best_r = best_r.max(u);
        v += row[i] * u;
    }
    let mut best_c = f32::MAX;
    for j in 0..cols {
        let u: f32 = (0..rows).map(|i| m[i * cols + j] * row[i]).sum();
        best_c = best_c.min(u);
    }
    (best_r - v, v - best_c)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn rock_paper_scissors() {
        let m = [0.5, 0.0, 1.0, 1.0, 0.5, 0.0, 0.0, 1.0, 0.5];
        let s = solve(&m, 3, 3, 2000);
        for p in s.row.iter().chain(&s.col) {
            assert!((p - 1.0 / 3.0).abs() < 0.02, "{:?} {:?}", s.row, s.col);
        }
        assert!((s.value - 0.5).abs() < 0.01);
        let (a, b) = exploitability(&m, 3, 3, &s.row, &s.col);
        assert!(a < 0.01 && b < 0.01);
    }
    #[test]
    fn bayesian_types() {
        // type A punishes row 0, type B punishes row 1; 70% A => row 1 is better
        // block A: cols [a0], block B: cols [b0]
        let m = [0.0, 1.0, 1.0, 0.0];
        let s = solve_blocks(&m, 2, &[(0, 1, 0.7), (1, 1, 0.3)], 500);
        assert!(s.row[1] > 0.95, "{:?}", s.row);
        assert!((s.value - 0.7).abs() < 0.02);
    }
    #[test]
    fn dominated() {
        // row 0 dominates
        let m = [0.9, 0.8, 0.2, 0.1];
        let s = solve(&m, 2, 2, 500);
        assert!(s.row[0] > 0.95 && s.col[1] > 0.95);
    }
}

#[cfg(test)]
mod lazy_tests {
    use super::*;
    use crate::rng::{Rng, Xoshiro};

    #[test]
    fn lazy_value_is_the_matrix_game_s() {
        let mut r = Xoshiro::new(11);
        for t in 0..200 {
            let (n, k) = (1 + t % 23, 1 + (t * 7) % 19);
            let m: Vec<f32> = (0..n * k).map(|_| r.random(1000) as f32 / 1000.0).collect();
            let full = solve(&m, n, k, 4000).value;
            let (v, done) = solve_lazy(n, k, 2000, 0.005, |i, j| m[i * k + j]);
            assert!((v - full).abs() < 0.012, "{n}x{k}: {v} against {full}");
            assert!(done <= n * k);
        }
    }
}
