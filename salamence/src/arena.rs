//! Two players in the simulator with open sheets, in pairs with the teams swapped: `arena A B PAIRS THREADS SEED TEAMS [PREVIEW]`.
//! PREVIEW `same`: both games of a pair start from the same four and leads, drawn at random (it tests the play alone).
use crate::search::HINT;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::Player;
use vgc::sim::{choice::TeamChoice, Ctx};
use vgc::state::*;
type Team = Vec<vgc::team::PokemonSet>;
fn play(p: [&mut dyn Player; 2], t: [&Team; 2], seed: u64, fixed: Option<[TeamChoice; 2]>, time: &mut [f64; 2], hint: [bool; 2]) -> (f32, u16) {
    let mut b = Battle::new([t[0], t[1]]);
    let mut g = Xoshiro::new(seed);
    let [a, c] = p;
    let picks = fixed.unwrap_or_else(|| [a.team_preview(&b, 0), c.team_preview(&b, 1)]);
    b.team_preview(&mut Ctx::new(&mut g), picks);
    let mut n = 0;
    while !b.ended && n < 400 {
        n += 1;
        let t0 = std::time::Instant::now(); let (x, t1, y) = if hint[1] { let x = a.choose(&b, 0); let t1 = std::time::Instant::now(); HINT.set(Some(x)); let y = c.choose(&b, 1); (x, t1, y) } else { let y = if hint[0] { let y = c.choose(&b, 1); HINT.set(Some(y)); Some(y) } else { None }; let x = a.choose(&b, 0); let t1 = std::time::Instant::now(); (x, t1, y.unwrap_or_else(|| c.choose(&b, 1))) }; HINT.set(None);
        time[0] += (t1 - t0).as_secs_f64(); time[1] += t1.elapsed().as_secs_f64();
        a.observe(&b, 0, y); c.observe(&b, 1, x);
        b.choose(&mut Ctx::new(&mut g), [x, y]);
    }
    (match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 }, b.turn)
}
/// `arena A B PAIRS THREADS SEED TEAMS [PREVIEW]` with `make` turning a spec into a player.
pub fn run(make: &(dyn Fn(&str, u64) -> Box<dyn Player> + Sync)) {
    let a: Vec<String> = std::env::args().collect();
    let (pairs, threads, seed): (usize, usize, u64) = (a[3].parse().unwrap(), a[4].parse().unwrap(), a[5].parse().unwrap());
    let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[6]).unwrap()).unwrap();
    let same = a.get(7).map_or(false, |x| x == "same");
    let hint = [a[1].contains("oracle"), a[2].contains("oracle")];
    let next = AtomicUsize::new(0); let out = Mutex::new((vec![], 0u64, [0f64; 2]));
    std::thread::scope(|s| for _ in 0..threads { s.spawn(|| loop {
        let g = next.fetch_add(1, Ordering::SeqCst); if g >= pairs { break; }
        let mut r = Xoshiro::new(seed.wrapping_mul(7919).wrapping_add(g as u64));
        let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
        let fixed = same.then(|| [x, y].map(|q| { let o = crate::preview::options(teams[q].1.len()); o[r.random(o.len() as u32) as usize] }));
        let mut sc = 0.0; let mut t = 0; let mut tm = [0f64; 2];
        for k in 0..2 {
            let mut p = make(&a[1], r.next_u64()); let mut q = make(&a[2], r.next_u64()); let gs = r.next_u64();
            // the second game: A gets the other team, and the other seat
            let mut z = [0f64; 2];
            let (w, n) = if k == 0 { play([p.as_mut(), q.as_mut()], [&teams[x].1, &teams[y].1], gs, fixed, &mut z, if k == 0 { hint } else { [hint[1], hint[0]] }) } else { let (w, n) = play([q.as_mut(), p.as_mut()], [&teams[x].1, &teams[y].1], gs, fixed, &mut z, if k == 0 { hint } else { [hint[1], hint[0]] }); z.swap(0, 1); (1.0 - w, n) };
            sc += w as f64; t += n as u64; tm[0] += z[0]; tm[1] += z[1];
        }
        let mut o = out.lock().unwrap(); o.0.push(sc / 2.0); o.1 += t; for i in 0..2 { o.2[i] += tm[i] }
    }); });
    let (v, t, tm) = out.into_inner().unwrap(); let n = v.len() as f64;
    let m = v.iter().sum::<f64>() / n; let sd = (v.iter().map(|x| (x - m).powi(2)).sum::<f64>() / (n - 1.0).max(1.0)).sqrt() / n.sqrt() * 1.96;
    println!("{} vs {}: {:.1}% ± {:.1} over {} games, {:.1} turns, {:.0}/{:.0} ms a turn", a[1], a[2], 100.0 * m, 100.0 * sd, 2 * v.len(), t as f64 / n / 2.0, tm[0] * 1e3 / t as f64, tm[1] * 1e3 / t as f64);
    let z = crate::search::SEEN.lock().unwrap();
    if z.0 > 0.0 { println!("   {} of their choices: mean log chance under person {:.2}, engine {:.2}, best play {:.2}, the running mix {:.2}; mean odds {:.2} {:.2} {:.2}", z.0, z.1[0] / z.0, z.1[1] / z.0, z.1[2] / z.0, z.2 / z.0, z.3[0] / z.0, z.3[1] / z.0, z.3[2] / z.0) }
}
