//! `quick OUT GAMES THREADS SEED NET EACH TIMES`: whole games by the policy alone, for what no short search sees. In each game (every choice drawn from NET's policy, one in ten any choice) EACH of the positions are taken;
//! from each, TIMES games are played to the end with new luck, every choice drawn from the policy, all sets known. Records as `selfplay` writes them, without choices; win chance and result are both the mean of the TIMES results.
use pikapro::*;
use singles::{feat::*, net::Net, *};
use std::io::Write;
use std::sync::{atomic::{AtomicUsize, Ordering}, Mutex};
/// One step: every side asked draws from the policy, or one time in `any` (0: never) takes any choice.
fn step(b: &mut Battle, net: &Net, r: &mut BattleRng, any: u32) {
    let need = SideId::BOTH.iter().any(|s| { let g = *b.legal_actions(*s); !g.is_waiting() && g.slot(0).len() > 1 }); let l = need.then(|| net.look(&feat(b)));
    let c = SideId::BOTH.map(|s| { let g = *b.legal_actions(s); if g.is_waiting() { return None } let o = g.slot(0); if o.len() == 1 { return Some(o[0]) } if any > 0 && r.random(any) == 0 { return Some(o[r.random(o.len() as u32) as usize]) }
        let q = net.policy(l.as_ref().unwrap(), b, s, o); let mut u = r.random(1 << 24) as f32 / (1 << 24) as f32; let mut j = 0; while j + 1 < o.len() && u >= q[j] { u -= q[j]; j += 1 } Some(o[j]) });
    for s in SideId::BOTH { if let Some(a) = c[s.index()] { b.submit(s, Choice::single(a)).unwrap(); } }
}
fn main() {
    let a: Vec<String> = std::env::args().collect(); let n = |i: usize| a[i].parse::<usize>().unwrap(); let (games, th, seed, each, times) = (n(2), n(3), n(4) as u64, n(6), n(7) as u64); let net = Net::read(&a[5]).unwrap();
    let next = AtomicUsize::new(0); let out = Mutex::new((std::io::BufWriter::new(std::fs::File::create(&a[1]).unwrap()), 0usize, 0usize)); let t0 = std::time::Instant::now();
    std::thread::scope(|sc| for _ in 0..th { sc.spawn(|| loop {
        let g = next.fetch_add(1, Ordering::Relaxed); if g >= games { break; } let z = mix(seed << 40 ^ g as u64); let mut r = BattleRng::new(Seed::fast(mix(z + 3))); let mut b = battle(mix(z), mix(z + 1), mix(z + 2)); let mut all = vec![]; let mut played = 0;
        while !b.is_over() { if SideId::BOTH.iter().any(|s| { let g = *b.legal_actions(*s); !g.is_waiting() && g.slot(0).len() > 1 }) { all.push(b.fork(Seed::fast(mix(z ^ (all.len() as u64) << 8 ^ 7)))) } step(&mut b, &net, &mut r, 10); }
        let mut buf = vec![]; for k in 0..each.min(all.len()) { let j = r.random((all.len() - k) as u32) as usize; let x = all.swap_remove(j); let mut w = 0f32;
            for t in 0..times { let mut y = x.fork(Seed::fast(mix(z ^ (t + 1) << 20 ^ (k as u64) << 32))); while !y.is_over() { step(&mut y, &net, &mut r, 0) } played += 1; w += match y.result().unwrap().winner { Some(SideId::P1) => 1.0, Some(_) => 0.0, None => 0.5 } }
            let f = feat(&x); let raw = unsafe { std::slice::from_raw_parts(&f as *const Feat as *const u8, std::mem::size_of::<Feat>()) }; buf.extend_from_slice(raw); for _ in 0..26 { buf.extend(65535u16.to_le_bytes()) } buf.extend([0u8; 104]); for _ in 0..2 { buf.extend((w / times as f32).to_le_bytes()) } }
        let mut o = out.lock().unwrap(); o.1 += buf.len() / 1044; o.2 += played; o.0.write_all(&buf).unwrap();
    }); });
    let o = out.into_inner().unwrap(); println!("{games} games, {} positions, {} played on, {:.0} s", o.1, o.2, t0.elapsed().as_secs_f64());
}
