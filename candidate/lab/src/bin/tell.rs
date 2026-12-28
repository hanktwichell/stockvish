//! `tell NET PEOPLE TEAMS OUT GAMES THREADS SEED STEPS SPEC...`: how fast do a game's moves show what kind of opponent sits there? No strength: only chances are kept.
//! Side 0 watches and plays: Salamence's search with NET, STEPS steps, likeliest move, leaning on nobody; PEOPLE (the network that copies ladder players) is only asked. Side 1 is SPEC (`mg:NET:...` or `sal:NET:...`). Both given random fours, open sheets, everything seen.
//! Every whole turn on which side 1 had a choice gives a line: SPEC's number, game, how manieth such turn, the watcher's win chance, choices on its menu, then ln of the chance of the move that came for four kinds of player, each making a tenth of its moves anyhow:
//! E an engine that plays its likeliest move (the squares of the shares the search gives them), M one that draws from those shares, P the copy of people, S our network's first guess drawn; then 1 if the move was the likeliest of the search. Read by `tell.py`. Resumable by game.
use lab::*;
use salamence::{net::Store, preview::start, player::Sal, search::{take, Search}};
use std::{io::Write, sync::{atomic::{AtomicUsize, Ordering}, Mutex}};
use vgc::{rng::{Rng, Xoshiro}, search::player::{random_preview, Player}, sim::Ctx, state::*};

fn make(s: &str, seed: u64) -> Box<dyn Player> { if s.starts_with("mg:") { Box::new(metagross::player::Mg::new(s, seed)) } else { salamence::player::from_spec(s, seed) } }
fn main() {
    let a: Vec<String> = std::env::args().collect(); let u = |i: usize| a[i].parse::<usize>().unwrap(); let teams = read_teams(&a[3]); let (games, threads, seed) = (u(5), u(6), u(7) as u64); let specs = &a[9..];
    let done: std::collections::HashSet<(usize, usize)> = std::fs::read_to_string(&a[4]).unwrap_or_default().lines().filter_map(|l| { let mut x = l.split(' '); Some((x.next()?.parse().ok()?, x.next()?.parse().ok()?)) }).collect();
    let out = Mutex::new(std::fs::OpenOptions::new().create(true).append(true).open(&a[4]).unwrap()); let next = AtomicUsize::new(0);
    std::thread::scope(|sc| for _ in 0..threads { let (a, teams, out, next, done) = (&a, &teams, &out, &next, &done); sc.spawn(move || {
        let mut w = Sal::new(&format!("sal:{}:steps={}:people={}:ph=0:pe=0:ps=0", a[1], a[8], a[2]), 0);
        loop {
            let i = next.fetch_add(1, Ordering::SeqCst); if i >= games * specs.len() { break; } let (g, k) = (i / specs.len(), i % specs.len()); if done.contains(&(k, g)) { continue; }
            // the same teams, fours and dice for every SPEC
            let mut r = Xoshiro::new(seed.wrapping_mul(1_000_003).wrapping_add(g as u64)); let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
            let c = [random_preview(teams[x].1.len(), &mut r), random_preview(teams[y].1.len(), &mut r)]; let mut b = start(&Battle::new([&teams[x].1, &teams[y].1]), c, r.next_u64());
            let mut p = make(&specs[k], r.next_u64()); let mut gr = Xoshiro::new(r.next_u64()); let (mut n, mut s) = (0, String::new()); let mut k2 = 0;
            while !b.ended && k2 < 200 {
                k2 += 1; let l = [0, 1].map(|s| b.legal_choices(s, false)); let theirs = if l[1].len() == 1 { l[1][0] } else { p.choose(&b, 1) };
                let whole = b.request == RequestKind::Move && l[1].len() > 1;
                let ours = if l[0].len() == 1 && !whole { l[0][0] } else {
                    if w.st.full() { w.st = Store::new() }
                    let mut z = Search::new(w.net, &mut w.st, w.p.clone(), r.next_u64()); let (net, st) = w.people.as_mut().unwrap(); z.people = Some((*net, st)); let f = z.run(&[(1.0, b)], 0, None);
                    if whole {
                        let (t, y) = (&f.types[0], &f.theirs[0]); let m = y.len() as f32; let q2: f32 = y.iter().map(|x| x.1 * x.1).sum(); let at = y.iter().position(|x| x.0 == theirs);
                        let ln = |q: f32| (0.9 * q + 0.1 / l[1].len() as f32).ln(); let top = y.iter().max_by(|a, b| a.1.total_cmp(&b.1)).unwrap().0 == theirs;
                        let v = at.map_or([0.0; 4], |j| [y[j].1 * y[j].1 / q2, y[j].1, t[j].1[0], t[j].1[2]]);
                        s.push_str(&format!("{k} {g} {n} {:.3} {m} {:.4} {:.4} {:.4} {:.4} {}\n", f.value, ln(v[0]), ln(v[1]), ln(v[2]), ln(v[3]), top as u8)); n += 1;
                    }
                    if l[0].len() == 1 { l[0][0] } else { take(&f.mix, 1.0, &mut r) }
                };
                b.choose(&mut Ctx::new(&mut gr), [ours, theirs]);
            }
            out.lock().unwrap().write_all(s.as_bytes()).unwrap();
        }
    }); });
}
