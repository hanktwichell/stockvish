//! `many STEPS TEAMS OUT PAIRS THREADS SEED BASE OLDER LADDER`: all switches in one run. Salamence's search against itself, open sheets, random fours, the same for both games of a pair (seats swapped). Each side has each switch of NAMES on with
//! chance 0.3, drawn on its own and kept for the pair; the five settings with two directions have one of three levels (each direction 0.2). The base is BASE (b64) with the plain search v1.2 and v1.3 share, WITHOUT v1.3's model of ladder players; OLDER (a64) is the control that must lose. `many.py` reads what every switch is worth from one regression. `ONLY=mask`: only these switches are drawn, each with chance 0.5 (the second run). `ON=mask`: side A has exactly these switches and side B none (for a match of a bundle); `MS=n` instead of STEPS: a clock; a choice that takes over 1.15 times as long is told on the error output.
//! `ARMS=a:b,c:d`: pair 0 is played by side A with exactly the switches a against side B with b, pair 1 by c against d, pair 2 by a against b and so on.
//! A line: pair, switches of A and of B (hexadecimal), A's points of 2, turns, then for A and B the choices made and the seconds they took. Resumable by pair.
//! `COPY=n`: another program in the same file: an exploiter against a victim whose four ways of drawing (switches 23 to 26) are all on or all off by chance one half (`DRAW=1`: always on). Each turn the exploiter asks an exact copy of the victim, switches and all but not its dice, n times what it would play, searches itself (`OWN` steps, default 400) and plays what
//! does best against those answers; `trust` (0, 0.5, 0.75 or 1, drawn for the pair) is their weight against the replies of its own search; 0 is the control that asks as long and doesn't listen. A line: pair, victim's switches, trust in hundredths, THE EXPLOITER'S points of 2, turns, share of the answers in hundredths that agreed with the commonest one, share of the turns in hundredths whose commonest answer was then played, 0, 0. `exploiter.py` reads it.
use lab::*;
use salamence::{net::{Net, Store}, player::net, search::{Params, Search}};
use std::{io::Write, sync::{atomic::{AtomicUsize, Ordering}, Mutex}, time::{Duration, Instant}};
use vgc::{dex::*, rng::{Rng, Xoshiro}, search::player::random_preview, sim::{choice::{Choice, SlotChoice}, Ctx}, state::*};

pub const NAMES: [&str; 32] = ["our list 16 for 24", "their list 10 for 16", "inner lists 4", "inner lists 8", "looks around half as much", "looks around half as much again", "new throws half as fast", "new throws twice as fast", "two throws of every cell first", "at most 3 turns deep",
    "cheap extra throws", "a quarter: they play their first guesses", "a quarter: they play like ladder players", "share weighed with the first guess", "best win chance among moves with half the top share", "Protect favoured", "Protect held back", "switches favoured", "switches held back",
    "Mega Evolution now favoured", "both attacks at one target favoured", "answers their likeliest replies", "two half searches, shares added", "draws when the likeliest is a Protect", "draws on turn 1", "draws when the likeliest has under half", "draws when the second has four fifths",
    "the older network a64 for b64", "NOTHING", "a third fewer steps", "NOTHING, again", "root solved three times as long"];
/// Directions of one setting: never both on.
const EITHER: [(usize, usize); 5] = [(2, 3), (4, 5), (6, 7), (15, 16), (17, 18)];
struct Nets { base: &'static Net, older: &'static Net, ladder: &'static Net }
struct Side<'a> { n: &'a Nets, st: [Store; 3], on: u32, steps: usize, ms: u64, r: Xoshiro, made: usize, secs: f64 }
impl Side<'_> {
    fn choose(&mut self, b: &Battle, me: usize) -> Choice {
        let l = b.legal_choices(me, false); if l.len() == 1 { return l[0] }
        let t0 = Instant::now(); let c = self.think(b, me, &l); self.made += 1; let t = t0.elapsed().as_secs_f64(); self.secs += t; if self.ms > 0 && t > 0.00115 * self.ms as f64 { eprintln!("slow {:08x} {t:.3}", self.on) } c
    }
    fn think(&mut self, b: &Battle, me: usize, legal: &[Choice]) -> Choice {
        let on = |i: usize| self.on >> i & 1 == 1; let two = |lo: usize, hi: usize, a: f32, z: f32| (if on(lo) { a } else { 1.0 }) * if on(hi) { z } else { 1.0 };
        let (steps, half) = ((self.steps as f32 * if on(29) { 0.67 } else { 1.0 }).round() as usize, if on(22) { 2 } else { 1 });
        let mut p = Params { mine: if on(0) { 16 } else { 24 }, theirs: if on(1) { 10 } else { 16 }, inner: 6 - 2 * on(2) as usize + 2 * on(3) as usize, explore: 0.5 * two(4, 5, 0.5, 1.5), widen: two(6, 7, 0.5, 2.0), base: 1 + on(8) as usize, depth: if on(9) { 3 } else { 8 }, cheap: on(10) as usize, steps: steps / half, time: Duration::from_secs(60), ..Params::default() };
        if self.ms > 0 { p.steps = 0; p.time = Duration::from_millis(self.ms / half as u64) } if on(31) { p.iters[2] *= 3 } p.types = [if on(12) { 0.25 } else { 0.0 }, 0.0, if on(11) { 0.25 } else { 0.0 }];
        for s in self.st.iter_mut() { if s.full() { *s = Store::new() } }
        let own = if on(27) { self.n.older } else { self.n.base }; let mut m: Vec<(Choice, f32)> = vec![]; let (mut each, mut sharp) = (vec![], vec![]); let seeds: Vec<u64> = (0..half).map(|_| self.r.next_u64()).collect(); let types = p.types;
        for (q, seed) in seeds.into_iter().enumerate() {
            let [s0, s1, s2] = &mut self.st; let os = if on(27) { s1 } else { s0 }; let mut spare = Store::new();
            let mut z = Search::new(own, os, p.clone(), seed);
            if types[0] > 0.0 { z.people = Some((self.n.ladder, s2)) } else if types[2] > 0.0 { z.people = Some((own, &mut spare)) }
            let f = z.run(&[(1.0, *b)], me, None);
            // what each of our moves is worth if they answer with the square of their shares
            let y = &f.theirs[0]; let t: f32 = y.iter().map(|x| x.1 * x.1).sum(); let k = y.len(); let sh: Vec<f32> = (0..f.mix.len()).map(|i| y.iter().enumerate().map(|(j, x)| x.1 * x.1 / t * f.game[i * k + j]).sum()).collect();
            if q == 0 { m = f.mix; each = f.each; sharp = sh } else { for (i, x) in m.iter_mut().enumerate() { if let Some(j) = f.mix.iter().position(|z| z.0 == x.0) { x.1 = (x.1 + f.mix[j].1) / 2.0; each[i] = (each[i] + f.each[j]) / 2.0; sharp[i] = (sharp[i] + sh[j]) / 2.0 } } }
        }
        let top = m.iter().map(|x| x.1).fold(0.0, f32::max).max(1e-9); let guess = if on(13) { let i = on(27) as usize; let z = own.see(b, &mut self.st[i]); own.policy(b, &z, &self.st[i], me, legal) } else { vec![] };
        let mv = |c: &Choice, k: usize| match c.slots[k] { SlotChoice::Move { slot, .. } if slot < 4 => Some(dex().mv(b.m(Pos::new(me, k)).moves[slot as usize])), _ => None };
        let count = |c: &Choice, f: &dyn Fn(usize) -> bool| (0..2).filter(|&k| { let _ = c; f(k) }).count() as i32; let shield = |c: &Choice| count(c, &|k| mv(c, k).map_or(false, |m| m.stalling));
        let w: Vec<f32> = m.iter().enumerate().map(|(i, (c, x))| {
            let mut w = x.max(1e-6);
            if on(13) { w *= guess[legal.iter().position(|z| z == c).unwrap()].max(1e-4).powf(0.3) }
            if on(15) || on(16) { w *= two(15, 16, 1.5, 1.0 / 1.5).powi(shield(c)) }
            if on(17) || on(18) { w *= two(17, 18, 1.5, 1.0 / 1.5).powi(count(c, &|k| matches!(c.slots[k], SlotChoice::Switch(_)))) }
            if on(19) && (0..2).any(|k| matches!(c.slots[k], SlotChoice::Move { mega: true, .. })) { w *= 1.5 }
            if on(20) { let at = [0, 1].map(|k| match c.slots[k] { SlotChoice::Move { target, .. } if target > 0 && mv(c, k).map_or(false, |m| m.category != Category::Status) => target, _ => 0 }); if at[0] > 0 && at[0] == at[1] { w *= 1.3 } }
            if on(21) { w *= ((sharp[i] - each[i]) / 0.03).clamp(-3.0, 3.0).exp() }
            if on(14) && *x < top / 2.0 { w *= 1e-3 }
            w
        }).collect();
        let by = |v: &[f32]| (0..v.len()).max_by(|&x, &y| v[x].total_cmp(&v[y])).unwrap();
        let best = if on(14) { let v: Vec<f32> = (0..m.len()).map(|i| if m[i].1 >= top / 2.0 { each[i] + 0.02 * (w[i] / m[i].1.max(1e-6)).ln() } else { -9.0 }).collect(); by(&v) } else { by(&w) };
        let tot: f32 = w.iter().sum(); let s: Vec<f32> = w.iter().map(|x| x / tot).collect(); let second = s.iter().enumerate().filter(|x| x.0 != best).map(|x| *x.1).fold(0.0, f32::max);
        if b.request == RequestKind::Move && (on(23) && shield(&m[best].0) > 0 || on(24) && b.turn <= 1 || on(25) && s[best] < 0.5 || on(26) && second >= 0.8 * s[best]) {
            // drawn from the shares of 15 in 100 or more, as Metagross does
            let cut = 0.15f32.min(s[by(&s)]); let l: Vec<f32> = s.iter().map(|x| if *x >= cut { *x } else { 0.0 }).collect(); let mut u = self.r.next_f64() as f32 * l.iter().sum::<f32>(); for (i, x) in l.iter().enumerate() { u -= x; if u < 0.0 && *x > 0.0 { return m[i].0 } }
        }
        m[best].0
    }
}
/// The exploiter with an exact copy of the victim.
struct Reader<'a> { copy: Side<'a>, st: Store, asks: usize, steps: usize, trust: f32, r: Xoshiro, /** turns asked, agreeing answers, answers, turns guessed right */ seen: [usize; 4], guess: Option<Choice> }
impl Reader<'_> {
    fn choose(&mut self, b: &Battle, me: usize) -> Choice {
        self.guess = None; let l = b.legal_choices(me, false); if l.len() == 1 { return l[0] } if self.st.full() { self.st = Store::new() }
        let mut said: Vec<(Choice, f32)> = vec![];
        for _ in 0..self.asks { let c = self.copy.choose(b, 1 - me); match said.iter_mut().find(|x| x.0 == c) { Some(x) => x.1 += 1.0, None => said.push((c, 1.0)) } }
        let top = said.iter().fold(said[0], |m, x| if x.1 > m.1 { *x } else { m }); if b.legal_choices(1 - me, false).len() > 1 { self.guess = Some(top.0); self.seen[0] += 1; self.seen[1] += top.1 as usize; self.seen[2] += self.asks }
        let p = Params { theirs: 24, steps: self.steps, time: Duration::from_secs(60), ..Params::default() };
        let f = { let mut z = Search::new(self.copy.n.base, &mut self.st, p, self.r.next_u64()); z.run(&[(1.0, *b)], me, None) };
        let y = &f.theirs[0]; let k = y.len(); let mut q: Vec<f32> = y.iter().map(|x| said.iter().find(|s| s.0 == x.0).map_or(0.0, |s| s.1)).collect(); let t: f32 = q.iter().sum(); let eq: f32 = y.iter().map(|x| x.1).sum::<f32>().max(1e-9);
        // answers its own list doesn't hold leave it with the search's replies
        let w = self.trust * t / self.asks as f32; for (j, x) in q.iter_mut().enumerate() { *x = w * *x / t.max(1.0) + (1.0 - w) * y[j].1 / eq }
        let v: Vec<f32> = (0..f.mix.len()).map(|i| (0..k).map(|j| q[j] * f.game[i * k + j]).sum::<f32>() + 1e-3 * f.mix[i].1).collect(); f.mix[(0..v.len()).max_by(|&x, &y| v[x].total_cmp(&v[y])).unwrap()].0
    }
}
fn main() {
    let a: Vec<String> = std::env::args().collect(); if a.len() < 10 { for (i, n) in NAMES.iter().enumerate() { println!("{i}\t{n}") } return }
    let (steps, pairs, threads, seed): (usize, usize, usize, u64) = (a[1].parse().unwrap(), a[4].parse().unwrap(), a[5].parse().unwrap(), a[6].parse().unwrap()); let teams = read_teams(&a[2]); let nets = Nets { base: net(&a[7]), older: net(&a[8]), ladder: net(&a[9]) };
    let fixed = std::env::var("ON").ok().map(|x| u32::from_str_radix(&x, 16).unwrap()); let only = std::env::var("ONLY").ok().map(|x| u32::from_str_radix(&x, 16).unwrap()); let ms: u64 = std::env::var("MS").ok().map_or(0, |x| x.parse().unwrap()); let limit = std::env::var("SECS").ok().map_or(f64::MAX, |x| x.parse().unwrap());
    let asks: usize = std::env::var("COPY").ok().map_or(0, |x| x.parse().unwrap()); let own: usize = std::env::var("OWN").ok().map_or(400, |x| x.parse().unwrap());
    let draw = std::env::var("DRAW").is_ok(); let arms: Vec<[u32; 2]> = std::env::var("ARMS").map_or(vec![], |x| x.split(',').map(|y| { let (a, b) = y.split_once(':').unwrap(); [a, b].map(|z| u32::from_str_radix(z, 16).unwrap()) }).collect());
    let done: std::collections::HashSet<usize> = std::fs::read_to_string(&a[3]).unwrap_or_default().lines().filter(|l| l.ends_with('.')).filter_map(|l| l.split(' ').next()?.parse().ok()).collect();
    let out = Mutex::new(std::fs::OpenOptions::new().create(true).append(true).open(&a[3]).unwrap()); let next = AtomicUsize::new(0); let t0 = Instant::now();
    std::thread::scope(|sc| for _ in 0..threads { let (teams, nets, out, next, done, arms) = (&teams, &nets, &out, &next, &done, &arms); sc.spawn(move || loop {
        let g = next.fetch_add(1, Ordering::SeqCst); if g >= pairs || t0.elapsed().as_secs_f64() > limit { break } if done.contains(&g) { continue }
        let mut r = Xoshiro::new(seed.wrapping_mul(1_000_003).wrapping_add(g as u64)); let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize); let b0 = Battle::new([&teams[x].1, &teams[y].1]);
        if asks > 0 {
            let vic = if r.random(2) == 0 || draw { 15u32 << 23 } else { 0 }; let trust = [0, 50, 75, 100][r.random(4) as usize];
            let start = loop { let b = metagross::preview::start(&b0, [random_preview(6, &mut r), random_preview(6, &mut r)], r.next_u64()); if !b.ended { break b } }; let (mut score, mut turns, mut seen) = (0.0, 0, [0usize; 4]);
            for game in 0..2 {
                let mut side = || Side { n: nets, st: [Store::new(), Store::new(), Store::new()], on: vic, steps, ms, r: Xoshiro::new(r.next_u64()), made: 0, secs: 0.0 }; let (mut v, copy) = (side(), side());
                let mut x = Reader { copy, st: Store::new(), asks, steps: own, trust: trust as f32 / 100.0, r: Xoshiro::new(r.next_u64()), seen: [0; 4], guess: None }; let mut gr = Xoshiro::new(r.next_u64()); let mut b = start; let mut k = 0;
                while !b.ended && k < 200 {
                    k += 1; let (a, c) = (x.choose(&b, game), v.choose(&b, 1 - game)); if x.guess == Some(c) { x.seen[3] += 1 }
                    let mut both = [a, a]; both[1 - game] = c; b.choose(&mut Ctx::new(&mut gr), both)
                }
                score += match b.winner { None => 0.5, Some(w) => (w as usize == game) as u8 as f32 }; turns += b.turn as usize; for i in 0..4 { seen[i] += x.seen[i] }
            }
            writeln!(out.lock().unwrap(), "{g} {vic:08x} {trust} {score} {turns} {} {} 0 0 .", 100 * seen[1] / seen[2].max(1), 100 * seen[3] / seen[0].max(1)).unwrap(); continue
        }
        let on = if !arms.is_empty() { arms[g % arms.len()] } else { match fixed { Some(m) => [m, 0], None => [0, 1].map(|_| (0..32).fold(0u32, |m, i| match (only, EITHER.iter().find(|e| e.0 == i || e.1 == i)) {
            (Some(o), _) => if o >> i & 1 == 1 && r.random(2) == 0 && !EITHER.iter().any(|e| e.1 == i && m >> e.0 & 1 == 1) { m | 1 << i } else { m },
            (None, None) => if r.random(10) < 3 { m | 1 << i } else { m },
            (None, Some(e)) if e.0 == i => match r.random(10) { 0 | 1 => m | 1 << e.0, 2 | 3 => m | 1 << e.1, _ => m },
            _ => m })) } };
        let start = loop { let b = metagross::preview::start(&b0, [random_preview(6, &mut r), random_preview(6, &mut r)], r.next_u64()); if !b.ended { break b } };
        let (mut score, mut turns, mut made, mut secs) = (0.0, 0, [0; 2], [0.0; 2]);
        for game in 0..2 {
            // game 0: A is side 0; game 1: side 1
            let mut s = [0, 1].map(|q| Side { n: nets, st: [Store::new(), Store::new(), Store::new()], on: on[q], steps, ms, r: Xoshiro::new(r.next_u64()), made: 0, secs: 0.0 }); let mut gr = Xoshiro::new(r.next_u64()); let mut b = start; let mut k = 0;
            while !b.ended && k < 200 { k += 1; let c = [0, 1].map(|side| s[(side + game) % 2].choose(&b, side)); b.choose(&mut Ctx::new(&mut gr), c) }
            score += match b.winner { None => 0.5, Some(w) => (w as usize == game) as u8 as f32 }; turns += b.turn as usize; for q in 0..2 { made[q] += s[q].made; secs[q] += s[q].secs }
        }
        writeln!(out.lock().unwrap(), "{g} {:08x} {:08x} {score} {turns} {} {:.3} {} {:.3} .", on[0], on[1], made[0], secs[0], made[1], secs[1]).unwrap();
    }); });
    println!("{:.0} s", t0.elapsed().as_secs_f64());
}
