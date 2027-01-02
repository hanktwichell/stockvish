//! `room SECONDS THREADS SEED EACH TIMES PLAY SPEC`: how wrong is a player about its *choices*, measured by whole games between searching players with hidden sets? Games of PLAY against itself; at one choice in EACH
//! (between turns) SPEC chooses, and its first choice and the next ones (up to TOP in all, 2% of the lines or more each) are played out 2 x TIMES times: the foe's sets as the chooser may guess them, the foe's reply by PLAY,
//! who knows its own set and what it saw, and the rest of the game by PLAY for both. Guess, reply and luck's seed are shared by the choices, and no guess by the two halves.
//! How far the two halves agree beyond SPEC's own figures is what SPEC does not know and a better judge could (`train/room.py`): luck and what nobody can know drop out.
//! A line: game, turn, choices played; for each SPEC's share and win chance, wins in the first and in the second half. With TRUE=1, a check: the foe's true sets, the first choice only, and as second "choice" the same from the game itself, not rebuilt.
//! The chooser reads the foe's turns as SPEC says (`read=`, `again=`), those who play on do not.
use pikapro::*;
use singles::{game::*, guess, guess::Guess, played::*, player::*, search::key, *};
use std::sync::{atomic::{AtomicU64, Ordering::Relaxed}, Mutex};
const TOP: usize = 3;
fn main() {
    let a: Vec<String> = std::env::args().collect(); let n = |i: usize| a[i].parse::<u64>().unwrap(); let (most, th, seed, each, times) = (n(1), n(2), n(3), n(4), n(5) as usize); let play = Player::new(&a[6]); let spec = Player::new(&a[7]); let check = std::env::var("TRUE").is_ok();
    guess::pool(); let t0 = std::time::Instant::now(); let next = AtomicU64::new(0); let bad = AtomicU64::new(0); let out = Mutex::new(());
    std::thread::scope(|sc| for _ in 0..th { sc.spawn(|| { let base = battle(1, 2, 3); while t0.elapsed().as_secs() < most {
        let g = next.fetch_add(1, Relaxed); let z = mix(seed ^ g << 16); let mut x = Game::new(mix(z), mix(z + 1), z + 2); if x.sets.iter().any(|s| hides(s)) { continue } let mut turn = 0u64; let mut kn = x.known.clone();
        while !x.b.is_over() { turn += 1; for s in SideId::BOTH { if x.asked(s) { spec.read(&mut kn[s.index()], &base, mix(z ^ turn << 8 ^ 0x4e ^ s.index() as u64)) } }
            for me in SideId::BOTH { let y = mix(z ^ turn << 8 ^ me.index() as u64); if !x.asked(me) || !x.asked(me.foe()) || x.b.legal_actions(me).slot(0).len() < 2 || !matches!(x.known[me.index()].own.request, pikapro_view::OwnRequest::Move) || mix(y ^ 0x5a) % each != 0 || t0.elapsed().as_secs() >= most { continue }
                let k = &kn[me.index()]; let f = spec.think(k, &|| x.truth(me), &x.b, &base, mix(y ^ 7)); let mut acts: Vec<_> = f.mix.iter().enumerate().filter(|(i, m)| *i == 0 || m.1 >= 0.02).map(|(_, m)| (m.0, key(&x.b, me, m.0), m.1, m.2)).collect(); acts.truncate(if check { 1 } else { TOP });
                let mut won = vec![[0f32; 2]; acts.len() + check as usize]; let g0 = Guess::new(k); let mut r = BattleRng::new(Seed::fast(mix(y ^ 0x33))); let mut ok = true;
                if acts.len() > 1 || check { for t in 0..2 * times {
                    let sets = if check { x.truth(me) } else { let mut s = g0.draw(k, &mut r); while hides(&s) { s = g0.draw(k, &mut r) } s }; let luck = mix(y ^ (t as u64 + 1) << 32); let half = (t >= times) as usize;
                    let got = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
                        let w = rebuilt(&x, me, &sets, &base, luck); let foe = me.foe(); let reply = play.choose(&w.known[foe.index()], &|| w.truth(foe), &w.b, &base, mix(luck ^ 5)); let m = *w.b.legal_actions(me);
                        let mut v: Vec<f32> = acts.iter().map(|(_, ky, ..)| { let c = *m.slot(0).iter().find(|a| key(&w.b, me, **a) == *ky)?; let mut q = w.clone(); q.b = w.b.fork(Seed::fast(mix(luck ^ 9))); let mut c2 = [None; 2]; c2[me.index()] = Some(Choice::single(c)); c2[foe.index()] = Some(reply); q.play(c2); Some(end(&play, q, me, &base, mix(luck ^ 11))) }).collect::<Option<_>>()?;
                        if check { let reply = play.choose(&x.known[foe.index()], &|| x.truth(foe), &x.b, &base, mix(luck ^ 5)); let mut q = x.clone(); q.b = x.b.fork(Seed::fast(mix(luck ^ 9))); let mut c2 = [None; 2]; c2[me.index()] = Some(Choice::single(acts[0].0)); c2[foe.index()] = Some(reply); q.play(c2); v.push(end(&play, q, me, &base, mix(luck ^ 11))) }
                        Some(v)
                    })).ok().flatten();
                    let Some(v) = got else { ok = false; break }; for (w, v) in won.iter_mut().zip(v) { w[half] += v }
                } }
                if !ok { bad.fetch_add(1, Relaxed); continue }
                if check { acts.push(acts[0]) } let mut o = format!("{g} {turn} {}", acts.len()); for (a, w) in acts.iter().zip(&won) { o += &format!(" {:.4} {:.4} {} {}", a.2, a.3, w[0], w[1]) } let _o = out.lock().unwrap(); println!("{o}");
            }
            let c = SideId::BOTH.map(|s| x.asked(s).then(|| play.choose(&x.known[s.index()], &|| x.truth(s), &x.b, &base, mix(z ^ turn << 8 ^ (s.index() as u64) << 4)))); for s in SideId::BOTH { if let Some(c) = c[s.index()] { x.b.submit(s, c).unwrap(); } } let e: Vec<BattleEvent> = x.b.drain_events().collect();
            for k in [&mut kn, &mut x.known] { for s in SideId::BOTH { let k = &mut k[s.index()]; for q in &e { k.event(q) } k.request(pikapro_view::OwnOverlay::from_battle(&x.b, s)); } }
        }
    } }); });
    eprintln!("{} choices broke off, {:.0} s", bad.into_inner(), t0.elapsed().as_secs_f64())
}
