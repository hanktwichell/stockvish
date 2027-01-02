//! `calib SECONDS THREADS SEED PLAY READ...`: are the guesses at the foe's sets right as often as they say? Games of PLAY against itself; at one choice in three, for each way of READing (specs: `read=`, `again=`) the sets are drawn 64 times.
//! Lines: `F way kind active share truth` (kind: m move not shown, i item, a ability, t Tera type, of a Pokémon seen; u a Pokémon not seen yet), `V way mean-over-guesses with-true-sets the-game-itself` (the chooser's win chance by PLAY's network).
use pikapro::*;
use singles::{feat::feat, game::*, guess, guess::Guess, played::*, player::*, world::world, *};
use std::{collections::BTreeMap, sync::{atomic::{AtomicU64, Ordering::Relaxed}, Mutex}};
fn nm(q: u16) -> String { use singles::feat::*; for (a, n) in [(STA, "status"), (MOV, "move"), (TED, "terad"), (TER, "tera"), (ABI, "ability"), (ITM, "item"), (SPE, "species")] { if q >= a { return format!("{n}{}", q - a) } } "0".into() }
fn main() {
    let a: Vec<String> = std::env::args().collect(); let n = |i: usize| a[i].parse::<u64>().unwrap(); let (most, th, seed) = (n(1), n(2), n(3)); let play = Player::new(&a[4]); let ways: Vec<Player> = a[5..].iter().map(|s| Player::new(s)).collect();
    guess::pool(); let t0 = std::time::Instant::now(); let next = AtomicU64::new(0); let out = Mutex::new(()); const N: usize = 64;
    std::thread::scope(|sc| for _ in 0..th { sc.spawn(|| { let base = battle(1, 2, 3); while t0.elapsed().as_secs() < most {
        let g = next.fetch_add(1, Relaxed); let z = mix(seed ^ g << 16); let mut x = Game::new(mix(z), mix(z + 1), z + 2); if x.sets.iter().any(|s| hides(s)) { continue } let mut step = 0u64; let mut kn: Vec<_> = ways.iter().map(|_| x.known.clone()).collect(); let mut o = String::new();
        while !x.b.is_over() { step += 1;
            for me in SideId::BOTH { let y = mix(z ^ step << 8 ^ me.index() as u64); if !x.asked(me) { continue }
                let look = x.asked(me.foe()) && matches!(x.known[me.index()].own.request, pikapro_view::OwnRequest::Move) && mix(y ^ 0x5a) % 3 == 0;
                for (wi, (w, k)) in ways.iter().zip(&mut kn).enumerate() { let k = &mut k[me.index()]; w.read(k, &base, mix(y ^ 3)); if !look { continue }
                    let t = x.truth(me); let met = k.foe().mons.len(); let act = k.foe().slots[0].row; let gs = Guess::new(k); let mut r = BattleRng::new(Seed::fast(mix(y ^ 9))); let mut c: BTreeMap<(usize, u8, u32), f32> = BTreeMap::new(); let mut v = 0.0;
                    let net = play.net.as_deref().unwrap(); let val = |b: &Battle| { let q = net.look(&feat(b)).value; if me == SideId::P1 { q } else { 1.0 - q } };
                    for j in 0..N { let s = gs.draw(k, &mut r); for (i, s) in s.iter().enumerate() { let mut add = |q: u8, n: u32| *c.entry((if i < met { i } else { 9 }, q, n)).or_default() += 1.0 / N as f32;
                            if i >= met { add(b'u', guess::base(s.species).0 as u32) } else { for m in &s.moves { add(b'm', m.0 as u32) } add(b'i', s.item.map_or(9999, |x| x.0 as u32)); add(b'a', s.ability.0 as u32); add(b't', s.tera_type as u32) } }
                        if j < 16 { v += val(&world(k, &s, None, &base, mix(y ^ j as u64))) / 16.0 } }
                    let mut is: BTreeMap<(usize, u8, u32), ()> = BTreeMap::new();
                    for (i, s) in t.iter().enumerate() { if i >= met { is.insert((9, b'u', guess::base(s.species).0 as u32), ()); } else { for m in &s.moves { is.insert((i, b'm', m.0 as u32), ()); } is.insert((i, b'i', s.item.map_or(9999, |x| x.0 as u32)), ()); is.insert((i, b'a', s.ability.0 as u32), ()); is.insert((i, b't', s.tera_type as u32), ()); } }
                    for q in is.keys() { c.entry(*q).or_default(); }
                    for (q, p) in &c { if *p > 0.9999 && is.contains_key(q) { continue } o += &format!("F {wi} {} {} {p:.3} {} {g} {}\n", q.1 as char, (act == Some(q.0 as u8)) as u8, is.contains_key(q) as u8, q.2) }
                    if wi == 0 { let w = world(k, &t, None, &base, mix(y)); let (p, q) = (val(&w), val(&x.b)); if (p - q).abs() > 0.05 { let (m, n) = (feat(&w), feat(&x.b)); let mut d: Vec<String> = vec![]; for side in 0..2 { let who = if side == me.index() { "own" } else { "foe" };
                        for c in &m.mon[side] { let e = n.mon[side].iter().find(|e| e[0] == c[0]); match e { None => d.push(format!("{who} bench species {}", c[0])), Some(e) => { for q in c { if !e.contains(q) { d.push(format!("{who} mon +{}", nm(*q))) } } for q in e { if !c.contains(q) { d.push(format!("{who} mon -{}", nm(*q))) } } let at = |f: &singles::feat::Feat| (0..6).find(|i| f.mon[side][*i][0] == c[0]).map(|i| f.num[side][i]).unwrap(); let (a, b) = (at(&m), at(&n)); if c[0] > 0 && a.iter().zip(b).any(|(a, b)| (a - b).abs() > 0.011) { d.push(format!("{who} {} nums {a:.2?} {b:.2?}", nm(c[0]))) } } } }
                        for (c, e, z) in [(&m.act[side][..], &n.act[side][..], "act"), (&m.fld[side][..], &n.fld[side][..], "fld")] { for q in c { if !e.contains(q) { d.push(format!("{who} {z} +{q}")) } } for q in e { if !c.contains(q) { d.push(format!("{who} {z} -{q}")) } } } }
                        let l = [&w, &x.b].map(|b| SideId::BOTH.map(|s| b.legal_actions(s).slot(0).len())); let (m, n) = (l[0], l[1]); o += &format!("X {:.2} {:.2} {me:?} {:?} {:?}: {}\n", p, q, m, n, d.join(" ; ")) } }
                    o += &format!("V {wi} {v:.4} {:.4} {:.4} {g}\n", val(&world(k, &t, None, &base, mix(y))), val(&x.b)) } }
            let c = SideId::BOTH.map(|s| x.asked(s).then(|| play.choose(&x.known[s.index()], &|| x.truth(s), &x.b, &base, mix(z ^ step << 8 ^ (s.index() as u64) << 4))));
            // the same events for every way
            for s in SideId::BOTH { if let Some(c) = c[s.index()] { x.b.submit(s, c).unwrap(); } } let e: Vec<BattleEvent> = x.b.drain_events().collect();
            for k in kn.iter_mut().chain(std::iter::once(&mut x.known)) { for s in SideId::BOTH { let k = &mut k[s.index()]; for q in &e { k.event(q) } k.request(pikapro_view::OwnOverlay::from_battle(&x.b, s)); } }
        }
        let _l = out.lock().unwrap(); print!("{o}");
    } }); });
}
