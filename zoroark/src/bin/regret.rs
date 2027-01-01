//! `regret SECONDS THREADS SEED EACH PLAY REF SPEC...`: how much win chance do players' choices give away, by a long search's figures? Games of PLAY
//! against itself; at one choice in EACH, REF searches, and each SPEC chooses. A line for each: the game, the choices on offer, REF's own win chance,
//! then for each SPEC: win chance given away, the share of REF's lines its choice had, milliseconds. `python train/scripts/regret.py` adds up.
//! Takes far fewer positions than matches take games to tell settings apart, but is only as right as REF. Nothing is read from earlier turns.
use pikapro::*;
use singles::{game::*, guess, player::*, *};
use std::sync::{atomic::{AtomicU64, Ordering}, Mutex};
fn main() {
    let a: Vec<String> = std::env::args().collect(); let n = |i: usize| a[i].parse::<u64>().unwrap(); let (most, th, seed, each) = (n(1), n(2), n(3), n(4)); let play = Player::new(&a[5]); let long = Player::new(&a[6]); let ps: Vec<Player> = a[7..].iter().map(|s| Player::new(s)).collect();
    guess::pool(); let t0 = std::time::Instant::now(); let next = AtomicU64::new(0); let out = Mutex::new(());
    std::thread::scope(|sc| for _ in 0..th { sc.spawn(|| { let base = battle(1, 2, 3); while t0.elapsed().as_secs() < most {
        let g = next.fetch_add(1, Ordering::Relaxed); let z = mix(seed ^ g << 16); let mut x = Game::new(mix(z), mix(z + 1), z + 2); let mut step = 0u64;
        while !x.b.is_over() { step += 1;
            for s in SideId::BOTH { let y = mix(z ^ step << 8 ^ s.index() as u64); if !x.asked(s) || x.b.legal_actions(s).slot(0).len() < 2 || mix(y ^ 0x5a) % each != 0 || t0.elapsed().as_secs() >= most { continue }
                let k = &x.known[s.index()]; let r = long.think(k, &|| x.truth(s), &x.b, &base, mix(y ^ 1)); let best = r.mix[0].2; let mut l = format!("{g} {} {:.4}", r.mix.len(), best);
                for (i, p) in ps.iter().enumerate() { let t = std::time::Instant::now(); let f = p.think(k, &|| x.truth(s), &x.b, &base, mix(y ^ (i as u64 + 2) << 7)); let ms = t.elapsed().as_secs_f64() * 1e3;
                    let c = r.mix.iter().find(|m| m.0 == f.mix[0].0); l += &format!(" {:.4} {:.4} {ms:.0}", c.map_or(f32::NAN, |c| best - c.2), c.map_or(0.0, |c| c.1)) }
                let _o = out.lock().unwrap(); println!("{l}");
            }
            let c = SideId::BOTH.map(|s| x.asked(s).then(|| play.choose(&x.known[s.index()], &|| x.truth(s), &x.b, &base, mix(z ^ step << 8 ^ (s.index() as u64) << 4)))); x.play(c)
        }
    } }); });
}
