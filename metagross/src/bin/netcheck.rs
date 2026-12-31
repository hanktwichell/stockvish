//! `netcheck NET RECORDS N`: this program's network on the first N records' features, one line each (value logit as a chance, the three
//! side guesses, then every slot's option scores), for `train/check.py` to hold against PyTorch.
use metagross::feat::*;
use metagross::judge::Eval;
use metagross::net::Net;
use vgc::sim::choice::SlotChoice;
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let pairs = metagross::pairs::Pairs::load(&a[1]).ok();
    let net = if pairs.is_none() { Some(Net::load(&a[1]).unwrap()) } else { None };
    let raw = std::fs::read(&a[2]).unwrap();
    let n: usize = a[3].parse().unwrap();
    let h = |i: usize| -> f32 { let b = u16::from_le_bytes([raw[i], raw[i + 1]]); let (s, e, m) = ((b >> 15) as i32, ((b >> 10) & 31) as i32, (b & 1023) as f32); let v = if e == 0 { m / 1024.0 * 2f32.powi(-14) } else { (1.0 + m / 1024.0) * 2f32.powi(e - 15) }; if s == 1 { -v } else { v } };
    for r in 0..n.min(raw.len() / metagross::rec::SIZE) {
        let o = r * metagross::rec::SIZE;
        let mut f = Feat { persp: 0, at: [[0; 4]; 2], x: [[0.0; F]; 8], ids: [[0; 7]; 8], g: [0.0; G], opt: Default::default(), legal: Default::default(), legal_ix: Default::default() };
        let mut at = o;
        for t in 0..8 { for q in 0..F { f.x[t][q] = h(at); at += 2 } }
        for q in 0..G { f.g[q] = h(at); at += 2 }
        for t in 0..8 { for q in 0..7 { f.ids[t][q] = u16::from_le_bytes([raw[at], raw[at + 1]]); at += 2 } }
        let nopt: Vec<usize> = (0..4).map(|s| raw[at + s] as usize).collect(); at += 4;
        let (mv0, tg0, of0) = (at, at + 4 * 28 * 2, at + 4 * 28 * 3);
        for s in 0..4 { for i in 0..nopt[s] {
            let mut e = Opt { c: SlotChoice::Pass, mv: u16::from_le_bytes([raw[mv0 + (s * 28 + i) * 2], raw[mv0 + (s * 28 + i) * 2 + 1]]), tgt: raw[tg0 + s * 28 + i], f: [0.0; OF] };
            for q in 0..OF { e.f[q] = h(of0 + ((s * 28 + i) * OF + q) * 2) }
            f.opt[s].push(e);
        } }
        if let Some(p) = &pairs {
            // the batch way for the win chance, the kept tokens for the choices, and the one-position way must agree
            let mut k = vec![];
            let (v, one) = (p.many(std::slice::from_ref(&f), Some(&mut k)), p.one(&f, true));
            assert!((v[0] - one.0).abs() < 0.02, "{} {}", v[0], one.0);
            let l: Vec<String> = one.1.iter().map(|v| v.iter().map(|x| format!("{x:.5}")).collect::<Vec<_>>().join(",")).collect();
            println!("{:.6} 0 0 0 {}", one.0, l.join(" "));
            continue;
        }
        let out = net.as_ref().unwrap().eval(&f, true);
        let l: Vec<String> = out.logits.iter().map(|v| v.iter().map(|x| format!("{x:.5}")).collect::<Vec<_>>().join(",")).collect();
        println!("{:.6} {:.5} {:.5} {:.5} {}", out.value, out.aux[0], out.aux[1], out.aux[2], l.join(" "));
    }
}
