//! `deeds SECONDS THREADS SEED EACH TIMES NET PLAY SPEC...`: what do players' choices bring, by whole games and not by a search's own figures? Games of PLAY against itself; at one choice in EACH (between turns, more than
//! one on offer) every choice on offer is played out 2 x TIMES times: the foe's sets as the side to choose may guess them, the foe's move of this turn drawn from NET's policy (it knows its set), the rest of the game by the policy for both.
//! With FORCED=1 only choices the foe has no part in (who comes in after a faint). Guess, foe's move and luck's seed are the same for all choices, so differences between them are sharper than the figures. A line for each: game, step, choices on offer; each SPEC's choice (its number);
//! Only choices the policy gives 3% or more, or that a SPEC took, are played out (the others: -1). Then for each choice: the policy's share, the first SPEC's share and win chance, wins in the first and in the second TIMES games. `train/scripts/deeds.py` adds up.
use pikapro::*;
use singles::{feat::feat, game::*, guess, net::Net, player::*, search::key, *};
use std::sync::{atomic::{AtomicU64, Ordering}, Mutex};
fn draw(q: &[f32], r: &mut BattleRng) -> usize { let mut u = r.random(1 << 24) as f32 / (1 << 24) as f32; let mut j = 0; while j + 1 < q.len() && u >= q[j] { u -= q[j]; j += 1 } j }
/// Every side asked draws from the policy.
fn step(b: &mut Battle, net: &Net, r: &mut BattleRng) {
    let need = SideId::BOTH.iter().any(|s| { let g = *b.legal_actions(*s); !g.is_waiting() && g.slot(0).len() > 1 }); let l = need.then(|| net.look(&feat(b)));
    let c = SideId::BOTH.map(|s| { let g = *b.legal_actions(s); if g.is_waiting() { return None } let o = g.slot(0); Some(if o.len() == 1 { o[0] } else { o[draw(&net.policy(l.as_ref().unwrap(), b, s, o), r)] }) });
    for s in SideId::BOTH { if let Some(a) = c[s.index()] { b.submit(s, Choice::single(a)).unwrap(); } }
}
fn main() {
    let a: Vec<String> = std::env::args().collect(); let n = |i: usize| a[i].parse::<u64>().unwrap(); let (most, th, seed, each, times) = (n(1), n(2), n(3), n(4), n(5) as usize); let net = Net::read(&a[6]).unwrap(); let play = Player::new(&a[7]); let ps: Vec<Player> = a[8..].iter().map(|s| Player::new(s)).collect();
    let forced = std::env::var("FORCED").is_ok(); guess::pool(); let t0 = std::time::Instant::now(); let next = AtomicU64::new(0); let out = Mutex::new(()); let mut guesser = play.clone(); guesser.worlds = 2 * times; guesser.open = false;
    std::thread::scope(|sc| for _ in 0..th { sc.spawn(|| { let base = battle(1, 2, 3); while t0.elapsed().as_secs() < most {
        let g = next.fetch_add(1, Ordering::Relaxed); let z = mix(seed ^ g << 16); let mut x = Game::new(mix(z), mix(z + 1), z + 2); let mut turn = 0u64;
        while !x.b.is_over() { turn += 1;
            for me in SideId::BOTH { let y = mix(z ^ turn << 8 ^ me.index() as u64); if !x.asked(me) || x.asked(me.foe()) == forced || x.b.legal_actions(me).slot(0).len() < 2 || mix(y ^ 0x5a) % each != 0 || t0.elapsed().as_secs() >= most { continue }
                let k = &x.known[me.index()]; let truth = || x.truth(me); let found: Vec<_> = ps.iter().enumerate().map(|(i, p)| p.think(k, &truth, &x.b, &base, mix(y ^ (i as u64 + 2) << 7))).collect();
                let l = *x.b.legal_actions(me); let acts: Vec<(SlotAction, u32)> = l.slot(0).iter().map(|a| (*a, key(&x.b, me, *a))).collect(); let mut won = vec![[0f32; 2]; acts.len()]; let mut pol = vec![0f32; acts.len()]; let mut r = BattleRng::new(Seed::fast(mix(y ^ 0xdeed)));
                let ws = guesser.worlds(k, &truth, &base, mix(y ^ 0x33)); let mut worth = vec![0f32; acts.len()];
                for (_, w) in &ws { let look = net.look(&feat(w)); let m = *w.legal_actions(me); for (a, q) in m.slot(0).iter().zip(net.policy(&look, w, me, m.slot(0))) { let ky = key(w, me, *a); if let Some(i) = acts.iter().position(|a| a.1 == ky) { pol[i] += q / ws.len() as f32 } } }
                for (i, a) in acts.iter().enumerate() { worth[i] = if pol[i] >= 0.03 || found.iter().any(|f| f.mix[0].0 == a.0) { 1.0 } else { won[i] = [-1.0; 2]; 0.0 } }
                for (t, (_, w)) in ws.iter().enumerate() {
                    let look = net.look(&feat(w)); for s in SideId::BOTH { if w.legal_actions(s).is_waiting() { eprintln!("a world that waits") } }
                    let f = *w.legal_actions(me.foe()); let reply = (!f.is_waiting()).then(|| f.slot(0)[draw(&net.policy(&look, w, me.foe(), f.slot(0)), &mut r)]);
                    let m = *w.legal_actions(me); let luck = mix(y ^ (t as u64 + 1) << 32);
                    for (i, (_, ky)) in acts.iter().enumerate() { if worth[i] == 0.0 { continue } let Some(j) = m.slot(0).iter().position(|a| key(w, me, *a) == *ky) else { eprintln!("a choice this world does not offer"); continue };
                        let mut b = w.fork(Seed::fast(luck)); let mut v = BattleRng::new(Seed::fast(mix(luck + 1))); b.submit(me, Choice::single(m.slot(0)[j])).unwrap(); if let Some(c) = reply { b.submit(me.foe(), Choice::single(c)).unwrap(); }
                        while !b.is_over() { step(&mut b, &net, &mut v) }
                        let half = (t >= times) as usize; won[i][half] += match b.result().unwrap().winner { Some(s) => if s == me { 1.0f32 } else { 0.0 }, None => 0.5 } }
                }
                let mut o = format!("{g} {turn} {}", acts.len()); for f in &found { o += &format!(" {}", acts.iter().position(|a| a.0 == f.mix[0].0).map_or(-1, |i| i as i32)) }
                for (i, a) in acts.iter().enumerate() { let m = found[0].mix.iter().find(|m| m.0 == a.0); o += &format!(" {:.4} {:.4} {:.4} {} {}", pol[i], m.map_or(0.0, |m| m.1), m.map_or(0.0, |m| m.2), won[i][0], won[i][1]) }
                let _o = out.lock().unwrap(); println!("{o}");
            }
            let c = SideId::BOTH.map(|s| x.asked(s).then(|| play.choose(&x.known[s.index()], &|| x.truth(s), &x.b, &base, mix(z ^ turn << 8 ^ (s.index() as u64) << 4)))); x.play(c)
        }
    } }); });
}
