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
    fn dominated() {
        // row 0 dominates
        let m = [0.9, 0.8, 0.2, 0.1];
        let s = solve(&m, 2, 2, 500);
        assert!(s.row[0] > 0.95 && s.col[1] > 0.95);
    }
}
