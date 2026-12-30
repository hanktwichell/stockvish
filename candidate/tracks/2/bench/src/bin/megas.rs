//! `megas RAW NET OUT`: every position of `truth2`'s OUT.raw as NET sees it. No games.
//! A line: game, turn, 1 if a replacement is asked, for each side whether it can still Mega Evolve (0 no, 1 only from the bench, 2 a Pokémon on the field), then logits of side 0's win:
//! as it stands; less that of the board with the sides exchanged, halved ("both seats"); with the facts (Speed, damage, knock-outs, who moves first) of the evolved Pokémon and all else as it stands;
//! the board after both sides have evolved. Then what the evolved facts change, side 0's less side 1's: best damage dealt by those on the field to those on the field, their knock-out chances, who moves first, Speed.
//! Which Pokémon evolves: the one on the field that can (the first of two), else the first on the bench. On the field by the simulator's own rule, its new ability's effects (weather, Intimidate) included; on the bench the forme alone.
use salamence::enc::*;
use salamence::net::Store;
use std::io::Write;
use vgc::dex::*;
use vgc::rng::Xoshiro;
use vgc::sim::Ctx;
use vgc::state::*;

/// The Pokémon that will evolve, and whether it is on the field.
fn who(b: &Battle, s: usize) -> Option<(usize, Option<usize>)> {
    let d = &b.sides[s]; if d.mega_used { return None }
    for k in 0..2 { let i = d.active[k]; if i != NONE && d.mons[i as usize].alive() && d.mons[i as usize].can_mega.is_some() { return Some((i as usize, Some(k))) } }
    (0..d.n as usize).find(|&i| d.mons[i].alive() && d.mons[i].can_mega.is_some()).map(|i| (i, None))
}
fn evolve(b: &Battle) -> Battle {
    let mut o = *b; let w = [who(b, 0), who(b, 1)];
    // the bench first: it has no effects
    for s in 0..2 { if let Some((i, None)) = w[s] {
        let d = dex(); let sd = &mut o.sides[s]; let m = &mut sd.mons[i]; let forme = m.can_mega.unwrap(); let sp = d.sp(forme);
        let st = vgc::team::calc_stats_at(sp, &m.sp, &d.natures[m.nature as usize], m.level);
        m.species = forme; m.types = sp.types; m.stats = [m.stats[0], st[1], st[2], st[3], st[4], st[5]]; m.ability = sp.abilities.first().copied().unwrap_or(m.ability); m.base_ability = m.ability; m.weight_hg = sp.weight_hg;
        sd.mega_used = true; for i in 0..sd.n as usize { sd.mons[i].can_mega = None }
    } }
    let mut r = Xoshiro::new(1);
    for s in 0..2 { if let Some((_, Some(k))) = w[s] { o.mega_evolve(&mut Ctx::new(&mut r), Pos::new(s, k)) } }
    o
}
fn exchange(b: &Battle) -> Battle { let mut o = *b; o.sides.swap(0, 1); o.switch_mask.swap(0, 1); o }
/// Side 0's less side 1's: damage, knock-outs and first moves on the field, and Speed.
fn sums(z: &Snap) -> [f32; 4] {
    let f = |t: usize| { let mut o = [0f32; 4]; for i in 0..2 { if z.at[t][i] == EMPTY { continue } let d = &z.dynf[t][i]; o[3] += d[21]; for j in 0..2 { if z.at[1 - t][j] != EMPTY { let r = REL + j * 7; o[0] += d[r].min(1.0); o[1] += d[r + 2]; o[2] += d[r + 4] } } } o };
    let (x, y) = (f(0), f(1)); [0, 1, 2, 3].map(|i| x[i] - y[i])
}
fn main() {
    let a: Vec<String> = std::env::args().collect(); let d = std::fs::read(&a[1]).unwrap(); let net = salamence::player::net(&a[2]); let mut out = std::io::BufWriter::new(std::fs::File::create(&a[3]).unwrap());
    let size = 8 + std::mem::size_of::<Battle>(); assert!(d.len() % size == 0); let mut st = Store::new(); let (mut worst, mut n) = (0f32, 0);
    for r in d.chunks_exact(size) {
        if st.full() { st = Store::new() }
        let g = u64::from_le_bytes(r[..8].try_into().unwrap()); let b = unsafe { std::ptr::read_unaligned(r[8..].as_ptr() as *const Battle) };
        let mut l = |b: &Battle| { let z = net.see(b, &mut st); (net.logit(b, &z, 0), sums(&z.snap)) };
        let e = evolve(&b); let ((v, s0), (w, _), (x, s1)) = (l(&b), l(&exchange(&b)), l(&e)); worst = worst.max((v + w).abs()); n += 1;
        let y = net.logit_facts(&b, &e, &mut st); let c = [0, 1].map(|s| match who(&b, s) { None => 0, Some((_, None)) => 1, Some(_) => 2 });
        if c == [0, 0] { assert!(x == v && (y - v).abs() < 1e-5) }
        writeln!(out, "{g} {} {} {} {} {v:.6} {:.6} {y:.6} {x:.6} {}", b.turn, (b.request != RequestKind::Move) as u8, c[0], c[1], (v - w) / 2.0, (0..4).map(|i| format!("{:.5}", s1[i] - s0[i])).collect::<Vec<_>>().join(" ")).unwrap();
    }
    println!("{n} positions; both seats: the two answers differ by at most {worst:.7} (logit)");
}
