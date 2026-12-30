//! `truth SECONDS THREADS SEED TIMES OUT PLAY SPEC...`: how far from the true win chance are the figures for a position? Games of PLAY against itself; from one position of each game
//! (any turn both sides choose, each as likely) it is played on TIMES more, with new luck. The results are independent of each other given the position, so for a figure p the mean of
//! (r1 - p)(r2 - p) over pairs of results is its squared distance from the truth, luck taken out. A line for each: game, turn, turns, each SPEC's figure for side 0
//! With several PLAY (commas between) each plays every position on TIMES more, one after the other: how far apart the true win chances of two ways to play are (`truth_two.py`).
//! (its network's own, then its search's, the sets known: give `open=1`), then the results. OUT gets the positions as `selfplay` writes them, the mean result last. `train/scripts/truth.py` adds up.
use pikapro::*;
use singles::{feat::*, game::*, guess, player::*, *};
use std::io::Write;
use std::sync::{atomic::{AtomicU64, Ordering}, Mutex};
fn main() {
    let a: Vec<String> = std::env::args().collect(); let n = |i: usize| a[i].parse::<u64>().unwrap(); let (most, th, seed, times) = (n(1), n(2), n(3), n(4)); let pls: Vec<Player> = a[6].split(',').map(Player::new).collect(); let ps: Vec<Player> = a[7..].iter().map(|s| Player::new(s)).collect();
    guess::pool(); let t0 = std::time::Instant::now(); let next = AtomicU64::new(0); let out = Mutex::new(std::io::BufWriter::new(std::fs::File::create(&a[5]).unwrap()));
    std::thread::scope(|sc| for _ in 0..th { sc.spawn(|| { let base = battle(1, 2, 3);
        let end = |pl: &Player, mut x: Game, z: u64, keep: &mut Vec<Game>| { let mut step = 0u64; loop {
            if x.b.is_over() { return match x.b.result().unwrap().winner { Some(SideId::P1) => 1f32, Some(_) => 0.0, None => 0.5 } } step += 1;
            if SideId::BOTH.iter().all(|s| x.asked(*s) && x.b.legal_actions(*s).slot(0).len() > 1) && z & 1 == 1 { keep.push(x.clone()) }
            let c = SideId::BOTH.map(|s| x.asked(s).then(|| pl.choose(&x.known[s.index()], &|| x.truth(s), &x.b, &base, mix(z ^ step << 8 ^ (s.index() as u64) << 4)))); x.play(c)
        } };
        while t0.elapsed().as_secs() < most {
            let g = next.fetch_add(1, Ordering::Relaxed); let z = mix(seed ^ g << 16); let mut keep = vec![]; let first = end(&pls[0], Game::new(mix(z), mix(z + 1), z + 2), z | 1, &mut keep); if keep.is_empty() { continue }
            let i = (mix(z ^ 0x77) % keep.len() as u64) as usize; let x = &keep[i]; let mut l = format!("{g} {i} {}", keep.len());
            for p in &ps { let f = p.think(&x.known[0], &|| x.truth(SideId::P1), &x.b, &base, mix(z ^ 0x99)); l += &format!(" {:.4} {:.4}", p.net.as_ref().unwrap().look(&feat(&x.b)).value, f.value) }
            let mut rs = vec![first]; for (i, pl) in pls.iter().enumerate() { for t in (0..times).map(|t| t + i as u64 * times) { let y = mix(z ^ (t + 1) << 40) & !1; let mut w = x.clone(); w.b = x.b.fork(Seed::fast(mix(y ^ 0x31))); rs.push(end(pl, w, y, &mut vec![])) } }
            for r in &rs { l += &format!(" {r}") }
            let f = feat(&x.b); let raw = unsafe { std::slice::from_raw_parts(&f as *const Feat as *const u8, std::mem::size_of::<Feat>()) };
            let mut o = out.lock().unwrap(); println!("{l}"); o.write_all(raw).unwrap(); for _ in 0..26 { o.write_all(&65535u16.to_le_bytes()).unwrap() } o.write_all(&[0u8; 104]).unwrap(); let m = rs.iter().sum::<f32>() / rs.len() as f32; o.write_all(&m.to_le_bytes()).unwrap(); o.write_all(&m.to_le_bytes()).unwrap();
        }
    }); });
}
