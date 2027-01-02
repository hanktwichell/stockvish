//! `deep SECONDS THREADS SEED TIMES PLAY SPEC`: a match of SPEC with its choices played out by PLAY (`played::choose`) against SPEC as it is, in pairs with the teams swapped; no new pair after SECONDS. Teams with Illusion are left out.
//! A line a pair: points of the first (0 to 2), turns, its choices, those made otherwise, those where a game broke off (SPEC's choice stands), its milliseconds and the other's.
use pikapro::*;
use singles::{game::*, guess, played, player::*, *};
use std::sync::{atomic::{AtomicU64, Ordering::Relaxed}, Mutex};
fn main() {
    let a: Vec<String> = std::env::args().collect(); let n = |i: usize| a[i].parse::<u64>().unwrap(); let (most, th, seed, times) = (n(1), n(2), n(3), n(4) as usize); let play = Player::new(&a[5]); let spec = Player::new(&a[6]);
    guess::pool(); let t0 = std::time::Instant::now(); let next = AtomicU64::new(0); let out = Mutex::new(());
    std::thread::scope(|sc| for _ in 0..th { sc.spawn(|| { let base = battle(1, 2, 3); while t0.elapsed().as_secs() < most {
        let g = next.fetch_add(1, Relaxed); let z = mix(seed ^ g << 16); if Game::new(mix(z), mix(z + 1), z + 2).sets.iter().any(|s| played::hides(s)) { continue }
        let (mut w, mut turns, mut c3, mut ms) = (0.0, 0, [0u32; 3], [0f64; 2]);
        for k in 0..2u64 { let mut x = Game::new(mix(z), mix(z + 1), z + 2 + k); let mut step = 0u64;
            while !x.b.is_over() { step += 1; let mut c = [None; 2];
                for s in SideId::BOTH { if !x.asked(s) { continue } let sd0 = mix(z ^ step << 8 ^ k << 4 ^ 0x4e ^ s.index() as u64); spec.read(&mut x.known[s.index()], &base, sd0); let sd = mix(z ^ step << 8 ^ k << 4 ^ s.index() as u64); let deep = (s == SideId::P1) == (k == 0); let t = std::time::Instant::now(); let plain = || spec.choose(&x.known[s.index()], &|| x.truth(s), &x.b, &base, sd);
                    c[s.index()] = Some(if !deep { plain() } else { c3[0] += 1; match played::choose(&spec, &play, times, 3, &x, s, &base, sd) { Some((c, o)) => { c3[1] += (c != o) as u32; c } None => { c3[2] += 1; plain() } } }); ms[!deep as usize] += t.elapsed().as_secs_f64() * 1e3 }
                x.play(c) }
            w += match x.b.result().unwrap().winner { Some(s) => ((s == SideId::P1) == (k == 0)) as u8 as f64, None => 0.5 }; turns += x.b.turn() as u32 }
        let _o = out.lock().unwrap(); println!("{g} {w} {turns} {} {} {} {:.0} {:.0}", c3[0], c3[1], c3[2], ms[0], ms[1]);
    } }); });
}
