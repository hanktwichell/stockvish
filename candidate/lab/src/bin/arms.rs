//! `arms SPEC GEN REPLY1,REPLY2 PLAY1,PLAY2 TEAMS OUT POSITIONS THREADS SEED`: how good are the moves a search picks from, judged by games to the end?
//! One turn a game (as in `truth.rs`: three in eight an opening, half of the games from random fours, one choice in ten at random in half of them), games of GEN against itself; both sides see everything.
//! On it SPEC (`sal:NET:ms=1000`) searches for one side. Tried are its four likeliest moves (equal shares: by its win chance) and the best of the network's first guesses that isn't among them. The other side's replies are eight: four
//! searches of REPLY1 and four of REPLY2, each with dice of its own. Every move meets every reply eight times, the first four games go on with PLAY1 on both sides, the last four with PLAY2; same dice and same searches for every move.
//! A line: game, side, turn, SPEC's win chance, how many legal moves, how many of the eight replies are different, Pokemon left ours and theirs, then for each move: what it is, share, win chance, first guess, and 64 results, reply by reply (1 won, 0 lost, 5 a tie).
//! What a move is, for each of its two: `p` protects, `n` no damage, `s` hits both, `a` one target, then the move's place and target, `M` Mega Evolves; `w` switches to a place; `-` nothing.
//! `GRADE=SPEC,SPEC`: plays nothing; prints for each turn of the same POSITIONS and SEED which move each SPEC picks. Resumable: turns already in OUT are skipped.
use lab::*;
use salamence::{net::Store, player::{from_spec, Sal}, search::Search};
use std::{io::Write, sync::{atomic::{AtomicUsize, Ordering}, Mutex}};
use vgc::{dex::*, rng::{Rng, Xoshiro}, search::player::{random_preview, Player}, sim::{choice::{Choice, SlotChoice}, Ctx}, state::*};

fn make(s: &str, seed: u64) -> Box<dyn Player> { if s.starts_with("mg:") { Box::new(metagross::player::Mg::new(s, seed)) } else { from_spec(s, seed) } }
fn play(p: &mut [Box<dyn Player>; 2], mut b: Battle, r: &mut Xoshiro, wild: u32, mut kept: Option<&mut Vec<Battle>>) -> char {
    let mut gr = Xoshiro::new(r.next_u64()); let mut k = 0;
    while !b.ended && k < 200 {
        k += 1; if let Some(v) = kept.as_mut() { v.push(b) }
        let c = [0, 1].map(|s| { let l = b.legal_choices(s, false); if l.len() == 1 { l[0] } else if wild > 0 && r.random(100) < wild { l[r.random(l.len() as u32) as usize] } else { p[s].choose(&b, s) } });
        b.choose(&mut Ctx::new(&mut gr), c);
    }
    match b.winner { Some(0) => '1', Some(_) => '0', None => '5' }
}
fn name(b: &Battle, me: usize, c: &Choice) -> String {
    (0..2).map(|k| match c.slots[k] {
        SlotChoice::Move { slot, target, mega } => { let kind = if slot > 3 { 'a' } else { let m = dex().mv(b.m(Pos::new(me, k)).moves[slot as usize]); if m.stalling { 'p' } else if m.category == Category::Status { 'n' } else if matches!(m.target, Target::AllAdjacent | Target::AllAdjacentFoes) { 's' } else { 'a' } }; format!("{kind}{slot}{}{}", ["b", "a", "0", "1", "2"][(target + 2).clamp(0, 4) as usize], if mega { "M" } else { "" }) }
        SlotChoice::Switch(i) => format!("w{i}"), SlotChoice::Pass => "-".into() }).collect::<Vec<_>>().join("/")
}
fn main() {
    let a: Vec<String> = std::env::args().collect(); let grade: Vec<String> = std::env::var("GRADE").map(|x| x.split(',').map(String::from).collect()).unwrap_or_default();
    let (reply, on): (Vec<&str>, Vec<&str>) = (a[3].split(',').collect(), a[4].split(',').collect()); let teams = read_teams(&a[5]); let (n, threads, seed): (usize, usize, u64) = (a[7].parse().unwrap(), a[8].parse().unwrap(), a[9].parse().unwrap());
    let mut done = vec![false; n]; for l in std::fs::read_to_string(&a[6]).unwrap_or_default().lines() { if !l.ends_with('.') { continue } if let Some(g) = l.split(' ').next().and_then(|x| x.parse::<usize>().ok()) { if g < n { done[g] = true } } }
    let out = Mutex::new(std::fs::OpenOptions::new().create(true).append(true).open(&a[6]).unwrap()); let next = AtomicUsize::new(0); let t0 = std::time::Instant::now();
    std::thread::scope(|sc| for _ in 0..threads { let (a, teams, out, next, done, reply, on, grade) = (&a, &teams, &out, &next, &done, &reply, &on, &grade); sc.spawn(move || loop {
        let g = next.fetch_add(1, Ordering::SeqCst); if g >= n { break } if done[g] { continue }
        let mut r = Xoshiro::new(seed.wrapping_mul(1_000_003).wrapping_add(g as u64)); let me = (g / 2) % 2;
        let b = loop {
            let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize); let b0 = Battle::new([&teams[x].1, &teams[y].1]); let mut p = [make(&a[2], r.next_u64()), make(&a[2], r.next_u64())];
            let picks = if g % 2 == 0 { [0, 1].map(|s| p[s].team_preview(&b0, s)) } else { [random_preview(6, &mut r), random_preview(6, &mut r)] };
            let start = metagross::preview::start(&b0, picks, r.next_u64()); if start.ended || start.request != RequestKind::Move { continue }
            let ok = |b: &Battle| b.request == RequestKind::Move && b.legal_choices(me, false).len() > 1;
            if g % 8 < 3 { if ok(&start) { break start } continue }
            let mut seen = vec![]; let wild = [0, 10][r.random(2) as usize]; play(&mut p, start, &mut r, wild, Some(&mut seen)); seen.remove(0); seen.retain(ok);
            if !seen.is_empty() { break seen[r.random(seen.len() as u32) as usize] }
        };
        let (s1, s2, s3) = (r.next_u64(), r.next_u64(), r.next_u64());
        if !grade.is_empty() { let v: Vec<String> = grade.iter().enumerate().map(|(i, s)| name(&b, me, &make(s, s1.wrapping_add(i as u64)).choose(&b, me))).collect(); writeln!(out.lock().unwrap(), "{g} {} .", v.join(" ")).unwrap(); continue }
        let mut p = Sal::new(&a[1], s1); let f = Search::new(p.net, &mut p.st, p.p.clone(), s1).run(&[(1.0, b)], me, None);
        let legal = b.legal_choices(me, false); let mut st = Store::new(); let z = p.net.see(&b, &mut st); let guess = p.net.policy(&b, &z, &st, me, &legal); let g1 = |c: &Choice| guess[legal.iter().position(|x| x == c).unwrap()];
        let mut ix: Vec<usize> = (0..f.mix.len()).collect(); ix.sort_by(|&x, &y| f.mix[y].1.total_cmp(&f.mix[x].1).then(f.each[y].total_cmp(&f.each[x])));
        let mut arms: Vec<usize> = ix.iter().take(4).copied().collect(); if let Some(&i) = ix[arms.len()..].iter().max_by(|&&x, &&y| g1(&f.mix[x].0).total_cmp(&g1(&f.mix[y].0))) { arms.push(i) }
        let mut rr = Xoshiro::new(s2); let re: Vec<Choice> = (0..8).map(|i| make(reply[i / 4], rr.next_u64()).choose(&b, 1 - me)).collect(); let kinds = { let mut v = vec![]; for c in &re { if !v.contains(c) { v.push(*c) } } v.len() };
        let left = |s: usize| b.sides[s].mons[..b.sides[s].n as usize].iter().filter(|m| m.hp > 0).count();
        let mut s = format!("{g} {me} {} {:.4} {} {kinds} {} {}", b.turn, f.value, legal.len(), left(me), left(1 - me));
        for &i in &arms {
            let c = f.mix[i].0; let mut dice = Xoshiro::new(s3); let mut res = String::new();
            for o in &re { for d in 0..8 {
                let (x, y, z, q) = (dice.next_u64(), dice.next_u64(), dice.next_u64(), dice.next_u64()); let mut w = b; w.choose(&mut Ctx::new(&mut Xoshiro::new(x)), if me == 0 { [c, *o] } else { [*o, c] });
                let mut pl = [make(on[d / 4], y), make(on[d / 4], z)]; let v = play(&mut pl, w, &mut Xoshiro::new(q), 0, None); res.push(if me == 0 || v == '5' { v } else if v == '1' { '0' } else { '1' })
            } }
            s.push_str(&format!(" {} {:.4} {:.4} {:.4} {res}", name(&b, me, &c), f.mix[i].1, f.each[i], g1(&c)));
        }
        writeln!(out.lock().unwrap(), "{s} .").unwrap();
    }); });
    println!("{:.0} s", t0.elapsed().as_secs_f64());
}
