//! Runs the model of people (`train/folk.py`, class Folk; `--dump` writes the file). Kept line for line beside the trainer's `forward`; `folk_check` holds the two against each other.
use crate::{feat::*, folk::*};
use std::collections::HashMap;

const EDGE: usize = 12; const TOK: usize = 6 + 6 + 2 + PAST + 1 + CHOICES;
/// `w` by input column, as `net::mul` wants it.
struct Linear { w: Vec<f32>, b: Vec<f32> }
struct Norm { w: Vec<f32>, b: Vec<f32> }
struct Block { n1: Norm, n2: Norm, qkv: Linear, o: Linear, f1: Linear, f2: Linear }
pub struct FolkNet {
    d: usize, heads: usize, mon: Vec<f32>, act: Vec<f32>, fld: Vec<f32>, mv: Vec<f32>, num: Linear, shown: Linear, place: Vec<f32>, kindof: Vec<f32>, ago: Vec<f32>,
    e1: Vec<Linear>, e2: Vec<Linear>, eb: Linear, past: Vec<Linear>, came: Linear, php: Linear, glob: [Linear; 2], hit: Linear, blocks: Vec<Block>, n: Norm, out: [Linear; 2], pull: f32,
}

fn add(a: &mut [f32], b: &[f32], k: f32) { for (x, y) in a.iter_mut().zip(b) { *x += k * y } }
fn dot(a: &[f32], b: &[f32]) -> f32 {
    let mut s = [0f32; 16]; let (ca, cb) = (a.chunks_exact(16), b.chunks_exact(16)); let rest: f32 = ca.remainder().iter().zip(cb.remainder()).map(|(x, y)| x * y).sum();
    for (x, y) in ca.zip(cb) { for i in 0..16 { s[i] = x[i].mul_add(y[i], s[i]) } }
    s.iter().sum::<f32>() + rest
}
fn turn(w: &[f32], rows: usize, cols: usize) -> Vec<f32> { let mut o = vec![0.0; w.len()]; for i in 0..rows { for j in 0..cols { o[j * rows + i] = w[i * cols + j] } } o }
impl Linear {
    fn to(&self, x: &[f32]) -> Vec<f32> { let mut o = self.b.clone(); crate::net::mul(&mut o, &self.w, x); o }
}
impl Norm {
    fn to(&self, x: &[f32]) -> Vec<f32> {
        let n = x.len() as f32; let m = x.iter().sum::<f32>() / n; let v = x.iter().map(|x| (x - m) * (x - m)).sum::<f32>() / n; let s = 1.0 / (v + 1e-5).sqrt();
        x.iter().zip(&self.w).zip(&self.b).map(|((x, w), b)| (x - m) * s * w + b).collect()
    }
}
/// The normal distribution's own, as torch's `gelu`.
fn gelu(x: f32) -> f32 { 0.5 * x * (1.0 + erf(x * std::f32::consts::FRAC_1_SQRT_2)) }
fn erf(x: f32) -> f32 {
    let z = x.abs() as f64; let t = 1.0 / (1.0 + 0.5 * z);
    let p = t * (-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))).exp();
    (if x >= 0.0 { 1.0 - p } else { p - 1.0 }) as f32
}
fn steps(r: f32) -> [f32; 5] { let b = |x: f32| (r >= x) as u8 as f32; [r.min(1.0), b(1.0), b(0.87), b(0.5), b(0.34)] }

impl FolkNet {
    pub fn read(path: &str) -> std::io::Result<FolkNet> {
        let f = std::fs::read(path)?; let mut at = 0; let mut m: HashMap<String, (Vec<usize>, Vec<f32>)> = HashMap::new();
        let u = |at: &mut usize| { let x = u32::from_le_bytes(f[*at..*at + 4].try_into().unwrap()) as usize; *at += 4; x };
        while at < f.len() {
            let l = u(&mut at); let n = String::from_utf8(f[at..at + l].to_vec()).unwrap(); at += l; let k = u(&mut at); let dims: Vec<usize> = (0..k).map(|_| u(&mut at)).collect(); let c: usize = dims.iter().product();
            m.insert(n, (dims, f[at..at + 4 * c].chunks_exact(4).map(|b| f32::from_le_bytes(b.try_into().unwrap())).collect())); at += 4 * c
        }
        let layers = (0..).take_while(|i| m.contains_key(&format!("bl.{i}.n1.weight"))).count(); let d = m["num.weight"].0[0]; let heads = m["eb.weight"].0[0];
        let mut t = |n: &str| m.remove(n).unwrap_or_else(|| panic!("{n} is missing")); macro_rules! lin { ($n:expr) => {{ let (s, w) = t(&format!("{}.weight", $n)); Linear { w: turn(&w, s[0], s[1]), b: t(&format!("{}.bias", $n)).1 } }} } macro_rules! norm { ($n:expr) => { Norm { w: t(&format!("{}.weight", $n)).1, b: t(&format!("{}.bias", $n)).1 } } }
        Ok(FolkNet {
            d, heads, num: lin!("num"), shown: lin!("shown"), e1: (0..4).map(|i| lin!(format!("e1.{i}"))).collect(), e2: (0..4).map(|i| lin!(format!("e2.{i}"))).collect(), eb: lin!("eb"), past: (0..2).map(|i| lin!(format!("past.{i}"))).collect(),
            came: lin!("came"), php: lin!("php"), glob: [lin!("glob.0"), lin!("glob.2")], hit: lin!("hit"), n: norm!("n"), out: [lin!("out.0"), lin!("out.2")],
            blocks: (0..layers).map(|i| Block { n1: norm!(format!("bl.{i}.n1")), n2: norm!(format!("bl.{i}.n2")), qkv: lin!(format!("bl.{i}.qkv")), o: lin!(format!("bl.{i}.o")), f1: lin!(format!("bl.{i}.f1")), f2: lin!(format!("bl.{i}.f2")) }).collect(),
            mon: t("mon.weight").1, act: t("act.weight").1, fld: t("fld.weight").1, mv: t("mv.weight").1, place: t("place").1, kindof: t("kindof").1, ago: t("ago").1, pull: t("pull").1[0],
        })
    }
    /// The chance of each choice.
    pub fn shares(&self, r: &Seen) -> [f32; CHOICES] {
        let d = self.d; let row = |t: &[f32], i: usize| -> std::ops::Range<usize> { debug_assert!((i + 1) * d <= t.len()); i * d..(i + 1) * d };
        let up = |s: usize, i: usize| r.feat.num[s][i][0] > 0.0;
        // Pokemon
        let mut t = vec![vec![0f32; d]; 12];
        for s in 0..2 { for i in 0..6 {
            let x = &mut t[s * 6 + i]; for m in r.feat.mon[s][i] { add(x, &self.mon[row(&self.mon, m as usize)], 1.0) }
            add(x, &self.num.to(&r.feat.num[s][i]), 1.0); let bits: [f32; 8] = std::array::from_fn(|b| (r.shown[s][i] >> b & 1) as f32); add(x, &self.shown.to(&bits), 1.0);
        } }
        let edge = |i: usize, j: usize| -> [f32; EDGE] { let (a, b, f) = (steps(r.best[0][i][j] as f32 / 100.0), steps(r.best[1][j][i] as f32 / 100.0), r.fast[i][j] as f32 / 100.0 - 1.0); [a[0], a[1], a[2], a[3], a[4], b[0], b[1], b[2], b[3], b[4], f, -f] };
        let turned = |e: &[f32; EDGE]| -> [f32; EDGE] { [e[5], e[6], e[7], e[8], e[9], e[0], e[1], e[2], e[3], e[4], e[11], e[10]] };
        let mut bias = vec![0f32; self.heads * TOK * TOK];
        for i in 0..6 { for j in 0..6 { if !(up(0, i) && up(1, j)) { continue } let e = edge(i, j); let b = turned(&e);
            for (to, from, x, k) in [(i, 6 + j, &e, (j > 0) as usize), (6 + j, i, &b, 2 + (i > 0) as usize)] {
                let h: Vec<f32> = self.e1[k].to(x).into_iter().map(|v| v.max(0.0)).collect(); crate::net::mul(&mut t[to], &self.e2[k].w, &h);
                for (n, v) in self.eb.to(x).into_iter().enumerate() { bias[(n * TOK + to) * TOK + from] = v }
            } } }
        // the second layer's constant comes once for each of the two sums (the one out, the bench)
        for (s, k) in [(0, 0), (1, 2)] { for i in 0..6 { for k in k..k + 2 { add(&mut t[s * 6 + i], &self.e2[k].b, 1.0) } } }
        for s in 0..2 {
            for a in r.feat.act[s] { add(&mut t[s * 6], &self.act[row(&self.act, a as usize)], 1.0) }
            for i in 0..6 { add(&mut t[s * 6 + i], &self.place[row(&self.place, if s == 0 { 0 } else { 2 })], 1.0); if i > 0 { add(&mut t[s * 6 + i], &self.place[row(&self.place, 1)], 1.0) } }
        }
        let mut x: Vec<Vec<f32>> = Vec::with_capacity(TOK); let mut off = [false; TOK]; let kindof = |i: usize| &self.kindof[i * d..(i + 1) * d];
        for (i, v) in t.iter().enumerate() { let mut v = v.clone(); add(&mut v, kindof(i / 6), 1.0); off[i] = !up(i / 6, i % 6); x.push(v) }
        for s in 0..2 { let mut v = kindof(2 + s).to_vec(); for a in r.feat.fld[s] { add(&mut v, &self.fld[row(&self.fld, a as usize)], 1.0) } x.push(v) }
        // turns gone by
        let spec = |v: &mut [f32], x: u16| if x > 0 { add(v, &self.mon[row(&self.mon, x as usize + 1)], 1.0) };
        for (n, p) in r.past.iter().enumerate() {
            let mut v = self.ago[row(&self.ago, n)].to_vec();
            for c in 0..2 {
                let mut u = self.mv[row(&self.mv, p[c][0].min(2000) as usize)].to_vec(); spec(&mut u, p[c][1]); add(&mut v, &self.past[c].to(&u), 1.0);
                let mut u = vec![0.0; d]; spec(&mut u, p[c][2]); add(&mut v, &self.came.to(&u), if c == 0 { 1.0 } else { -1.0 });
            }
            add(&mut v, &self.php.to(&[p[0][3] as f32 / 100.0, p[1][3] as f32 / 100.0, (p[0][0] == 2000) as u8 as f32, (p[1][0] == 2000) as u8 as f32]), 1.0);
            off[14 + n] = p[0][0] == 0 && p[0][1] == 0 && p[1][0] == 0 && p[1][1] == 0; x.push(v)
        }
        let rk = r.rating.map(|x| (x > 0.0) as u8 as f32); let hab = r.habit.map(|h| h.map(|x| x as f32));
        let g = [(r.rating[0] - 1500.0) / 400.0 * rk[0], (r.rating[1] - 1500.0) / 400.0 * rk[1], rk[0], rk[1], (hab[0][1] + 0.5) / (hab[0][0] + 3.0) * 3.0, (hab[1][1] + 0.5) / (hab[1][0] + 3.0) * 3.0, hab[0][0].ln_1p(), hab[1][0].ln_1p(), r.turn / 20.0, r.value * 2.0 - 1.0, (r.value - 0.5).abs()];
        let g: Vec<f32> = self.glob[0].to(&g).into_iter().map(gelu).collect(); x.push(self.glob[1].to(&g));
        // the choices
        let mut lp = [0f32; CHOICES];
        for j in 0..CHOICES {
            let k = r.kind[j]; off[TOK - CHOICES + j] = k == 65535; lp[j] = r.prior[j].max(1e-4).ln(); let sw = k >= 2000 && k != 65535;
            let mut v = self.mv[row(&self.mv, if k >= 2000 { 2000 } else { k as usize })].to_vec(); if sw { add(&mut v, &t[(k - 2000).min(5) as usize], 1.0) } else { add(&mut v, &t[0], 0.5) }
            let s = steps(r.hit[j] as f32 / 100.0); add(&mut v, &self.hit.to(&[s[0], s[1], s[2], s[3], s[4], lp[j] / 3.0, r.prior[j], sw as u8 as f32]), 1.0); add(&mut v, kindof(4), 1.0); x.push(v)
        }
        let on: Vec<usize> = (0..TOK).filter(|i| !off[*i]).collect(); let hd = d / self.heads; let scale = 1.0 / (hd as f32).sqrt();
        for b in &self.blocks {
            let q: Vec<Vec<f32>> = x.iter().enumerate().map(|(i, v)| if off[i] { vec![] } else { b.qkv.to(&b.n1.to(v)) }).collect(); let mut w = vec![0f32; on.len()];
            let new: Vec<Vec<f32>> = on.iter().map(|&i| {
                let mut z = vec![0f32; d];
                for h in 0..self.heads {
                    let a = h * hd; let qi = &q[i][a..a + hd]; for (w, &j) in w.iter_mut().zip(&on) { *w = dot(qi, &q[j][d + a..d + a + hd]) * scale + bias[(h * TOK + i) * TOK + j] }
                    let top = w.iter().copied().fold(f32::MIN, f32::max); let mut s = 0.0; for w in &mut w { *w = (*w - top).exp(); s += *w }
                    for (w, &j) in w.iter().zip(&on) { add(&mut z[a..a + hd], &q[j][2 * d + a..2 * d + a + hd], w / s) }
                }
                b.o.to(&z)
            }).collect();
            for (v, &i) in new.iter().zip(&on) { add(&mut x[i], v, 1.0); let h: Vec<f32> = b.f1.to(&b.n2.to(&x[i])).into_iter().map(gelu).collect(); let y = b.f2.to(&h); add(&mut x[i], &y, 1.0) }
        }
        let mut o = [f32::MIN; CHOICES];
        for j in 0..CHOICES { let i = TOK - CHOICES + j; if off[i] { continue } let h: Vec<f32> = self.out[0].to(&self.n.to(&x[i])).into_iter().map(gelu).collect(); o[j] = self.out[1].to(&h)[0] + self.pull * lp[j] }
        let top = o.iter().copied().fold(f32::MIN, f32::max); let mut s = 0.0; let o = o.map(|x| { let e = if x == f32::MIN { 0.0 } else { (x - top).exp() }; s += e; e }); o.map(|x| x / s)
    }
}
