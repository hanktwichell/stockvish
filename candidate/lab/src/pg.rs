//! Playing with the network alone, and records for learning from results (`train_pg.py`).
use crate::view::*;
use crate::*;
use metagross::feat::*;
use metagross::judge::joint;
use metagross::net::Net;
use metagross::rec::{half, MAXO};
use vgc::sim::choice::Choice;

/// How a network is asked: `Info`: from the information state; `Open`: told everything (what open-sheet self-play trains); `Worlds(n)`: an open-sheet
/// network at a closed table, its choice averaged over n guesses.
#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Eye { Info, Open, Worlds(usize) }

pub struct Look { pub f: Feat, pub p: Vec<f32>, pub v: f32 }
pub fn look(net: &Net, eye: Eye, b: &Battle, me: usize, t: &Table, g: Option<&Guess>, r: &mut Xoshiro) -> Look {
    let plain = |b: &Battle| { let f = Feat::new(b, me, true); let o = net.eval(&f, true); let p = joint(&f, &o.logits, me); Look { f, p, v: o.value } };
    match eye {
        Eye::Open => plain(b),
        Eye::Info => { let f = feat(b, me, t, true); if f.legal[me] != b.legal_choices(me, true) { return plain(b); } let o = net.eval(&f, true); let p = joint(&f, &o.logits, me); Look { f, p, v: o.value } }
        Eye::Worlds(n) => {
            let k = shown(b);
            let w = g.unwrap().worlds(b, 1 - me, &k, n, r);
            let mut l = plain(&w[0].1);
            for z in &w[1..] { let q = plain(&z.1); l.v += q.v; if q.f.legal[me] == l.f.legal[me] { for (a, b) in l.p.iter_mut().zip(&q.p) { *a += b } } }
            let s: f32 = l.p.iter().sum(); for a in l.p.iter_mut() { *a /= s } l.v /= w.len() as f32;
            l
        }
    }
}
pub const REC: usize = 8 * F * 2 + G * 2 + 8 * 7 * 2 + 2 + 2 * MAXO * 3 + 2 * MAXO * OF * 2 + MAXO * MAXO / 8 + 2 + 16;
/// One decision: the viewer's features and options, which pairs of options are legal, what was chosen and with what chance, and (filled in at the end of the game) advantage and return.
pub fn write(f: &Feat, me: usize, at: usize, lp: f32, v: f32, out: &mut Vec<u8>) -> bool {
    if f.opt[0].len() > MAXO || f.opt[1].len() > MAXO { return false; }
    let start = out.len();
    let h = |out: &mut Vec<u8>, x: f32| out.extend_from_slice(&half(x).to_le_bytes());
    for tok in 0..8 { for q in 0..F { h(out, f.x[tok][q]) } }
    for q in 0..G { h(out, f.g[q]) }
    for tok in 0..8 { for q in 0..7 { out.extend_from_slice(&f.ids[tok][q].to_le_bytes()) } }
    for s in 0..2 { out.push(f.opt[s].len() as u8) }
    for s in 0..2 { for i in 0..MAXO { out.extend_from_slice(&f.opt[s].get(i).map_or(0u16, |e| e.mv).to_le_bytes()) } }
    for s in 0..2 { for i in 0..MAXO { out.push(f.opt[s].get(i).map_or(FIELD, |e| e.tgt)) } }
    for s in 0..2 { for i in 0..MAXO { for q in 0..OF { h(out, f.opt[s].get(i).map_or(0.0, |e| e.f[q])) } } }
    let mut bits = [0u8; MAXO * MAXO / 8];
    for x in &f.legal_ix[me] { let n = x[0] as usize * MAXO + x[1] as usize; bits[n / 8] |= 1 << (n % 8) }
    out.extend_from_slice(&bits);
    let a = f.legal_ix[me][at];
    out.push(a[0]); out.push(a[1]);
    for x in [lp, v, 0.0, 0.0] { out.extend_from_slice(&x.to_le_bytes()) }
    debug_assert_eq!(out.len() - start, REC);
    true
}
/// A position for the judge: the viewer's features, 0 an opening, 1 a later turn or 2 a replacement to be chosen, the share of playouts the viewer won and what the network said.
pub fn position(f: &Feat, kind: u8, y: f32, v: f32, out: &mut Vec<u8>) {
    let h = |out: &mut Vec<u8>, x: f32| out.extend_from_slice(&half(x).to_le_bytes());
    for tok in 0..8 { for q in 0..F { h(out, f.x[tok][q]) } }
    for q in 0..G { h(out, f.g[q]) }
    for tok in 0..8 { for q in 0..7 { out.extend_from_slice(&f.ids[tok][q].to_le_bytes()) } }
    out.extend_from_slice(&(kind as u16).to_le_bytes()); h(out, y); h(out, v);
}
/// Generalised advantages for one player's decisions of a game: the win chance is the value, `z` the result.
pub fn finish(buf: &mut [u8], n: usize, z: f32, lam: f32) {
    let get = |b: &[u8], i: usize| f32::from_le_bytes(b[(i + 1) * REC - 12..(i + 1) * REC - 8].try_into().unwrap());
    let mut adv = 0.0;
    for i in (0..n).rev() {
        let v = get(buf, i);
        let next = if i + 1 < n { get(buf, i + 1) } else { z };
        adv = next - v + if i + 1 < n { lam * adv } else { 0.0 };
        buf[(i + 1) * REC - 8..(i + 1) * REC - 4].copy_from_slice(&adv.to_le_bytes());
        buf[(i + 1) * REC - 4..(i + 1) * REC].copy_from_slice(&(v + adv).to_le_bytes());
    }
}
pub fn choice(l: &Look, me: usize, i: usize) -> Choice { l.f.legal[me][i] }
