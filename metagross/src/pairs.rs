//! The network of `train/pairs.py`: ten tokens (either side's four Pokémon, then that side's field), and what two opposing Pokémon can do to each other straight
//! in the attention between them. The value of one side is exactly the other's turned round. `train/check.py` holds it against PyTorch.
use crate::feat::*;
use crate::net::{add_lin, layer_norm, lin, tensors};
use crate::tile::{batches, bytes, have, Bytes, Mat, Put};
use std::sync::OnceLock;

pub const D: usize = 128;
const H: usize = D / 16;
const T: usize = 10;
const ST: usize = 192;
/// Facts of a pair.
const E: usize = 7;
const PH: usize = 128;
const VH: usize = 128;
/// Numbers kept of a position for `options`.
pub const TRUNK: usize = T * D;

/// A layer, plain and (made on first use) laid out for `Mat::go`.
struct Lin { w: Vec<f32>, b: Vec<f32>, m: OnceLock<Mat>, q: OnceLock<Bytes> }
impl Lin {
    /// `go` in 8-bit whole numbers where the processor has them: for the layers, which are nearly all the work.
    fn quick(&self, rows: usize, x: &[f32], xh: &mut Vec<u16>, xq: &mut Vec<u8>, out: &mut [f32], how: Put, exact: bool) {
        let m = self.b.len();
        if exact || !bytes() {
            if how != Put::Add { self.go(rows, x, xh, out, exact); if how == Put::Relu { for v in out[..rows * m].iter_mut() { *v = v.max(0.0) } } return; }
            let mut t = vec![0f32; rows.next_multiple_of(16) * m];
            self.go(rows, x, xh, &mut t, exact);
            for (a, b) in out[..rows * m].iter_mut().zip(&t) { *a += b }
            return;
        }
        self.q.get_or_init(|| Bytes::new(&self.w, &self.b, self.w.len() / m, m)).go(rows, x, xq, out, how)
    }
    /// x·W + b for `rows` rows; x and out must have room for `rows` rounded up to 16. `exact`: not by the tiles' 16-bit floats.
    fn go(&self, rows: usize, x: &[f32], xh: &mut Vec<u16>, out: &mut [f32], exact: bool) {
        let m = self.b.len(); let n = self.w.len() / m;
        if !batches() || (exact && have()) { for r in 0..rows { lin(&x[r * n..(r + 1) * n], &self.w, &self.b, &mut out[r * m..(r + 1) * m]) } return; }
        let rows = if have() { rows.next_multiple_of(16) } else { rows };
        if have() && xh.len() < rows * n { xh.resize(rows * n, 0) }
        self.m.get_or_init(|| Mat::new(&self.w, &self.b, n, m)).go(rows, x, xh, out)
    }
}
/// What `run` works in, kept from call to call: a batch takes about a megabyte, and getting that from the system each time cost more than some of the layers.
#[derive(Default)]
struct Room { xh: Vec<u16>, xq: Vec<u8>, xs: Vec<f32>, s: Vec<f32>, xa: Vec<f32>, a: Vec<f32>, gs: Vec<f32>, go: Vec<f32>, h: Vec<f32>, bias: Vec<[f32; 16]>, y: Vec<f32>, qkv: Vec<f32>, mix: Vec<f32>, ff: Vec<f32>, z: Vec<f32>, vi: Vec<f32>, vh: Vec<f32> }
thread_local! { static ROOM: std::cell::RefCell<Room> = std::cell::RefCell::default(); }
/// The first `n` of a buffer, with whatever was left in them.
fn take<A: Copy + Default>(v: &mut Vec<A>, n: usize) -> &mut [A] { if v.len() < n { v.resize(n, A::default()) } &mut v[..n] }
type Ln = (Vec<f32>, Vec<f32>);
struct Layer { ln1: Ln, qkv: Lin, o: Lin, ln2: Ln, ff1: Lin, ff2: Lin }
pub struct Pairs {
    /// What species, ability, item and move add to a set's first layer.
    tab: [Vec<f32>; 4],
    st1: Lin, st2: Lin, inp: Lin, gin: Lin,
    /// A pair's facts to a weight a layer and head: for four layer·H + head at a time, the `E` facts, each head's weight four times over.
    edge: Vec<[f32; 16]>,
    /// The bias of a pair of places: [layer][head][i][j], sixteen a row.
    rel: Vec<[f32; 16]>,
    layers: Vec<Layer>, lnf: Ln, v1: Lin, v2: Vec<f32>,
    ps: Vec<f32>, own: Vec<f32>, foe: Vec<f32>, pg: Vec<f32>, pm: Vec<f32>, pf: Vec<f32>, pb: Vec<f32>, p2: Ln,
}

/// Token of a feature row (own four 0-3, the foe's 5-8).
#[inline] fn tok(t: usize) -> usize { t + t / 4 }

/// Attention within one position: its `n` live tokens' rows of 3·D in, as many of D out. `bias`: [head][place], sixteen a row; `live`: the places that hold a token.
fn attend(qkv: &[f32], bias: &[[f32; 16]], live: u16, mix: &mut [f32]) {
    let n = live.count_ones() as usize;
    assert!(n <= T && qkv.len() == n * 3 * D && mix.len() == n * D && bias.len() == H * T);
    #[cfg(target_arch = "x86_64")]
    if crate::net::fast::ok() { unsafe { attend512(qkv.as_ptr(), bias, live, mix.as_mut_ptr()) } return; }
    let at: Vec<usize> = (0..T).filter(|t| live >> t & 1 == 1).collect();
    for hd in 0..H { for t in 0..n {
        let q = &qkv[t * 3 * D + hd * 16..][..16];
        let mut a = [0f32; T];
        for u in 0..n { let k = &qkv[u * 3 * D + D + hd * 16..][..16]; a[u] = 0.25 * q.iter().zip(k).map(|(x, y)| x * y).sum::<f32>() + bias[hd * T + at[t]][at[u]] }
        crate::judge::softmax(&mut a[..n]);
        let out = &mut mix[t * D + hd * 16..][..16];
        out.fill(0.0);
        for u in 0..n { for i in 0..16 { out[i] += a[u] * qkv[u * 3 * D + 2 * D + hd * 16 + i] } }
    } }
}
/// Sixteen rows of sixteen, on their side.
#[cfg(target_arch = "x86_64")]
#[inline]
#[target_feature(enable = "avx512f")]
unsafe fn turn(k: &mut [std::arch::x86_64::__m512; 16]) {
    use std::arch::x86_64::*;
    let mut a = *k;
    for i in 0..8 { a[2 * i] = _mm512_unpacklo_ps(k[2 * i], k[2 * i + 1]); a[2 * i + 1] = _mm512_unpackhi_ps(k[2 * i], k[2 * i + 1]) }
    let mut b = a;
    let (lo, hi) = (|x, y| _mm512_castpd_ps(_mm512_unpacklo_pd(_mm512_castps_pd(x), _mm512_castps_pd(y))), |x, y| _mm512_castpd_ps(_mm512_unpackhi_pd(_mm512_castps_pd(x), _mm512_castps_pd(y))));
    for i in 0..4 { let q = 4 * i; b[q] = lo(a[q], a[q + 2]); b[q + 1] = hi(a[q], a[q + 2]); b[q + 2] = lo(a[q + 1], a[q + 3]); b[q + 3] = hi(a[q + 1], a[q + 3]) }
    for i in 0..4 {
        let (p, q) = (_mm512_shuffle_f32x4::<0x88>(b[i], b[i + 4]), _mm512_shuffle_f32x4::<0xdd>(b[i], b[i + 4]));
        let (r, s) = (_mm512_shuffle_f32x4::<0x88>(b[i + 8], b[i + 12]), _mm512_shuffle_f32x4::<0xdd>(b[i + 8], b[i + 12]));
        k[i] = _mm512_shuffle_f32x4::<0x88>(p, r); k[i + 8] = _mm512_shuffle_f32x4::<0xdd>(p, r);
        k[i + 4] = _mm512_shuffle_f32x4::<0x88>(q, s); k[i + 12] = _mm512_shuffle_f32x4::<0xdd>(q, s);
    }
}
#[cfg(target_arch = "x86_64")]
#[target_feature(enable = "avx512f")]
unsafe fn attend512(qkv: *const f32, bias: &[[f32; 16]], live: u16, mix: *mut f32) {
    use std::arch::x86_64::*;
    let n = live.count_ones() as usize;
    for hd in 0..H {
        let mut k = [_mm512_setzero_ps(); 16];
        for u in 0..n { k[u] = _mm512_mul_ps(_mm512_set1_ps(0.25), _mm512_loadu_ps(qkv.add(u * 3 * D + D + hd * 16))) }
        turn(&mut k);
        let mut v = [_mm512_setzero_ps(); T];
        for u in 0..n { v[u] = _mm512_loadu_ps(qkv.add(u * 3 * D + 2 * D + hd * 16)) }
        // every query's scores side by side, so that no sum waits for its own last addition; then turned, so that each token's share is one register over the queries
        let mut a = [_mm512_setzero_ps(); 16];
        let mut left = live;
        for t in 0..n { a[t] = _mm512_maskz_compress_ps(live, _mm512_loadu_ps(bias[hd * T + left.trailing_zeros() as usize].as_ptr())); left &= left - 1; }
        for i in 0..16 { for t in 0..n { a[t] = _mm512_fmadd_ps(_mm512_set1_ps(*qkv.add(t * 3 * D + hd * 16 + i)), k[i], a[t]) } }
        turn(&mut a);
        let mut mx = a[0];
        for u in 1..n { mx = _mm512_max_ps(mx, a[u]) }
        let mut tot = _mm512_setzero_ps();
        for u in 0..n { a[u] = crate::net::fast::exp(_mm512_max_ps(_mm512_sub_ps(a[u], mx), _mm512_set1_ps(-80.0))); tot = _mm512_add_ps(tot, a[u]); }
        let inv = _mm512_div_ps(_mm512_set1_ps(1.0), tot);
        let mut w = [[0f32; 16]; T];
        for u in 0..n { _mm512_storeu_ps(w[u].as_mut_ptr(), _mm512_mul_ps(a[u], inv)) }
        let mut o = [_mm512_setzero_ps(); T];
        for u in 0..n { for t in 0..n { o[t] = _mm512_fmadd_ps(_mm512_set1_ps(w[u][t]), v[u], o[t]) } }
        for t in 0..n { _mm512_storeu_ps(mix.add(t * D + hd * 16), o[t]) }
    }
}

impl crate::judge::Eval for Pairs {
    const KEEP: usize = TRUNK;
    fn one(&self, f: &Feat, policy: bool) -> (f32, [Vec<f32>; 4]) {
        let mut h = vec![];
        let v = self.run(std::slice::from_ref(f), Some(&mut h), true)[0];
        (v, if policy { self.options(f, &h) } else { Default::default() })
    }
    fn many(&self, fs: &[Feat], kept: Option<&mut Vec<f32>>) -> Vec<f32> { self.run(fs, kept, false) }
    fn scores(&self, f: &Feat, h: &[f32]) -> [Vec<f32>; 4] { self.options(f, h) }
}

impl Pairs {
    pub fn load(path: &str) -> Result<Pairs, String> {
        let t = tensors(path)?;
        let get = |k: &str| -> Result<(Vec<usize>, Vec<f32>), String> { t.get(k).cloned().ok_or(format!("{path}: no tensor {k}")) };
        if get("rel")?.0[1..] != [H, 7] || get("inp.weight")?.0 != [D, F] || get("rel")?.0[0] > 8 { return Err(format!("{path}: not {D} wide")); }
        // PyTorch keeps a linear layer as [out][in]; here it is [in][out]
        let tr = |k: &str| -> Result<Vec<f32>, String> { let (d, w) = get(k)?; let (o, i) = (d[0], d[1]); let mut r = vec![0f32; o * i]; for a in 0..o { for b in 0..i { r[b * o + a] = w[a * i + b] } } Ok(r) };
        let two = |k: &str| -> Result<Ln, String> { Ok((tr(&format!("{k}.weight"))?, get(&format!("{k}.bias"))?.1)) };
        let ln = |k: &str| -> Result<Ln, String> { Ok((get(&format!("{k}.weight"))?.1, get(&format!("{k}.bias"))?.1)) };
        let mk = |w: Vec<f32>, b: Vec<f32>| Lin { w, b, m: OnceLock::new(), q: OnceLock::new() };
        let l2 = |k: &str| -> Result<Lin, String> { let (w, b) = two(k)?; Ok(mk(w, b)) };
        // a move's row: its learned row plus a linear reading of its fixed facts
        let mf = move_feats();
        let fold = |emb: &str, st: &str| -> Result<(usize, Vec<f32>), String> {
            let (d, mut e) = get(&format!("{emb}.weight"))?; let (w, b) = two(st)?; let n = d[1];
            if d[0] != mf.len() + 1 { return Err(format!("{path}: {emb} has the wrong shape")); }
            for (m, f) in mf.iter().enumerate() { let mut o = vec![0f32; n]; lin(f, &w, &b, &mut o); for i in 0..n { e[(m + 1) * n + i] += o[i] } }
            Ok((n, e))
        };
        // rows of a table through the part of a layer that reads them
        let through = |n: usize, e: &[f32], w: &[f32], out: usize| -> Vec<f32> { let mut r = vec![0f32; e.len() / n * out]; for (x, o) in e.chunks_exact(n).zip(r.chunks_exact_mut(out)) { add_lin(x, w, o) } r };
        let (s1w, s1b) = two("st1")?;
        let mut at = 0; let mut tab: Vec<Vec<f32>> = vec![];
        for k in ["emb_species", "emb_ability", "emb_item", ""] {
            let (n, e) = if k.is_empty() { fold("emb_move", "move_static")? } else { let (d, e) = get(&format!("{k}.weight"))?; (d[1], e) };
            let mut r = through(n, &e, &s1w[at * ST..(at + n) * ST], ST); r[..ST].fill(0.0); tab.push(r); at += n;
        }
        if s1w.len() != (at + 32) * ST { return Err(format!("{path}: st1 has the wrong shape")); }
        let (gw, gb) = two("gin")?; let mut g64 = gw; g64.resize(64 * D, 0.0);
        let (rd, r) = get("rel")?;
        let mut rel = vec![[0f32; 16]; rd[0] * H * T];
        for l in 0..rd[0] { for h in 0..H { for i in 0..T { for j in 0..T {
            let (same, fi, fj) = (i / 5 == j / 5, i % 5 == 4, j % 5 == 4);
            let k = if i == j { 6 } else { (match (fi, fj) { (false, false) => 0, (false, true) => 2, (true, _) => 4 }) + !same as usize };
            rel[(l * H + h) * T + i][j] = r[(l * H + h) * 7 + k];
        } } } }
        let ew = tr("edge.weight")?; let heads = rd[0] * H;
        let edge = (0..heads / 4).flat_map(|i| { let ew = &ew; (0..E).map(move |k| std::array::from_fn(|q| ew[k * heads + 4 * i + q / 4])) }).collect();
        let mut layers = vec![];
        for l in 0..rd[0] { layers.push(Layer { ln1: ln(&format!("ln1.{l}"))?, qkv: l2(&format!("qkv.{l}"))?, o: l2(&format!("o.{l}"))?, ln2: ln(&format!("ln2.{l}"))?, ff1: l2(&format!("ff1.{l}"))?, ff2: l2(&format!("ff2.{l}"))? }) }
        let (pw, pb) = two("p1")?; let (pe, pmv) = fold("pol_move", "pol_static")?;
        let row = |a: usize, n: usize| pw[a * PH..(a + n) * PH].to_vec();
        Ok(Pairs { tab: tab.try_into().unwrap(), st1: mk(s1w[at * ST..].to_vec(), s1b), st2: l2("st2")?, inp: mk(tr("inp.weight")?, vec![0.0; D]), gin: mk(g64, gb), edge, rel, layers, lnf: ln("lnf")?,
            v1: l2("v1")?, v2: get("v2.weight")?.1, ps: row(0, D), own: row(D, D), foe: row(2 * D, D), pg: row(3 * D, D), pm: through(pe, &pmv, &row(4 * D, pe), PH), pf: row(4 * D + pe, OF), pb, p2: two("p2")? })
    }

    /// The viewer's chance of winning in each position; its tokens as the heads read them go to `kept`.
    fn run(&self, fs: &[Feat], kept: Option<&mut Vec<f32>>, exact: bool) -> Vec<f32> { ROOM.with(|r| self.run_in(&mut r.borrow_mut(), fs, kept, exact)) }
    fn run_in(&self, room: &mut Room, fs: &[Feat], mut kept: Option<&mut Vec<f32>>, exact: bool) -> Vec<f32> {
        if fs.is_empty() { return vec![]; }
        let (np, nl) = (fs.len(), self.layers.len());
        let up = |r: usize| r.next_multiple_of(16);
        // only the places that hold a Pokémon, and the fields, get rows: `mons` lists the first, `off` says where a position's rows start
        let mons: Vec<(usize, usize)> = (0..np).flat_map(|p| (0..8).map(move |t| (p, t))).filter(|&(p, t)| fs[p].ids[t][0] > 0).collect();
        let live: Vec<u16> = fs.iter().map(|f| (0..8).filter(|&t| f.ids[t][0] > 0).fold(1 << 4 | 1 << 9, |l, t| l | 1 << tok(t))).collect();
        let mut off = vec![0usize; np + 1];
        for p in 0..np { off[p + 1] = off[p] + live[p].count_ones() as usize }
        let row = |p: usize, t: usize| off[p] + (live[p] & ((1 << t) - 1)).count_ones() as usize;
        let (r8, r10) = (mons.len(), off[np]);
        let Room { xh, xq, xs, s, xa, a, gs, go, h, bias, y, qkv, mix, ff, z, vi, vh } = room;
        // the Pokémon: what the set is through a layer of its own, plus all its numbers
        let (xs, s, xa, a) = (take(xs, up(r8) * 32), take(s, up(r8) * ST), take(xa, up(r8) * F), take(a, up(r8) * D));
        for (r, &(p, t)) in mons.iter().enumerate() { let x = &fs[p].x[t]; xs[r * 32..r * 32 + 24].copy_from_slice(&x[..24]); xs[r * 32 + 24..r * 32 + 32].copy_from_slice(&x[56..64]); xa[r * F..(r + 1) * F].copy_from_slice(x) }
        self.st1.go(r8, xs, xh, s, exact);
        for (r, &(p, t)) in mons.iter().enumerate() {
            let o: &mut [f32; ST] = (&mut s[r * ST..(r + 1) * ST]).try_into().unwrap();
            // row 0 of every table, nothing, is made zero on loading
            let e: [&[f32; ST]; 7] = std::array::from_fn(|k| { let i = fs[p].ids[t][k] as usize; self.tab[k.min(3)][i * ST..(i + 1) * ST].try_into().unwrap() });
            for q in 0..ST { o[q] = (o[q] + e[0][q] + e[1][q] + e[2][q] + e[3][q] + e[4][q] + e[5][q] + e[6][q]).max(0.0) }
        }
        self.st2.quick(r8, s, xh, xq, a, Put::Set, exact);
        self.inp.quick(r8, xa, xh, xq, a, Put::Add, exact);
        // how the field stands, from either side
        let (gs, go) = (take(gs, up(np * 2) * 64), take(go, up(np * 2) * D));
        gs.fill(0.0);
        for (p, f) in fs.iter().enumerate() {
            gs[p * 128..p * 128 + G].copy_from_slice(&f.g);
            let o = &mut gs[p * 128 + 64..p * 128 + 64 + G];
            o[..16].copy_from_slice(&f.g[..16]); o[16..28].copy_from_slice(&f.g[28..40]); o[28..40].copy_from_slice(&f.g[16..28]);
        }
        self.gin.go(np * 2, gs, xh, go, exact);
        let h = take(h, up(r10) * D);
        for (r, &(p, t)) in mons.iter().enumerate() { h[row(p, tok(t)) * D..][..D].copy_from_slice(&a[r * D..][..D]) }
        // the attention's biases, laid out as `rel`
        let bias = take(bias, np * nl * H * T);
        for (p, f) in fs.iter().enumerate() {
            for i in 0..2 { h[row(p, 5 * i + 4) * D..][..D].copy_from_slice(&go[(2 * p + i) * D..(2 * p + i + 1) * D]) }
            let b = &mut bias[p * nl * H * T..(p + 1) * nl * H * T];
            b.copy_from_slice(&self.rel);
            for t in 0..8 {
                if f.ids[t][0] == 0 { continue; }
                // its facts about the four opposite (an empty place's are all zero), each row four times over: four heads' sums at once
                let x = |k: usize| -> [f32; 4] { f.x[t][64 + 4 * k..68 + 4 * k].try_into().unwrap() };
                let ko = |r: [f32; 4]| r.map(|r| ((1.0 - 0.925 / (2.0 * r).max(1e-3)) / 0.15).clamp(0.0, 1.0));
                let e: [[f32; 4]; E] = [x(0), x(1), x(2), x(3), x(4), ko(x(1)), ko(x(3))];
                let e: [[f32; 16]; E] = e.map(|r| std::array::from_fn(|i| r[i % 4]));
                let (tt, from) = (tok(t), if t < 4 { 5 } else { 0 });
                for (i, g) in self.edge.chunks_exact(E).enumerate() {
                    let mut w = [0f32; 16];
                    for k in 0..E { for q in 0..16 { w[q] += e[k][q] * g[k][q] } }
                    for q in 0..4 { let o: &mut [f32; 4] = (&mut b[(4 * i + q) * T + tt][from..from + 4]).try_into().unwrap(); for u in 0..4 { o[u] += w[4 * q + u] } }
                }
            }
        }
        let (y, qkv, mix, ff) = (take(y, up(r10) * D), take(qkv, up(r10) * 3 * D), take(mix, up(r10) * D), take(ff, up(r10) * 2 * D));
        for (n, l) in self.layers.iter().enumerate() {
            for r in 0..r10 { layer_norm(&h[r * D..(r + 1) * D], &l.ln1, &mut y[r * D..(r + 1) * D]) }
            l.qkv.quick(r10, y, xh, xq, qkv, Put::Set, exact);
            for p in 0..np { attend(&qkv[off[p] * 3 * D..off[p + 1] * 3 * D], &bias[(p * nl + n) * H * T..(p * nl + n + 1) * H * T], live[p], &mut mix[off[p] * D..off[p + 1] * D]) }
            l.o.quick(r10, mix, xh, xq, h, Put::Add, exact);
            for r in 0..r10 { layer_norm(&h[r * D..(r + 1) * D], &l.ln2, &mut y[r * D..(r + 1) * D]) }
            l.ff1.quick(r10, y, xh, xq, ff, Put::Relu, exact);
            l.ff2.quick(r10, ff, xh, xq, h, Put::Add, exact);
        }
        // back to ten places a position, the empty ones zero
        let y = take(z, np * T * D);
        y.fill(0.0);
        for p in 0..np { for t in 0..T { if live[p] >> t & 1 == 1 { layer_norm(&h[row(p, t) * D..][..D], &self.lnf, &mut y[(p * T + t) * D..][..D]) } } }
        if let Some(k) = kept.as_mut() { k.extend_from_slice(y) }
        // the value: each side's field and Pokémon beside the other's, both ways round
        let (vi, vh) = (take(vi, up(np * 2) * 4 * D), take(vh, up(np * 2) * VH));
        for p in 0..np { for i in 0..2 {
            let mut z = [0f32; 2 * D];
            z[..D].copy_from_slice(&y[(p * T + 5 * i + 4) * D..][..D]);
            for t in 0..4 { let m = &y[(p * T + 5 * i + t) * D..][..D]; for q in 0..D { z[D + q] += 0.5 * m[q] } }
            vi[(2 * p + i) * 4 * D..][..2 * D].copy_from_slice(&z); vi[(2 * p + 1 - i) * 4 * D + 2 * D..][..2 * D].copy_from_slice(&z);
        } }
        self.v1.quick(np * 2, vi, xh, xq, vh, Put::Set, exact);
        let v = |r: usize| vh[r * VH..(r + 1) * VH].iter().zip(&self.v2).map(|(a, b)| a.max(0.0) * b).sum::<f32>();
        (0..np).map(|p| 1.0 / (1.0 + (-(v(2 * p) - v(2 * p + 1)) * 0.5).exp())).collect()
    }

    /// Scores of each slot's options from the position's tokens.
    pub fn options(&self, f: &Feat, h: &[f32]) -> [Vec<f32>; 4] {
        let h = |t: usize| &h[t * D..(t + 1) * D];
        let mut logits: [Vec<f32>; 4] = Default::default();
        for s in 0..4 {
            if f.opt[s].is_empty() { continue; }
            let mut base = [0f32; PH];
            lin(h([0, 1, 5, 6][s]), &self.ps, &self.pb, &mut base);
            add_lin(h(4 + s / 2 * 5), &self.pg, &mut base);
            let mut tg: [Option<[f32; PH]>; 9] = [None; 9];
            logits[s] = f.opt[s].iter().map(|e| {
                let t = e.tgt as usize;
                let g = tg[t].get_or_insert_with(|| { let mut o = [0f32; PH]; if t < 8 { add_lin(h(tok(t)), if (t < 4) == (s < 2) { &self.own } else { &self.foe }, &mut o) } o });
                let m = &self.pm[e.mv as usize * PH..(e.mv as usize + 1) * PH];
                let mut ph = [0f32; PH];
                for i in 0..PH { ph[i] = base[i] + g[i] + m[i] }
                add_lin(&e.f, &self.pf, &mut ph);
                self.p2.1[0] + ph.iter().zip(&self.p2.0).map(|(a, b)| a.max(0.0) * b).sum::<f32>()
            }).collect();
        }
        logits
    }
}
