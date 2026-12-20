//! A small antisymmetric network for the evaluation: logit = h(a, c) - h(c, a) + w . (a - c), where a and c are
//! side 0's and side 1's features and h(x, y) = v . tanh(W [x; y] + b). Swapping the sides negates the logit, so the
//! evaluation stays symmetric. Inputs are standardized by `mean` and `std` (per side-feature, shared by both sides).
use super::features::N;
use serde_json::Value;

#[derive(Clone, Debug)]
pub struct Mlp {
    pub hidden: usize,
    pub mean: Vec<f32>,
    pub std: Vec<f32>,
    /// hidden x 2N, row-major
    pub w1: Vec<f32>,
    pub b1: Vec<f32>,
    pub v: Vec<f32>,
    pub wl: Vec<f32>,
}

impl Mlp {
    pub fn new(hidden: usize, mean: Vec<f32>, std: Vec<f32>, seed: u64) -> Mlp {
        let mut r = crate::rng::Xoshiro::new(seed);
        let scale = (1.0 / (2 * N) as f64).sqrt();
        let w1 = (0..hidden * 2 * N).map(|_| ((r.next_f64() * 2.0 - 1.0) * scale) as f32).collect();
        let v = (0..hidden).map(|_| ((r.next_f64() * 2.0 - 1.0) * 0.1) as f32).collect();
        Mlp { hidden, mean, std, w1, b1: vec![0.0; hidden], v, wl: vec![0.0; N] }
    }

    pub fn from_json(v: &Value) -> Option<Mlp> {
        let f = |k: &str| -> Option<Vec<f32>> { Some(v.get(k)?.as_array()?.iter().map(|x| x.as_f64().unwrap_or(0.0) as f32).collect()) };
        let m = Mlp { hidden: v.get("hidden")?.as_u64()? as usize, mean: f("mean")?, std: f("std")?, w1: f("w1")?, b1: f("b1")?, v: f("v")?, wl: f("wl")? };
        (m.mean.len() == N && m.w1.len() == m.hidden * 2 * N && m.wl.len() == N).then_some(m)
    }

    pub fn to_json(&self) -> Value {
        serde_json::json!({"kind": "mlp", "hidden": self.hidden, "mean": self.mean, "std": self.std, "w1": self.w1,
            "b1": self.b1, "v": self.v, "wl": self.wl})
    }

    fn norm(&self, a: &[f32; N]) -> [f32; N] {
        let mut x = [0f32; N];
        for i in 0..N {
            x[i] = (a[i] - self.mean[i]) / self.std[i];
        }
        x
    }

    /// h(x, y) and the hidden activations.
    fn half(&self, x: &[f32; N], y: &[f32; N], act: &mut [f32]) -> f32 {
        let mut out = 0f32;
        for k in 0..self.hidden {
            let row = &self.w1[k * 2 * N..(k + 1) * 2 * N];
            let mut s = self.b1[k];
            for i in 0..N {
                s += row[i] * x[i] + row[N + i] * y[i];
            }
            let t = s.tanh();
            act[k] = t;
            out += self.v[k] * t;
        }
        out
    }

    pub fn logit(&self, a: &[f32; N], c: &[f32; N]) -> f32 {
        let (x, y) = (self.norm(a), self.norm(c));
        let mut act = [0f32; 64];
        let h1 = self.half(&x, &y, &mut act);
        let h2 = self.half(&y, &x, &mut act);
        let mut lin = 0f32;
        for i in 0..N {
            lin += self.wl[i] * (x[i] - y[i]);
        }
        h1 - h2 + lin
    }

    /// Gradient of the logit with respect to every parameter, added (times `g`) into `grad` (same layout as
    /// `params()`); returns the logit.
    pub fn backward(&self, a: &[f32; N], c: &[f32; N], g: f32, grad: &mut [f32]) {
        let (x, y) = (self.norm(a), self.norm(c));
        let h = self.hidden;
        let (gw1, rest) = grad.split_at_mut(h * 2 * N);
        let (gb1, rest) = rest.split_at_mut(h);
        let (gv, gwl) = rest.split_at_mut(h);
        let mut act = [0f32; 64];
        for (sign, p, q) in [(1f32, &x, &y), (-1f32, &y, &x)] {
            self.half(p, q, &mut act);
            for k in 0..h {
                let t = act[k];
                gv[k] += g * sign * t;
                let d = g * sign * self.v[k] * (1.0 - t * t);
                gb1[k] += d;
                let row = &mut gw1[k * 2 * N..(k + 1) * 2 * N];
                for i in 0..N {
                    row[i] += d * p[i];
                    row[N + i] += d * q[i];
                }
            }
        }
        for i in 0..N {
            gwl[i] += g * (x[i] - y[i]);
        }
    }

    pub fn n_params(&self) -> usize {
        self.hidden * 2 * N + 2 * self.hidden + N
    }

    pub fn apply(&mut self, step: &[f32]) {
        let h = self.hidden;
        let (s1, rest) = step.split_at(h * 2 * N);
        let (s2, rest) = rest.split_at(h);
        let (s3, s4) = rest.split_at(h);
        for (w, d) in self.w1.iter_mut().zip(s1) {
            *w -= d;
        }
        for (w, d) in self.b1.iter_mut().zip(s2) {
            *w -= d;
        }
        for (w, d) in self.v.iter_mut().zip(s3) {
            *w -= d;
        }
        for (w, d) in self.wl.iter_mut().zip(s4) {
            *w -= d;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn gradient_matches_finite_differences_and_is_antisymmetric() {
        let mut net = Mlp::new(5, vec![0.3; N], vec![1.5; N], 7);
        net.wl.iter_mut().enumerate().for_each(|(i, w)| *w = 0.01 * i as f32);
        let mut a = [0f32; N];
        let mut c = [0f32; N];
        for i in 0..N {
            a[i] = (i as f32 * 0.37).sin();
            c[i] = (i as f32 * 0.91).cos();
        }
        assert!((net.logit(&a, &c) + net.logit(&c, &a)).abs() < 1e-5);
        let mut g = vec![0f32; net.n_params()];
        net.backward(&a, &c, 1.0, &mut g);
        for k in [0usize, 7, 5 * 2 * N + 1, 5 * 2 * N + 6, net.n_params() - 1] {
            let mut step = vec![0f32; net.n_params()];
            step[k] = -1e-3;
            let mut up = net.clone();
            up.apply(&step);
            step[k] = 1e-3;
            let mut dn = net.clone();
            dn.apply(&step);
            let fd = (up.logit(&a, &c) - dn.logit(&a, &c)) / 2e-3;
            assert!((fd - g[k]).abs() < 1e-2 * (1.0 + fd.abs()), "param {k}: {fd} vs {}", g[k]);
        }
    }
}
