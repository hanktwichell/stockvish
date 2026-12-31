//! The network, by hand: a small transformer over the nine tokens of `feat.rs`.
//!
//! One pass gives the viewer's chance of winning, three side guesses that keep the value honest (how many Pokémon each
//! side has left at the end, and the final HP margin) and a score for every option of the four field slots.
//! `train/model.py` is the same arithmetic in PyTorch; `bin/netcheck` holds the two against each other.
use crate::feat::*;
use std::collections::HashMap;
use std::io::Read;

/// The width. This file is compiled twice (`lib.rs`): as `net`, 64 wide, and as `wide`, 128 wide with 8 heads. Each reads only files of its width;
/// `player::judge` looks at the file and takes the right one.
pub const D: usize = if module_path!().len() == "metagross::wide".len() { 128 } else { 64 };
pub const HEADS: usize = D / 16;
pub const FF: usize = 2 * D;
pub const PH: usize = 128;
pub const VH: usize = 64;
pub const AUX: usize = 3;
/// Numbers `Net::values_kept` keeps of a position: its nine tokens.
pub const TRUNK: usize = 9 * D;

struct Layer { ln1: (Vec<f32>, Vec<f32>), qkv: (Vec<f32>, Vec<f32>), o: (Vec<f32>, Vec<f32>), ln2: (Vec<f32>, Vec<f32>), ff1: (Vec<f32>, Vec<f32>), ff2: (Vec<f32>, Vec<f32>) }
pub struct Net {
    tab: [Vec<f32>; 4],
    inp: (Vec<f32>, Vec<f32>), pos: Vec<f32>, gin: (Vec<f32>, Vec<f32>),
    layers: Vec<Layer>, lnf: (Vec<f32>, Vec<f32>),
    v1: (Vec<f32>, Vec<f32>), v2: (Vec<f32>, Vec<f32>),
    /// The option head's first layer, split by what it reads: the slot's token, the target's token, the move (already a table), the option's facts.
    ps: Vec<f32>, pt: Vec<f32>, pm: Vec<f32>, pf: Vec<f32>, pb: Vec<f32>, p2: (Vec<f32>, Vec<f32>),
    pub name: String,
    /// The same layers laid out for the matrix tiles (`tile.rs`), made on first use.
    tl: std::sync::OnceLock<Option<Tl>>,
}
struct Tl { inp: crate::tile::Mat, layers: Vec<[crate::tile::Mat; 4]> }

pub struct Out {
    /// The viewer's chance of winning.
    pub value: f32,
    pub aux: [f32; AUX],
    /// Scores of each slot's options (empty when not asked for).
    pub logits: [Vec<f32>; 4],
}

/// out += x·W, W stored [in][out]. Outputs go in blocks of 64 whose sums stay in registers while the inputs stream by.
#[inline]
pub(crate) fn add_lin(x: &[f32], w: &[f32], out: &mut [f32]) {
    const B: usize = 64;
    let n = out.len();
    let mut c = 0;
    while c + B <= n {
        let mut acc: [f32; B] = out[c..c + B].try_into().unwrap();
        for (i, &xi) in x.iter().enumerate() {
            let r: &[f32; B] = w[i * n + c..i * n + c + B].try_into().unwrap();
            for j in 0..B { acc[j] = xi.mul_add(r[j], acc[j]) }
        }
        out[c..c + B].copy_from_slice(&acc);
        c += B;
    }
    if c < n { for (i, &xi) in x.iter().enumerate() { for j in c..n { out[j] += xi * w[i * n + j] } } }
}
/// Three rows at once, out[k] = b + x[k]·W: each stretch of weights is read once and used three times, which matters because
/// reading the weights is what limits the speed. Output widths are multiples of 64.
#[inline]
fn lin3(x: [&[f32]; 3], w: &[f32], b: &[f32], out: [&mut [f32]; 3]) {
    const B: usize = 64;
    let n = b.len();
    let [o0, o1, o2] = out;
    let mut c = 0;
    while c + B <= n {
        let mut a0: [f32; B] = b[c..c + B].try_into().unwrap();
        let (mut a1, mut a2) = (a0, a0);
        for i in 0..x[0].len() {
            let r: &[f32; B] = w[i * n + c..i * n + c + B].try_into().unwrap();
            let (p, q, s) = (x[0][i], x[1][i], x[2][i]);
            for j in 0..B { a0[j] = p.mul_add(r[j], a0[j]); a1[j] = q.mul_add(r[j], a1[j]); a2[j] = s.mul_add(r[j], a2[j]); }
        }
        o0[c..c + B].copy_from_slice(&a0); o1[c..c + B].copy_from_slice(&a1); o2[c..c + B].copy_from_slice(&a2);
        c += B;
    }
}
/// Every token through one matrix, three at a time.
#[inline]
fn lin_all<const N: usize, const M: usize>(x: &[[f32; N]; 9], w: &[f32], b: &[f32], out: &mut [[f32; M]; 9]) {
    for g in 0..3 {
        let (l, r) = out.split_at_mut(3 * g + 1);
        let (m, r) = r.split_at_mut(1);
        lin3([&x[3 * g], &x[3 * g + 1], &x[3 * g + 2]], w, b, [&mut l[3 * g], &mut m[0], &mut r[0]]);
    }
}
/// out = b + x·W.
#[inline]
pub(crate) fn lin(x: &[f32], w: &[f32], b: &[f32], out: &mut [f32]) { out.copy_from_slice(b); add_lin(x, w, out) }
/// e^x for x <= 0, to about 2e-7 relative: powers of two by the exponent bits, the rest by a polynomial. Written so that a loop of it
/// becomes vector instructions; the library's exp is one call per number.
#[inline(always)]
fn exp_neg(x: f32) -> f32 {
    let x = x.max(-87.0);
    let k = (x * std::f32::consts::LOG2_E - 0.5).round_ties_even();
    let r = k.mul_add(-0.693_359_4, x);
    let r = k.mul_add(2.121_944_4e-4, r);
    let mut p = 1.987_569_1e-4f32;
    p = p.mul_add(r, 1.398_199_9e-3);
    p = p.mul_add(r, 8.333_452e-3);
    p = p.mul_add(r, 4.166_579_6e-2);
    p = p.mul_add(r, 1.666_666_5e-1);
    p = p.mul_add(r, 0.5);
    let e = (p * r).mul_add(r, r) + 1.0;
    e * f32::from_bits(((k as i32 + 127) as u32) << 23)
}
/// Sums in sixteen lanes, so that the additions do not wait for one another.
#[inline]
fn dot(a: &[f32], b: &[f32]) -> f32 {
    let mut acc = [0f32; 16];
    let (ca, cb) = (a.chunks_exact(16), b.chunks_exact(16));
    let (ra, rb) = (ca.remainder(), cb.remainder());
    for (x, y) in ca.zip(cb) { for j in 0..16 { acc[j] = x[j].mul_add(y[j], acc[j]) } }
    let mut t = 0.0;
    for (x, y) in ra.iter().zip(rb) { t += x * y }
    for h in [8, 4, 2, 1] { for j in 0..h { acc[j] += acc[j + h] } }
    acc[0] + t
}
#[inline]
pub(crate) fn layer_norm(x: &[f32], p: &(Vec<f32>, Vec<f32>), out: &mut [f32]) {
    #[cfg(target_arch = "x86_64")]
    if x.len() % 16 == 0 && fast::ok() { debug_assert!(p.0.len() == x.len() && p.1.len() == x.len() && out.len() == x.len()); unsafe { fast::layer_norm(x.as_ptr(), p.0.as_ptr(), p.1.as_ptr(), out.as_mut_ptr(), x.len()) } return; }
    let n = x.len() as f32;
    let mut acc = [0f32; 16];
    for c in x.chunks_exact(16) { for j in 0..16 { acc[j] += c[j] } }
    let mean = acc.iter().sum::<f32>() / n;
    for (o, v) in out.iter_mut().zip(x) { *o = v - mean }
    let var = dot(out, out) / n;
    let inv = 1.0 / (var + 1e-5).sqrt();
    for i in 0..x.len() { out[i] = out[i] * inv * p.0[i] + p.1[i] }
}

/// Attention within one position: nine rows of queries, keys and values (3·D a row) in, nine rows of D out.
fn attend(qkv: &[f32], mix: &mut [f32]) {
    const T: usize = 9;
    debug_assert!(qkv.len() == T * 3 * D && mix.len() == T * D);
    #[cfg(target_arch = "x86_64")]
    if fast::ok() { unsafe { fast::attend(qkv.as_ptr(), mix.as_mut_ptr()) } return; }
    let dh = D / HEADS;
    let scale = 1.0 / (dh as f32).sqrt();
    for hd in 0..HEADS {
        // keys turned on their side, so that one query's nine scores are one row of sums
        let mut kt = [[0f32; 16]; D / HEADS];
        for u in 0..T { for i in 0..dh { kt[i][u] = qkv[u * 3 * D + D + hd * dh + i] } }
        for t in 0..T {
            let q = &qkv[t * 3 * D + hd * dh..t * 3 * D + (hd + 1) * dh];
            let mut a = [0f32; 16];
            for i in 0..dh { let qi = q[i] * scale; for u in 0..16 { a[u] = qi.mul_add(kt[i][u], a[u]) } }
            for u in T..16 { a[u] = -1e30 }
            let mut mx = f32::MIN;
            for u in 0..16 { mx = mx.max(a[u]) }
            for u in 0..16 { a[u] = exp_neg(a[u] - mx) }
            let mut tot = 0.0;
            for u in 0..T { tot += a[u] }
            let inv = 1.0 / tot;
            let mut out = [0f32; D / HEADS];
            for u in 0..T { let w = a[u] * inv; let v = &qkv[u * 3 * D + 2 * D + hd * dh..u * 3 * D + 2 * D + (hd + 1) * dh]; for i in 0..dh { out[i] = w.mul_add(v[i], out[i]) } }
            mix[t * D + hd * dh..t * D + (hd + 1) * dh].copy_from_slice(&out);
        }
    }
}

/// The two inner loops the compiler does not turn into good vector code, written out for 16-lane registers.
#[cfg(target_arch = "x86_64")]
pub(crate) mod fast {
    use super::{D, HEADS};
    use std::arch::x86_64::*;
    pub fn ok() -> bool { static OK: std::sync::OnceLock<bool> = std::sync::OnceLock::new(); *OK.get_or_init(|| D / HEADS == 16 && is_x86_feature_detected!("avx512f") && std::env::var("MG_PLAIN").is_err()) }
    #[target_feature(enable = "avx512f")]
    pub unsafe fn exp(x: __m512) -> __m512 {
        let k = _mm512_roundscale_ps::<0>(_mm512_mul_ps(x, _mm512_set1_ps(std::f32::consts::LOG2_E)));
        let r = _mm512_fnmadd_ps(k, _mm512_set1_ps(0.693_359_4), x);
        let r = _mm512_fmadd_ps(k, _mm512_set1_ps(2.121_944_4e-4), r);
        let mut p = _mm512_set1_ps(1.0 / 720.0);
        for c in [1.0 / 120.0, 1.0 / 24.0, 1.0 / 6.0, 0.5, 1.0, 1.0] { p = _mm512_fmadd_ps(p, r, _mm512_set1_ps(c)) }
        _mm512_scalef_ps(p, k)
    }
    #[target_feature(enable = "avx512f")]
    pub unsafe fn attend(qkv: *const f32, mix: *mut f32) {
        const T: usize = 9;
        let scale = 0.25f32;
        let live: __mmask16 = (1 << T) - 1;
        for hd in 0..HEADS {
            let mut kt = [[0f32; 16]; 16];
            for u in 0..T { for i in 0..16 { kt[i][u] = *qkv.add(u * 3 * D + D + hd * 16 + i) } }
            let mut k = [_mm512_setzero_ps(); 16];
            for i in 0..16 { k[i] = _mm512_loadu_ps(kt[i].as_ptr()) }
            let mut v = [_mm512_setzero_ps(); T];
            for u in 0..T { v[u] = _mm512_loadu_ps(qkv.add(u * 3 * D + 2 * D + hd * 16)) }
            for t in 0..T {
                let q = qkv.add(t * 3 * D + hd * 16);
                let mut a = _mm512_setzero_ps();
                for i in 0..16 { a = _mm512_fmadd_ps(_mm512_set1_ps(*q.add(i) * scale), k[i], a) }
                let a = _mm512_mask_mov_ps(_mm512_set1_ps(-1e30), live, a);
                let mx = _mm512_reduce_max_ps(a);
                let e = _mm512_maskz_mov_ps(live, exp(_mm512_max_ps(_mm512_sub_ps(a, _mm512_set1_ps(mx)), _mm512_set1_ps(-80.0))));
                let w = _mm512_mul_ps(e, _mm512_set1_ps(1.0 / _mm512_reduce_add_ps(e)));
                let mut ws = [0f32; 16];
                _mm512_storeu_ps(ws.as_mut_ptr(), w);
                let mut o = _mm512_setzero_ps();
                for u in 0..T { o = _mm512_fmadd_ps(_mm512_set1_ps(ws[u]), v[u], o) }
                _mm512_storeu_ps(mix.add(t * D + hd * 16), o);
            }
        }
    }
    #[target_feature(enable = "avx512f")]
    pub unsafe fn layer_norm(x: *const f32, g: *const f32, b: *const f32, out: *mut f32, n: usize) {
        let mut s = _mm512_setzero_ps();
        for c in 0..n / 16 { s = _mm512_add_ps(s, _mm512_loadu_ps(x.add(16 * c))) }
        let mean = _mm512_set1_ps(_mm512_reduce_add_ps(s) / n as f32);
        let mut v = _mm512_setzero_ps();
        for c in 0..n / 16 { let d = _mm512_sub_ps(_mm512_loadu_ps(x.add(16 * c)), mean); v = _mm512_fmadd_ps(d, d, v) }
        let inv = _mm512_set1_ps(1.0 / (_mm512_reduce_add_ps(v) / n as f32 + 1e-5).sqrt());
        for c in 0..n / 16 {
            let d = _mm512_mul_ps(_mm512_sub_ps(_mm512_loadu_ps(x.add(16 * c)), mean), inv);
            _mm512_storeu_ps(out.add(16 * c), _mm512_fmadd_ps(d, _mm512_loadu_ps(g.add(16 * c)), _mm512_loadu_ps(b.add(16 * c))));
        }
    }
}

/// Every tensor of a network file: its shape and numbers.
pub(crate) fn tensors(path: &str) -> Result<HashMap<String, (Vec<usize>, Vec<f32>)>, String> {
    let mut raw = vec![];
    std::fs::File::open(path).map_err(|e| format!("{path}: {e}"))?.read_to_end(&mut raw).map_err(|e| e.to_string())?;
    if raw.len() < 8 || &raw[..4] != b"MGN1" { return Err(format!("{path}: not a Metagross network")); }
    let mut at = 4;
    fn u32_(raw: &[u8], at: &mut usize) -> usize { let v = u32::from_le_bytes(raw[*at..*at + 4].try_into().unwrap()) as usize; *at += 4; v }
    let n = u32_(&raw, &mut at);
    let mut t: HashMap<String, (Vec<usize>, Vec<f32>)> = HashMap::new();
    for _ in 0..n {
        let l = u32_(&raw, &mut at);
        let name = String::from_utf8(raw[at..at + l].to_vec()).map_err(|e| e.to_string())?; at += l;
        let nd = u32_(&raw, &mut at);
        let dims: Vec<usize> = (0..nd).map(|_| u32_(&raw, &mut at)).collect();
        let len: usize = dims.iter().product();
        let data: Vec<f32> = raw[at..at + 4 * len].chunks_exact(4).map(|c| f32::from_le_bytes(c.try_into().unwrap())).collect();
        at += 4 * len;
        t.insert(name, (dims, data));
    }
    Ok(t)
}

/// The width a network file was trained at.
pub fn width(path: &str) -> Option<usize> {
    let raw = std::fs::read(path).ok()?;
    let u = |at: usize| -> Option<usize> { Some(u32::from_le_bytes(raw.get(at..at + 4)?.try_into().ok()?) as usize) };
    if raw.get(..4)? != b"MGN1" { return None; }
    let mut at = 8;
    for _ in 0..u(4)? {
        let l = u(at)?; let name = raw.get(at + 4..at + 4 + l)?; at += 4 + l;
        let nd = u(at)?; let dims: Vec<usize> = (0..nd).map(|i| u(at + 4 + 4 * i)).collect::<Option<_>>()?; at += 4 + 4 * nd;
        if name == b"pos" { return dims.get(1).copied(); }
        at += 4 * dims.iter().product::<usize>();
    }
    None
}

impl crate::judge::Eval for Net {
    const KEEP: usize = TRUNK;
    fn one(&self, f: &Feat, policy: bool) -> (f32, [Vec<f32>; 4]) { let o = self.eval(f, policy); (o.value, o.logits) }
    fn many(&self, fs: &[Feat], kept: Option<&mut Vec<f32>>) -> Vec<f32> { self.values_kept(fs, kept) }
    fn scores(&self, f: &Feat, h: &[f32]) -> [Vec<f32>; 4] { self.options(f, h) }
}

impl Net {
    pub fn load(path: &str) -> Result<Net, String> {
        let t = tensors(path)?;
        let get = |k: &str| -> Result<(Vec<usize>, Vec<f32>), String> { t.get(k).cloned().ok_or(format!("{path}: no tensor {k}")) };
        if get("pos")?.0[1] != D { return Err(format!("{path}: {} wide, not {D}", get("pos")?.0[1])); }
        // PyTorch keeps a linear layer as [out][in]; here it is [in][out]
        let tr = |k: &str| -> Result<Vec<f32>, String> { let (d, w) = get(k)?; let (o, i) = (d[0], d[1]); let mut r = vec![0f32; o * i]; for a in 0..o { for b in 0..i { r[b * o + a] = w[a * i + b] } } Ok(r) };
        let lin2 = |k: &str| -> Result<(Vec<f32>, Vec<f32>), String> { Ok((tr(&format!("{k}.weight"))?, get(&format!("{k}.bias"))?.1)) };
        let ln = |k: &str| -> Result<(Vec<f32>, Vec<f32>), String> { Ok((get(&format!("{k}.weight"))?.1, get(&format!("{k}.bias"))?.1)) };
        let nl = (0..).take_while(|l| t.contains_key(&format!("layers.{l}.qkv.weight"))).count();
        let mut layers = vec![];
        for l in 0..nl { let p = format!("layers.{l}"); layers.push(Layer { ln1: ln(&format!("{p}.ln1"))?, qkv: lin2(&format!("{p}.qkv"))?, o: lin2(&format!("{p}.o"))?, ln2: ln(&format!("{p}.ln2"))?, ff1: lin2(&format!("{p}.ff1"))?, ff2: lin2(&format!("{p}.ff2"))? }) }
        // the move tables: a learned row per move plus a linear reading of the move's fixed facts
        let mf = move_feats();
        let fold = |emb: &str, st: &str, width: usize| -> Result<Vec<f32>, String> {
            let (d, mut e) = get(&format!("{emb}.weight"))?; let (w, b) = lin2(st)?;
            if d[0] != mf.len() + 1 || d[1] != width { return Err(format!("{path}: {emb} has the wrong shape")); }
            for (m, f) in mf.iter().enumerate() { let row = &mut e[(m + 1) * width..(m + 2) * width]; let mut o = vec![0f32; width]; lin(f, &w, &b, &mut o); for i in 0..width { row[i] += o[i] } }
            Ok(e)
        };
        let moves = fold("emb_move", "move_static", D)?;
        let pe = get("pol_move.weight")?.0[1];
        let pmove = fold("pol_move", "pol_static", pe)?;
        let (p1w, p1b) = lin2("p1")?;
        let row = |a: usize, n: usize| p1w[a * PH..(a + n) * PH].to_vec();
        // the move's part of the option head, once per move
        let mut pm = vec![0f32; (mf.len() + 1) * PH];
        let pmw = row(2 * D, pe);
        for m in 0..=mf.len() { add_lin(&pmove[m * pe..(m + 1) * pe], &pmw, &mut pm[m * PH..(m + 1) * PH]) }
        Ok(Net { tab: [get("emb_species.weight")?.1, get("emb_ability.weight")?.1, get("emb_item.weight")?.1, moves], inp: lin2("inp")?, pos: get("pos")?.1, gin: lin2("gin")?, layers, lnf: ln("lnf")?,
            v1: lin2("v1")?, v2: lin2("v2")?, ps: row(0, D), pt: row(D, D), pm, pf: row(2 * D + pe, OF), pb: p1b, p2: lin2("p2")?, name: path.to_string(), tl: Default::default() })
    }

    /// The viewer's chance of winning in each of many positions at once. The linear layers of the whole batch go through
    /// `tile.rs`: with matrix tiles in 16-bit floats (values differ from `eval`'s in the third decimal at most), else with 512-bit instructions; without either, one `eval` each.
    pub fn values(&self, fs: &[Feat]) -> Vec<f32> { self.values_kept(fs, None) }

    /// `values`, and if `kept` is given each position's tokens as the heads read them (`TRUNK` numbers a position, appended):
    /// with them `options` scores the position's choices later without a second pass.
    pub fn values_kept(&self, fs: &[Feat], mut kept: Option<&mut Vec<f32>>) -> Vec<f32> {
        use crate::tile::Mat;
        let tl = self.tl.get_or_init(|| {
            if !crate::tile::batches() || D % 32 != 0 || F % 32 != 0 { return None; }
            Some(Tl { inp: Mat::new(&self.inp.0, &self.inp.1, F, D), layers: self.layers.iter().map(|l| [Mat::new(&l.qkv.0, &l.qkv.1, D, 3 * D), Mat::new(&l.o.0, &l.o.1, D, D), Mat::new(&l.ff1.0, &l.ff1.1, D, FF), Mat::new(&l.ff2.0, &l.ff2.1, FF, D)]).collect() })
        });
        if tl.is_none() || (fs.len() < 3 && crate::tile::have()) || fs.is_empty() {
            return fs.iter().map(|f| { let h = self.trunk(f); if let Some(k) = kept.as_mut() { k.extend_from_slice(h.as_flattened()) } self.value(&h).0 }).collect();
        }
        let tl = tl.as_ref().unwrap();
        const T: usize = 9;
        let rows = fs.len() * T;
        let pad = if crate::tile::have() { (rows + 15) / 16 * 16 } else { rows };
        let mut xh = vec![0u16; pad * FF.max(F)];
        let mut h = vec![0f32; pad * D];
        // in: the eight Pokémon tokens through the tiles, the field token by hand
        let mut xs = vec![0f32; pad * F];
        for (p, f) in fs.iter().enumerate() { xs[p * T * F..(p * T + 8) * F].copy_from_slice(f.x.as_flattened()) }
        tl.inp.go(pad, &xs, &mut xh, &mut h);
        for (p, f) in fs.iter().enumerate() {
            for t in 0..8 {
                let r = &mut h[(p * T + t) * D..(p * T + t + 1) * D];
                for (k, tab) in [(0, 0), (1, 1), (2, 2), (3, 3), (4, 3), (5, 3), (6, 3)] {
                    let i = f.ids[t][k] as usize;
                    if i == 0 { continue; }
                    let e = &self.tab[tab][i * D..(i + 1) * D];
                    for q in 0..D { r[q] += e[q] }
                }
                for q in 0..D { r[q] += self.pos[t * D + q] }
            }
            lin(&f.g, &self.gin.0, &self.gin.1, &mut h[(p * T + 8) * D..(p * T + 9) * D]);
        }
        let mut y = vec![0f32; pad * D];
        let mut qkv = vec![0f32; pad * 3 * D];
        let mut mix = vec![0f32; pad * D];
        let mut ff = vec![0f32; pad * FF];
        let mut o = vec![0f32; pad * D];
        for (l, m) in self.layers.iter().zip(&tl.layers) {
            for r in 0..rows { layer_norm(&h[r * D..(r + 1) * D], &l.ln1, &mut y[r * D..(r + 1) * D]) }
            m[0].go(pad, &y, &mut xh, &mut qkv);
            for p in 0..fs.len() { attend(&qkv[p * T * 3 * D..(p + 1) * T * 3 * D], &mut mix[p * T * D..(p + 1) * T * D]) }
            m[1].go(pad, &mix, &mut xh, &mut o);
            for i in 0..rows * D { h[i] += o[i] }
            for r in 0..rows { layer_norm(&h[r * D..(r + 1) * D], &l.ln2, &mut y[r * D..(r + 1) * D]) }
            m[2].go(pad, &y, &mut xh, &mut ff);
            for v in ff.iter_mut() { if *v < 0.0 { *v = 0.0 } }
            m[3].go(pad, &ff, &mut xh, &mut o);
            for i in 0..rows * D { h[i] += o[i] }
        }
        let mut res = Vec::with_capacity(fs.len());
        let mut n = [[0f32; D]; T];
        for p in 0..fs.len() {
            for t in 0..T { layer_norm(&h[(p * T + t) * D..(p * T + t + 1) * D], &self.lnf, &mut n[t]) }
            if let Some(k) = kept.as_mut() { k.extend_from_slice(n.as_flattened()) }
            res.push(self.value(&n).0);
        }
        res
    }
    pub fn eval(&self, f: &Feat, policy: bool) -> Out {
        let h = self.trunk(f);
        let (value, aux) = self.value(&h);
        Out { value, aux, logits: if policy { self.options(f, h.as_flattened()) } else { Default::default() } }
    }
    /// The nine tokens after the layers and the last normalisation.
    fn trunk(&self, f: &Feat) -> [[f32; D]; 9] {
        const T: usize = 9;
        let mut h = [[0f32; D]; T];
        for t in 0..8 {
            lin(&f.x[t], &self.inp.0, &self.inp.1, &mut h[t]);
            let id = &f.ids[t];
            for (k, tab) in [(0, 0), (1, 1), (2, 2), (3, 3), (4, 3), (5, 3), (6, 3)] {
                let i = id[k] as usize;
                if i == 0 { continue; }
                let r = &self.tab[tab][i * D..(i + 1) * D];
                for q in 0..D { h[t][q] += r[q] }
            }
            for q in 0..D { h[t][q] += self.pos[t * D + q] }
        }
        lin(&f.g, &self.gin.0, &self.gin.1, &mut h[8]);
        let mut y = [[0f32; D]; T];
        let mut qkv = [[0f32; 3 * D]; T];
        let mut mix = [[0f32; D]; T];
        let mut ff = [[0f32; FF]; T];
        let mut o = [[0f32; D]; T];
        for l in &self.layers {
            for t in 0..T { layer_norm(&h[t], &l.ln1, &mut y[t]); }
            lin_all(&y, &l.qkv.0, &l.qkv.1, &mut qkv);
            attend(qkv.as_flattened(), mix.as_flattened_mut());
            lin_all(&mix, &l.o.0, &l.o.1, &mut o);
            for t in 0..T { for i in 0..D { h[t][i] += o[t][i] } }
            for t in 0..T { layer_norm(&h[t], &l.ln2, &mut y[t]); }
            lin_all(&y, &l.ff1.0, &l.ff1.1, &mut ff);
            for t in 0..T { for v in ff[t].iter_mut() { if *v < 0.0 { *v = 0.0 } } }
            lin_all(&ff, &l.ff2.0, &l.ff2.1, &mut o);
            for t in 0..T { for i in 0..D { h[t][i] += o[t][i] } }
        }
        for t in 0..T { let c = h[t]; layer_norm(&c, &self.lnf, &mut h[t]) }
        h
    }
    /// The value head: the viewer's chance of winning and the side guesses.
    fn value(&self, h: &[[f32; D]; 9]) -> (f32, [f32; AUX]) {
        // value: the field token and each side's mean
        let mut vin = [0f32; 3 * D];
        vin[..D].copy_from_slice(&h[8]);
        for t in 0..4 { for i in 0..D { vin[D + i] += h[t][i] * 0.25; vin[2 * D + i] += h[4 + t][i] * 0.25 } }
        let mut vh = [0f32; VH];
        lin(&vin, &self.v1.0, &self.v1.1, &mut vh);
        for v in vh.iter_mut() { if *v < 0.0 { *v = 0.0 } }
        let mut vo = [0f32; 1 + AUX];
        lin(&vh, &self.v2.0, &self.v2.1, &mut vo);
        (1.0 / (1.0 + (-vo[0]).exp()), [vo[1], vo[2], vo[3]])
    }
    /// The option head: scores of each slot's options from the position's tokens (`TRUNK` numbers, from `values_kept` or the trunk).
    pub fn options(&self, f: &Feat, h: &[f32]) -> [Vec<f32>; 4] {
        const T: usize = 9;
        let h = |t: usize| &h[t * D..(t + 1) * D];
        let mut logits: [Vec<f32>; 4] = Default::default();
        let mut tg = [[0f32; PH]; T];
        let mut have = [false; T];
        let mut ph = [0f32; PH];
        for s in 0..4 {
            if f.opt[s].is_empty() { continue; }
            let own = (if s < 2 { s } else { 2 + s }) as usize;   // slots 0,1 are tokens 0,1; slots 2,3 are tokens 4,5
            let mut base = [0f32; PH];
            lin(h(own), &self.ps, &self.pb, &mut base);
            let mut v = Vec::with_capacity(f.opt[s].len());
            for e in &f.opt[s] {
                let t = e.tgt as usize;
                if !have[t] { tg[t] = [0.0; PH]; add_lin(h(t), &self.pt, &mut tg[t]); have[t] = true }
                let m = &self.pm[e.mv as usize * PH..(e.mv as usize + 1) * PH];
                for i in 0..PH { ph[i] = base[i] + tg[t][i] + m[i] }
                add_lin(&e.f, &self.pf, &mut ph);
                let mut z = self.p2.1[0];
                for i in 0..PH { if ph[i] > 0.0 { z += ph[i] * self.p2.0[i] } }
                v.push(z);
            }
            logits[s] = v;
        }
        logits
    }
}
