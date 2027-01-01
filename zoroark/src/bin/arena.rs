//! `arena A B PAIRS THREADS SEED [SECONDS]` (no new pair after so many): two players (`player::Player::new`) in random battles, in pairs with the teams swapped. Each sees
//! only what a player of the game sees, unless `open=1`.
use pikapro::*;
use singles::{game::*, guess, player::*, *};
use std::sync::{atomic::{AtomicUsize, Ordering}, Mutex};
fn main() {
    let a: Vec<String> = std::env::args().collect(); let (pairs, th, seed): (usize, usize, u64) = (a[3].parse().unwrap(), a[4].parse().unwrap(), a[5].parse().unwrap()); let most: f64 = a.get(6).map_or(1e9, |x| x.parse().unwrap()); let t0 = std::time::Instant::now(); let ps = [Player::new(&a[1]), Player::new(&a[2])];
    if ps.iter().any(|p| !p.random && !p.open) { guess::pool(); } let t1 = t0.elapsed(); let t0 = std::time::Instant::now();
    let next = AtomicUsize::new(0); let out = Mutex::new((vec![], 0u64, [0u64; 2], [0f64; 2]));
    std::thread::scope(|sc| for _ in 0..th { sc.spawn(|| { let base = battle(1, 2, 3); loop {
        let g = next.fetch_add(1, Ordering::Relaxed); if g >= pairs || t0.elapsed().as_secs_f64() > most { break; }
        let z = mix(seed ^ (g as u64) << 16); let mut w = 0.0; let mut turns = 0; let (mut n, mut ms) = ([0; 2], [0.0; 2]); let mut told = [0u32; 1];
        for k in 0..2 {
            let mut x = Game::new(mix(z), mix(z + 1), z + 2 + k); let mut step = 0;
            while !x.b.is_over() { step += 1; let who = |s: SideId| ((s == SideId::P1) != (k == 0)) as usize; let asked = SideId::BOTH.map(|s| x.asked(s));
                for s in SideId::BOTH { if asked[s.index()] { let i = who(s); ps[i].read(&mut x.known[s.index()], &base, mix(z ^ step << 9)) } }
                let mut c: [Option<Choice>; 2] = [None; 2]; let first = if ps[who(SideId::P1)].mind > 0.0 { SideId::P2 } else { SideId::P1 };
                for s in [first, first.foe()] { if !asked[s.index()] { continue } let i = who(s); let p = &ps[i]; let t = std::time::Instant::now(); let sd = mix(z ^ step << 8 ^ k << 4 ^ s.index() as u64); let kn = &x.known[s.index()];
                    c[s.index()] = Some(match c[s.foe().index()] { Some(o) if p.mind > 0.0 && (mix(sd ^ 0x313d) % 10000) < (p.mind * 1e4) as u64 && x.b.legal_actions(s).slot(0).len() > 1 => { told[0] += 1; p.foresee(kn, &|| x.truth(s), &x.b, &base, sd, o, &|i| pikapro_view::PlayerView::new(s.foe(), &kn.log, &x.known[s.foe().index()].own).own_row(i)) } _ => p.choose(kn, &|| x.truth(s), &x.b, &base, sd) }); n[i] += 1; ms[i] += t.elapsed().as_secs_f64() * 1e3 }
                x.play(c) }
            w += match x.b.result().unwrap().winner { Some(s) => ((s == SideId::P1) == (k == 0)) as u8 as f64, None => 0.5 }; turns += x.b.turn() as u64;
        }
        let mut o = out.lock().unwrap(); o.0.push(w / 2.0); o.1 += turns; for i in 0..2 { o.2[i] += n[i]; o.3[i] += ms[i] }
    } }); });
    let (v, t, n, ms) = out.into_inner().unwrap(); let k = v.len() as f64; let m = v.iter().sum::<f64>() / k; let sd = (v.iter().map(|x| (x - m).powi(2)).sum::<f64>() / (k - 1.0).max(1.0)).sqrt();
    println!("{} vs {}: {:.1}% ± {:.1} over {} games, {:.1} turns, {:.1} / {:.1} ms a decision, {:.0} s (pool {:.1} s)", a[1], a[2], 100.0 * m, 196.0 * sd / k.sqrt(), 2 * v.len(), t as f64 / k / 2.0, ms[0] / n[0] as f64, ms[1] / n[1] as f64, t0.elapsed().as_secs_f64(), t1.as_secs_f64());
    if ps.iter().any(|p| p.folk.is_some()) { eprintln!("model of people: could not be asked, asked: {FORESEEN:?}") }
}
