//! `why2 SECONDS THREADS SEED EACH TIMES PLAY SPEC`: where does the gain of played-out choices (`played::choose`) go? Games of PLAY against itself; at one choice in EACH both choose, and where they differ, both choices are played on
//! under three conditions, PLAY replying and playing on in each: a) the foe's sets guessed (as the chooser believed); r) the true sets, in a game rebuilt as for a guess; b) the true game. The chooser reads the foe's turns as SPEC says
//! (`read=`, `again=`), those who play on do not. Luck and reply are shared by the two choices. A line: game, turn, 1 if they differ, then for each condition the points of the played-out choice and of SPEC's first.
use pikapro::*;
use singles::{game::*, guess, guess::Guess, played::*, player::*, search::key, *};
use std::sync::{atomic::{AtomicU64, Ordering::Relaxed}, Mutex};
fn main() {
    let a: Vec<String> = std::env::args().collect(); let n = |i: usize| a[i].parse::<u64>().unwrap(); let (most, th, seed, each, times) = (n(1), n(2), n(3), n(4), n(5) as usize); let play = Player::new(&a[6]); let spec = Player::new(&a[7]);
    guess::pool(); let t0 = std::time::Instant::now(); let next = AtomicU64::new(0); let bad = AtomicU64::new(0); let out = Mutex::new(());
    std::thread::scope(|sc| for _ in 0..th { sc.spawn(|| { let base = battle(1, 2, 3); while t0.elapsed().as_secs() < most {
        let g = next.fetch_add(1, Relaxed); let z = mix(seed ^ g << 16); let mut x = Game::new(mix(z), mix(z + 1), z + 2); if x.sets.iter().any(|s| hides(s)) { continue } let mut turn = 0u64; let mut kn = x.known.clone();
        while !x.b.is_over() { turn += 1; for s in SideId::BOTH { if x.asked(s) { spec.read(&mut kn[s.index()], &base, mix(z ^ turn << 8 ^ 0x4e ^ s.index() as u64)) } }
            for me in SideId::BOTH { let y = mix(z ^ turn << 8 ^ me.index() as u64); if !x.asked(me) || !x.asked(me.foe()) || x.b.legal_actions(me).slot(0).len() < 2 || !matches!(x.known[me.index()].own.request, pikapro_view::OwnRequest::Move) || mix(y ^ 0x5a) % each != 0 || t0.elapsed().as_secs() >= most { continue }
                let mut xr = x.clone(); xr.known[me.index()] = kn[me.index()].clone(); let Some((c, first)) = choose(&spec, &play, times, 3, &xr, me, &base, mix(y ^ 7)) else { bad.fetch_add(1, Relaxed); continue }; let mut o = format!("{g} {turn} {}", (c != first) as u8);
                if c != first { let foe = me.foe(); let k = &kn[me.index()]; let g0 = Guess::new(k); let mut r = BattleRng::new(Seed::fast(mix(y ^ 0x77))); let l = *x.b.legal_actions(me); let ks = [c, first].map(|c| l.slot(0).iter().find(|a| Choice::single(**a) == c).map(|a| key(&x.b, me, *a)));
                    let mut won = [[0f32; 2]; 3]; let mut ok = true;
                    'all: for t in 0..times { let mut s = g0.draw(k, &mut r); while hides(&s) { s = g0.draw(k, &mut r) }
                        for (v, won) in won.iter_mut().enumerate() { let luck = mix(y ^ (t as u64 + 1) << 32 ^ (v as u64 + 1) << 24 ^ 0x99);
                            let got = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| { let w = match v { 0 => rebuilt(&x, me, &s, &base, luck), 1 => rebuilt(&x, me, &x.truth(me), &base, luck), _ => x.clone() };
                                let reply = play.choose(&w.known[foe.index()], &|| w.truth(foe), &w.b, &base, mix(luck ^ 5)); let m = *w.b.legal_actions(me);
                                let mut p = [0f32; 2]; for (p, ky) in p.iter_mut().zip(ks) { let c = *m.slot(0).iter().find(|a| Some(key(&w.b, me, **a)) == ky)?; let mut q = w.clone(); q.b = w.b.fork(Seed::fast(mix(luck ^ 9))); let mut c2 = [None; 2]; c2[me.index()] = Some(Choice::single(c)); c2[foe.index()] = Some(reply); q.play(c2); *p = end(&play, q, me, &base, mix(luck ^ 11)) } Some(p) })).ok().flatten();
                            let Some(p) = got else { ok = false; break 'all }; for i in 0..2 { won[i] += p[i] } } }
                    if !ok { bad.fetch_add(1, Relaxed); continue } for w in won { o += &format!(" {} {}", w[0], w[1]) } }
                let _o = out.lock().unwrap(); println!("{o}");
            }
            let c = SideId::BOTH.map(|s| x.asked(s).then(|| play.choose(&x.known[s.index()], &|| x.truth(s), &x.b, &base, mix(z ^ turn << 8 ^ (s.index() as u64) << 4)))); for s in SideId::BOTH { if let Some(c) = c[s.index()] { x.b.submit(s, c).unwrap(); } } let e: Vec<BattleEvent> = x.b.drain_events().collect();
            for k in [&mut kn, &mut x.known] { for s in SideId::BOTH { let k = &mut k[s.index()]; for q in &e { k.event(q) } k.request(pikapro_view::OwnOverlay::from_battle(&x.b, s)); } }
        }
    } }); });
    eprintln!("{} choices broke off, {:.0} s", bad.into_inner(), t0.elapsed().as_secs_f64())
}
