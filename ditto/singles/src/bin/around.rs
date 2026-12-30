//! `around OUT GAMES THREADS SEED PLAY NET LINES WALKS`: positions round about those of games, each with the win chance a short search gives it, for the network's judgement to learn.
//! PLAY plays itself with hidden sets. From every position of a game WALKS short walks go off, one to four turns with new luck, each side drawing its choice from NET's policy or, one time in four,
//! any choice: much as the search's own lines do, and it is in those that the network is asked. The position and each walk's end get a search of LINES lines with NET, the sets known.
//! Records as `selfplay` writes them, without choices; win chance and result are both the search's figure.
use pikapro::*;
use singles::{feat::*, game::*, guess, net::Net, player::*, search::*, *};
use std::io::Write;
use std::sync::{atomic::{AtomicUsize, Ordering}, Mutex};
fn main() {
    let a: Vec<String> = std::env::args().collect(); let n = |i: usize| a[i].parse::<usize>().unwrap(); let (games, th, seed, lines, walks) = (n(2), n(3), n(4) as u64, n(7), n(8)); let pl = Player::new(&a[5]); let net = Net::read(&a[6]).unwrap(); guess::pool();
    let p = Params { iters: lines, steer: 0.25, ..Params::default() }; let next = AtomicUsize::new(0); let out = Mutex::new((std::io::BufWriter::new(std::fs::File::create(&a[1]).unwrap()), 0usize)); let t0 = std::time::Instant::now();
    std::thread::scope(|sc| for _ in 0..th { sc.spawn(|| { let base = battle(1, 2, 3); loop {
        let g = next.fetch_add(1, Ordering::Relaxed); if g >= games { break; } let z = mix(seed ^ (g as u64) << 16);
        let mut x = Game::new(mix(z), mix(z + 1), z + 2); let mut r = BattleRng::new(Seed::fast(z + 3)); let mut rows: Vec<(Feat, f32)> = vec![]; let mut step = 0u64;
        while !x.b.is_over() {
            step += 1;
            for w in 0..=walks as u64 {
                let y = mix(z ^ step << 24 ^ w << 8 ^ 0xa0); let mut b = x.b.fork(Seed::fast(y)); let mut far = 0; if w > 0 { far = 1; while far < 4 && r.random(2) == 0 { far += 1 } }
                for _ in 0..far { if b.is_over() { break }
                    let l = net.look(&feat(&b)); let c = SideId::BOTH.map(|s| { let g = *b.legal_actions(s); if g.is_waiting() { return None } let o = g.slot(0); if r.random(4) == 0 { return Some(o[r.random(o.len() as u32) as usize]) }
                        let q = net.policy(&l, &b, s, o); let mut u = r.random(1 << 24) as f32 / (1 << 24) as f32; let mut j = 0; while j + 1 < o.len() && u >= q[j] { u -= q[j]; j += 1 } Some(o[j]) });
                    for s in SideId::BOTH { if let Some(a) = c[s.index()] { b.submit(s, Choice::single(a)).unwrap(); } } }
                if b.is_over() { continue }
                let me = if b.legal_actions(SideId::P1).is_waiting() { SideId::P2 } else { SideId::P1 }; let f = feat(&b); let v = run(&[(1.0, b)], me, &p, Some(&net), None, y ^ 5).value; rows.push((f, if me == SideId::P1 { v } else { 1.0 - v }));
            }
            let c = SideId::BOTH.map(|s| x.asked(s).then(|| { let l = *x.b.legal_actions(s); if r.random(20) == 0 { return l.sample(&mut r) } pl.choose(&x.known[s.index()], &|| x.truth(s), &x.b, &base, mix(z ^ step << 8 ^ s.index() as u64)) })); x.play(c);
        }
        let mut buf = vec![]; for (f, v) in &rows { let raw = unsafe { std::slice::from_raw_parts(f as *const Feat as *const u8, std::mem::size_of::<Feat>()) }; buf.extend_from_slice(raw); for _ in 0..26 { buf.extend(65535u16.to_le_bytes()) } buf.extend([0u8; 104]); for _ in 0..2 { buf.extend(v.to_le_bytes()) } }
        let mut o = out.lock().unwrap(); o.0.write_all(&buf).unwrap(); o.1 += rows.len();
    } }); });
    let o = out.into_inner().unwrap(); println!("{games} games, {} positions, {:.0} s", o.1, t0.elapsed().as_secs_f64());
}
