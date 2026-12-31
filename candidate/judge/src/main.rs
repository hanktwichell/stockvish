//! `judge OUT FROM TO THREADS SEED NET TEAMS QUICK N M SLOW K`: one game a line, games FROM to TO; games already in OUT are skipped. The rule is in `README.md`.
//! 1. Our search (NET, 1,822 steps, `OWN`) plays itself between two of TEAMS, even games with open sheets (the back two hidden), odd ones with closed sheets (30% of the sets known, as good as our real guesses).
//!    One whole turn of one seat is kept, drawn evenly among all with more than one legal choice.
//! 2. There its move and the two next best (by the win chance it gives them) are each played N quick games to the end (`QUICK` on both sides, everything seen), from worlds drawn from ITS guesses, against
//!    the reply its own search expects in that world. The three share worlds, replies and dice. After every quarter of N a move three standard errors behind the best is left alone; one move left: finished.
//! 3. Another move than ours has won most: both are played M NEW games from the true position at 100 steps, against replies of the real opponent: eight new searches from its own seat, with what it knows.
//! 4. In one of SLOW pairs of games (an open one and a closed one) also K games each at 1,822 steps.
//! A line: game, 0 open or 1 closed, seat, turn, turns to choose from in the game (both seats), worlds, then our move and the others as number:share:win chance:quick wins:quick games, `|`, the best one's place,
//! M, our wins, its wins, K, our wins, its wins (0 where not played), seconds, `;`.
use lab::*;
use salamence::{player::Sal, search::{take, Found, Search}};
use std::io::Write;
use std::sync::{atomic::{AtomicUsize, Ordering}, Mutex};
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::Player;
use vgc::sim::{choice::Choice, Ctx};
use vgc::state::*;

const OWN: &str = "steps=1822:floor=1:pfloor=1:pv=0:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5";
/// The search of one seat over its guesses, as `lab::sal::Sw` does it.
fn think(s: &mut Sal, w: &[(f32, Battle)], side: usize, turn: bool, seed: u64) -> Found {
    let mut p = s.p.clone(); p.types = s.belief.types(); if !turn { p.steps = p.steps.div_ceil(4) }
    let mut z = Search::new(s.net, &mut s.st, p, seed); if let Some((n, st)) = s.people.as_mut() { z.people = Some((*n, st)) }
    z.run(w, side, None)
}
fn guesses(g: &Guess, b: &Battle, foe: usize, k: &Known, r: &mut Xoshiro) -> Vec<(f32, Battle)> {
    use salamence::facts::key;
    let same = |a: &Battle, b: &Battle| (0..b.sides[foe].n as usize).all(|i| { let (x, y) = (&a.sides[foe].mons[i], &b.sides[foe].mons[i]); key(x) == key(y) && x.status_turns == y.status_turns });
    let mut w: Vec<(f32, Battle)> = vec![];
    for (p, x) in g.worlds(b, foe, k, 6, r) { match w.iter_mut().find(|y| same(&y.1, &x)) { Some(y) => y.0 += p, None => w.push((p, x)) } }
    w
}
/// From a turn's two choices to the end; what side `me` scored.
fn finish(p: &mut [Sal; 2], mut b: Battle, me: usize, mine: Choice, theirs: Choice, seed: u64) -> f64 {
    let mut d = Xoshiro::new(seed); let mut n = 0;
    b.choose(&mut Ctx::new(&mut d), if me == 0 { [mine, theirs] } else { [theirs, mine] });
    while !b.ended && n < 200 { n += 1; let c = [0, 1].map(|s| p[s].choose(&b, s)); b.choose(&mut Ctx::new(&mut d), c); }
    match b.winner { Some(w) => (w as usize == me) as u8 as f64, None => 0.5 }
}
fn draw<T>(v: &[(T, f32)], r: &mut Xoshiro) -> usize { let mut u = r.next_f64() as f32 * v.iter().map(|x| x.1).sum::<f32>(); for (i, x) in v.iter().enumerate() { u -= x.1; if u < 0.0 { return i } } v.len() - 1 }

struct Pick { b: Battle, w: Vec<(f32, Battle)>, me: usize, mine: Choice, f: Found, foes: Vec<Choice> }
fn main() {
    let a: Vec<String> = std::env::args().collect(); let u = |i: usize| a[i].parse::<usize>().unwrap();
    let (from, to, threads, seed, n, m, slow1, k2) = (u(2), u(3), u(4), u(5) as u64, u(9), u(10), u(11), u(12)); let net = &a[6]; let teams = read_teams(&a[7]); let quick = format!("sal:{net}:{}", a[8]);
    let pool = Pool::new(&read_teams(&std::env::var("POOL").unwrap()));
    let done: std::collections::HashSet<usize> = std::fs::read_to_string(&a[1]).unwrap_or_default().lines().filter(|l| l.ends_with(';')).map(|l| l.split(' ').next().unwrap().parse().unwrap()).collect();
    let out = Mutex::new(std::fs::OpenOptions::new().create(true).append(true).open(&a[1]).unwrap()); let next = AtomicUsize::new(from);
    std::thread::scope(|sc| for _ in 0..threads { sc.spawn(|| {
        let two = |s: &str| [0u64, 1].map(|x| Sal::new(s, x)); let mut fast = two(&quick); let mut mid = two(&format!("sal:{net}:steps=100")); let mut slow = two(&format!("sal:{net}:steps=1822"));
        // every game starts these players' dice anew, so that a line doesn't depend on what ran before it
        let fresh = |p: &mut [Sal; 2], s: u64| for (i, x) in p.iter_mut().enumerate() { *x.rng() = Xoshiro::new(s ^ (i as u64 + 1)) };
        loop {
            let g = next.fetch_add(1, Ordering::SeqCst); if g >= to { break; } if done.contains(&g) { continue; }
            let t0 = std::time::Instant::now(); let mut r = Xoshiro::new(seed.wrapping_mul(1_000_003).wrapping_add(g as u64)); let closed = g % 2 == 1;
            let t = [0, 1].map(|_| r.random(teams.len() as u32) as usize); let six = t.map(|x| &teams[x].1[..]);
            let own = format!("sal:{net}:{OWN}"); let mut p = [0, 1].map(|_| Sal::new(&own, r.next_u64()));
            let b0 = Battle::new([&teams[t[0]].1, &teams[t[1]].1]); let picks = [0, 1].map(|s| p[s].team_preview(&b0, s)); let mut b = metagross_start(&b0, picks, r.next_u64());
            let mut dice = Xoshiro::new(r.next_u64()); let mut lr = Xoshiro::new(r.next_u64()); let mut gr = Xoshiro::new(r.next_u64()); let mut sr = Xoshiro::new(r.next_u64()); let mut know = Known::start(&b);
            // gs[s]: what side 1-s guesses of side s
            let gs = [0, 1].map(|s| Guess::new(&pool, six[s], picks[s], Level { sets: if closed { 0.3 } else { 1.0 }, back: 0.0, n: 6 }, &mut lr));
            let (mut seen, mut kept, mut rounds) = (0u32, None::<Pick>, 0);
            while !b.ended && rounds < 300 {
                rounds += 1; let turn = b.request == RequestKind::Move; let mut c = [0, 1].map(|s| b.legal_choices(s, false)[0]); let mut had: [Option<(Vec<(f32, Battle)>, Found)>; 2] = [None, None];
                for s in 0..2 { if b.legal_choices(s, false).len() > 1 { let w = guesses(&gs[1 - s], &b, 1 - s, &know, &mut gr); let f = think(&mut p[s], &w, s, turn, r.next_u64()); c[s] = take(&f.mix, 1.0, &mut r); had[s] = Some((w, f)) } }
                if turn { for s in 0..2 { if let Some((w, f)) = &had[s] {
                    seen += 1; if sr.random(seen) != 0 { continue; }
                    let o = 1 - s; let foes = if b.legal_choices(o, false).len() == 1 { vec![c[o]] } else { (0..8).map(|_| { let w = guesses(&gs[s], &b, s, &know, &mut sr); let f = think(&mut p[o], &w, o, true, sr.next_u64()); take(&f.mix, 1.0, &mut sr) }).collect() };
                    let f = Found { mix: f.mix.clone(), theirs: f.theirs.clone(), each: f.each.clone(), types: vec![], game: vec![], games: vec![], ..*f };
                    kept = Some(Pick { b, w: w.clone(), me: s, mine: c[s], f, foes });
                } } }
                if turn { for s in 0..2 { if let Some((w, f)) = &had[s] { if !f.types.is_empty() { p[s].belief.saw(&w.iter().map(|x| x.0).zip(&f.types).collect::<Vec<_>>(), |x| *x == c[1 - s]) } } } }
                let was = b; b.choose(&mut Ctx::new(&mut dice), c); know.after(&was, &b);
            }
            let Some(q) = kept else { writeln!(out.lock().unwrap(), "{g} {} none ;", closed as u8).unwrap(); continue };
            let mut l: Vec<usize> = (0..q.f.mix.len()).collect(); l.sort_by(|&x, &y| (q.f.mix[y].0 == q.mine).cmp(&(q.f.mix[x].0 == q.mine)).then(q.f.each[y].total_cmp(&q.f.each[x]))); l.truncate(3);
            let mv: Vec<Choice> = l.iter().map(|&i| q.f.mix[i].0).collect(); let mut won = vec![0f64; mv.len()]; let mut played = vec![0usize; mv.len()]; let mut on = vec![true; mv.len()];
            let mut z = Xoshiro::new(seed.wrapping_mul(7_368_787).wrapping_add(g as u64)); fresh(&mut fast, z.next_u64());
            let t1 = t0.elapsed().as_secs_f64();
            let ws: Vec<((), f32)> = q.w.iter().map(|x| ((), x.0)).collect();
            for part in 0..4 {
                for _ in 0..n / 4 { let i = draw(&ws, &mut z); let j = draw(&q.f.theirs[i], &mut z); let s = z.next_u64(); for e in 0..mv.len() { if on[e] { won[e] += finish(&mut fast, q.w[i].1, q.me, mv[e], q.f.theirs[i][j].0, s); played[e] += 1 } } }
                let top = (0..mv.len()).filter(|&e| on[e]).max_by(|&x, &y| (won[x] / played[x] as f64).total_cmp(&(won[y] / played[y] as f64)).then(y.cmp(&x))).unwrap(); let h = won[top] / played[top] as f64;
                for e in 0..mv.len() { if on[e] && e != top { let x = won[e] / played[e] as f64; if h - x > 3.0 * ((x * (1.0 - x) + h * (1.0 - h)) / played[e] as f64).sqrt() { on[e] = false } } }
                if on.iter().filter(|x| **x).count() < 2 || part == 3 { break; }
            }
            let best = (0..mv.len()).filter(|&e| on[e]).max_by(|&x, &y| won[x].total_cmp(&won[y]).then(y.cmp(&x))).unwrap();
            let mut end = [(0usize, 0f64, 0f64); 2]; let t2 = t0.elapsed().as_secs_f64();
            if best != 0 {
                for (h, (x, many)) in [(&mut mid, m), (&mut slow, if (g / 2) % slow1 == 0 { k2 } else { 0 })].into_iter().enumerate() {
                    let mut z = Xoshiro::new(seed.wrapping_mul(49_979_687).wrapping_add((2 * g + h) as u64)); fresh(x, z.next_u64()); end[h].0 = many;
                    for i in 0..many { let s = z.next_u64(); let foe = q.foes[i % q.foes.len()]; end[h].1 += finish(x, q.b, q.me, mv[0], foe, s); end[h].2 += finish(x, q.b, q.me, mv[best], foe, s) }
                }
            }
            if std::env::var("PACE").is_ok() { let t3 = t0.elapsed().as_secs_f64(); let k = played.iter().sum::<usize>(); eprintln!("game {g}: {rounds} rounds {t1:.1} s; {k} quick games {:.0} ms each; {} games at 100 steps {:.0} ms each", 1e3 * (t2 - t1) / k as f64, 2 * end[0].0, 1e3 * (t3 - t2) / (2 * end[0].0).max(1) as f64) }
            let v: Vec<String> = l.iter().enumerate().map(|(e, &i)| format!("{i}:{:.3}:{:.5}:{}:{}", q.f.mix[i].1, q.f.each[i], won[e], played[e])).collect();
            let mut o = out.lock().unwrap(); writeln!(o, "{g} {} {} {} {seen} {} {} | {best} {} {} {} {} {} {} {:.0} ;", closed as u8, q.me, q.b.turn, q.w.len(), v.join(" "), end[0].0, end[0].1, end[0].2, end[1].0, end[1].1, end[1].2, t0.elapsed().as_secs_f64()).unwrap(); o.flush().unwrap();
        }
    }); });
}
fn metagross_start(b0: &Battle, picks: [vgc::sim::choice::TeamChoice; 2], seed: u64) -> Battle { let mut b = *b0; b.team_preview(&mut Ctx::new(&mut Xoshiro::new(seed)), picks); b }
