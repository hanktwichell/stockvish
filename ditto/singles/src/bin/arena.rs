//! `arena A B PAIRS THREADS SEED`: two players with both teams open, in pairs with the teams swapped.
//! Players: `rand`, `mcts[:iters=N][:c=EXPLORE][:ms=N]`.
use pikapro::*;
use singles::{search::*, *};
use std::sync::{atomic::{AtomicUsize, Ordering}, Mutex};
fn choose(spec: &str, b: &Battle, s: SideId, r: &mut BattleRng) -> Choice {
    let l = *b.legal_actions(s); if spec == "rand" || l.slot(0).len() == 1 { return l.sample(r); }
    let mut p = Params::default();
    for kv in spec.split(':').skip(1) { let (k, v) = kv.split_once('=').expect("key=value"); match k { "iters" => p.iters = v.parse().unwrap(), "c" => p.explore = v.parse().unwrap(), "ms" => { p.time = std::time::Duration::from_millis(v.parse().unwrap()); p.iters = usize::MAX }, _ => panic!("{kv}") } }
    Choice::single(run(&[(1.0, b.clone())], s, &p, &mut |b| eval::value(b), r.next_u32() as u64).mix[0].0)
}
fn main() {
    let a: Vec<String> = std::env::args().collect(); let (pairs, th, seed): (usize, usize, u64) = (a[3].parse().unwrap(), a[4].parse().unwrap(), a[5].parse().unwrap());
    let next = AtomicUsize::new(0); let out = Mutex::new((vec![], 0u64, 0u64)); let t0 = std::time::Instant::now();
    std::thread::scope(|sc| for _ in 0..th { sc.spawn(|| loop {
        let g = next.fetch_add(1, Ordering::Relaxed); if g >= pairs { break; }
        let z = mix(seed ^ (g as u64) << 16); let mut w = 0.0; let (mut turns, mut n) = (0, 0);
        for k in 0..2 {
            let mut b = battle(mix(z), mix(z + 1), z + 2 + k); let mut r = BattleRng::new(Seed::fast(z + 9 + k));
            while !b.is_over() { let c: Vec<_> = SideId::BOTH.into_iter().filter(|s| !b.legal_actions(*s).is_waiting()).map(|s| (s, choose(if (s == SideId::P1) == (k == 0) { &a[1] } else { &a[2] }, &b, s, &mut r))).collect(); n += 1; for (s, c) in c { b.submit(s, c).unwrap(); } }
            w += match b.result().unwrap().winner { Some(s) => ((s == SideId::P1) == (k == 0)) as u8 as f64, None => 0.5 }; turns += b.turn() as u64;
        }
        let mut o = out.lock().unwrap(); o.0.push(w / 2.0); o.1 += turns; o.2 += n;
    }); });
    let (v, t, n) = out.into_inner().unwrap(); let k = v.len() as f64; let m = v.iter().sum::<f64>() / k; let sd = (v.iter().map(|x| (x - m).powi(2)).sum::<f64>() / (k - 1.0).max(1.0)).sqrt();
    println!("{} vs {}: {:.1}% ± {:.1} over {} games, {:.1} turns, {:.1} ms a decision of both", a[1], a[2], 100.0 * m, 196.0 * sd / k.sqrt(), 2 * v.len(), t as f64 / k / 2.0, t0.elapsed().as_secs_f64() * 1e3 * th as f64 / n as f64);
}
