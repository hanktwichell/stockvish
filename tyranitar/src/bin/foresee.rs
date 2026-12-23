//! `foresee REC NET OUT [threads=3]`: recorded decisions (the match program's `rec=`) as inputs for tools/foresee.py. A record is the game's seed, the battle
//! before it started, the battle at the decision, the side deciding, its two actions, the other side's two, the result.
use tyranitar::{battle::*, foresee::*, pilot::*, value::judge};
const SIZE: usize = std::mem::size_of::<Battle>();
fn got(x: &[u8]) -> Act { match x[0] { 0 => Act::Pass, 3 => Act::Switch(x[1]), k => Act::Move { slot: x[1], target: x[2], mega: k == 2 } } }
fn main() {
    let a: Vec<String> = std::env::args().collect(); let raw = std::fs::read(&a[1]).unwrap(); let net = judge(&a[2]); let threads: usize = a.iter().find_map(|x| x.strip_prefix("threads=")).map_or(3, |x| x.parse().unwrap());
    let recs: Vec<&[u8]> = raw.chunks_exact(4 + 2 * SIZE + 14).collect(); let part = recs.len().div_ceil(threads);
    let out: Vec<(Vec<u8>, usize)> = std::thread::scope(|s| recs.chunks(part).map(|l| { let net = &net; s.spawn(move || { let mut out = vec![]; let mut miss = 0; for z in l {
        let mk = |x: &[u8]| -> Battle { unsafe { std::mem::transmute::<[u8; SIZE], Battle>(x.try_into().unwrap()) } }; let (zero, b) = (mk(&z[4..4 + SIZE]), mk(&z[4 + SIZE..4 + 2 * SIZE])); let e = &z[4 + 2 * SIZE..]; let s = e[0] as usize; let did: Joint = [got(&e[1..]), got(&e[4..])];
        let c = chart(&zero.sides[0].mons[..zero.sides[0].n as usize], &zero.sides[1].mons[..zero.sides[1].n as usize]); let v = view(&**net, &c, &b, s); let f = features(&b, &c, &v, s);
        // what they did, by action; a target that makes no difference may be named differently
        let same = |x: &Joint| (0..2).all(|i| match (x[i], did[i]) { (Act::Move { slot, target, .. }, Act::Move { slot: q, target: t, .. }) => slot == q && (target == t || { let m = b.mv(s * 2 + i, slot); m.target != tyranitar::dex::Target::Normal }), (x, y) => x == y });
        let k = v.js[s].iter().position(|x| alike(&x.0, &did)).or_else(|| v.js[s].iter().position(|x| same(&x.0))); if k.is_none() { miss += 1; if miss < 6 { eprintln!("not listed: {:?} {:?}", did, [0, 1].map(|i| b.up(2 * s + i).then(|| (b.m(2 * s + i).moves.map(|m| tyranitar::dex::dex().moves[m as usize].id.clone()), b.usable(2 * s + i))))); } }
        out.extend(&z[..4]); out.extend((f.len() as u32).to_le_bytes()); out.extend((k.is_some() as u32).to_le_bytes()); if let Some(k) = k { out.extend((k as u32).to_le_bytes()); } for x in f.iter().flatten() { out.extend(x.to_le_bytes()); } } (out, miss) }) }).collect::<Vec<_>>().into_iter().map(|h| h.join().unwrap()).collect());
    println!("{} decisions, {} of them not among the options listed", recs.len(), out.iter().map(|x| x.1).sum::<usize>()); std::fs::write(&a[3], out.into_iter().flat_map(|x| x.0).collect::<Vec<u8>>()).unwrap();
}
