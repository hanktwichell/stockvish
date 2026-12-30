//! `draw MODE NET TEAMS OUT PAIRS THREADS SEED`: track 5, "draw only where it costs nothing". A copy of `lab/src/bin/many.rs` without the switches. The player is that file's base (menus 24 and 16, open sheets, random fours, the likeliest move) with NET in battle.
//! The rule (env `RULE`, `E` = 0.01): among our likeliest move and the others with a share of 0.15 or more whose win chance (`Found.each`) is at most E below the likeliest one's, RULE=1 draws by their shares, RULE=2 plays the one whose worst column in `Found.game` is best. Only on turns where moves are chosen. RULE=0: the likeliest.
//! MODE `rec`: self-play at RULE=0, a line per choice: pair, game, turn, then for E = 0.005, 0.01, 0.02 and for share floor 0.15 and 0: number of candidates and how much the best worst case among them beats the likeliest one's.
//! MODE `price`: side A has the rule, side B doesn't, both STEPS; seats swapped. Line: pair, A's points of 2, turns, A's choices with a rule in reach, A's choices with two candidates or more, A's choices that left the likeliest.
//! MODE `copy`: the exploiter of `many.rs` (`COPY` asks, `OWN` steps, trust 0, 0.5, 0.75 or 1 by pair) against the rule; its copy has the rule too. Line: pair, trust in hundredths, THE EXPLOITER'S points of 2, turns, agreeing answers in hundredths, guesses right in hundredths, then the victim's three counts as above.
//! `STEPS` (default 400) is the player's. A line ends with " .". Resumable by pair.
use lab::*;
use salamence::{net::{Net, Store}, search::{Found, Params, Search}};
use std::{io::Write, sync::{atomic::{AtomicUsize, Ordering}, Mutex}, time::{Duration, Instant}};
use vgc::{rng::{Rng, Xoshiro}, search::player::random_preview, sim::{choice::Choice, Ctx}, state::*};

/// The candidates (indices into the mix): the likeliest first.
fn cands(f: &Found, floor: f32, e: f32) -> Vec<usize> {
    let top = (0..f.mix.len()).max_by(|&x, &y| f.mix[x].1.total_cmp(&f.mix[y].1)).unwrap();
    std::iter::once(top).chain((0..f.mix.len()).filter(|&i| i != top && f.mix[i].1 >= floor && f.each[i] >= f.each[top] - e)).collect()
}
fn worst(f: &Found, i: usize) -> f32 { let k = f.theirs[0].len(); f.game[i * k..(i + 1) * k].iter().copied().fold(2.0, f32::min) }

struct Side { net: &'static Net, st: Store, rule: u8, e: f32, steps: usize, r: Xoshiro, /** choices with the rule in reach, with two candidates, that left the likeliest */ seen: [usize; 3] }
impl Side {
    fn search(&mut self, b: &Battle, me: usize) -> Found {
        if self.st.full() { self.st = Store::new() }
        let p = Params { steps: self.steps, time: Duration::from_secs(600), ..Params::default() };
        let seed = self.r.next_u64(); let mut z = Search::new(self.net, &mut self.st, p, seed); z.run(&[(1.0, *b)], me, None)
    }
    fn choose(&mut self, b: &Battle, me: usize) -> Choice {
        let l = b.legal_choices(me, false); if l.len() == 1 { return l[0] }
        let f = self.search(b, me); let top = cands(&f, 0.15, self.e)[0];
        if self.rule == 0 || b.request != RequestKind::Move { return f.mix[top].0 }
        let c = cands(&f, 0.15, self.e); self.seen[0] += 1; self.seen[1] += (c.len() > 1) as usize;
        let i = if self.rule == 2 { c.iter().copied().fold(top, |m, i| if worst(&f, i) > worst(&f, m) { i } else { m }) }
            else if c.len() == 1 { top }
            else { let t: f32 = c.iter().map(|&i| f.mix[i].1).sum(); let mut u = self.r.next_f64() as f32 * t; *c.iter().find(|&&i| { u -= f.mix[i].1; u < 0.0 }).unwrap_or(&top) };
        self.seen[2] += (i != top) as usize; f.mix[i].0
    }
}
/// The exploiter with an exact copy of the victim (as in `many.rs`).
struct Reader { copy: Side, st: Store, asks: usize, steps: usize, trust: f32, r: Xoshiro, seen: [usize; 4], guess: Option<Choice> }
impl Reader {
    fn choose(&mut self, b: &Battle, me: usize) -> Choice {
        self.guess = None; let l = b.legal_choices(me, false); if l.len() == 1 { return l[0] } if self.st.full() { self.st = Store::new() }
        let mut said: Vec<(Choice, f32)> = vec![];
        for _ in 0..self.asks { let c = self.copy.choose(b, 1 - me); match said.iter_mut().find(|x| x.0 == c) { Some(x) => x.1 += 1.0, None => said.push((c, 1.0)) } }
        let top = said.iter().fold(said[0], |m, x| if x.1 > m.1 { *x } else { m }); if b.legal_choices(1 - me, false).len() > 1 { self.guess = Some(top.0); self.seen[0] += 1; self.seen[1] += top.1 as usize; self.seen[2] += self.asks }
        let p = Params { theirs: 24, steps: self.steps, time: Duration::from_secs(600), ..Params::default() };
        let f = { let mut z = Search::new(self.copy.net, &mut self.st, p, self.r.next_u64()); z.run(&[(1.0, *b)], me, None) };
        let y = &f.theirs[0]; let k = y.len(); let mut q: Vec<f32> = y.iter().map(|x| said.iter().find(|s| s.0 == x.0).map_or(0.0, |s| s.1)).collect(); let t: f32 = q.iter().sum(); let eq: f32 = y.iter().map(|x| x.1).sum::<f32>().max(1e-9);
        // answers its own list doesn't hold leave it with the search's replies
        let w = self.trust * t / self.asks as f32; for (j, x) in q.iter_mut().enumerate() { *x = w * *x / t.max(1.0) + (1.0 - w) * y[j].1 / eq }
        let v: Vec<f32> = (0..f.mix.len()).map(|i| (0..k).map(|j| q[j] * f.game[i * k + j]).sum::<f32>() + 1e-3 * f.mix[i].1).collect(); f.mix[(0..v.len()).max_by(|&x, &y| v[x].total_cmp(&v[y])).unwrap()].0
    }
}
fn main() {
    let a: Vec<String> = std::env::args().collect(); let mode = a[1].clone();
    let (pairs, threads, seed): (usize, usize, u64) = (a[5].parse().unwrap(), a[6].parse().unwrap(), a[7].parse().unwrap()); let net = salamence::player::net(&a[2]); let teams = read_teams(&a[3]);
    let env = |k: &str, d: &str| std::env::var(k).unwrap_or(d.into());
    let (rule, e, steps): (u8, f32, usize) = (env("RULE", "0").parse().unwrap(), env("E", "0.01").parse().unwrap(), env("STEPS", "400").parse().unwrap());
    let (asks, own): (usize, usize) = (env("COPY", "6").parse().unwrap(), env("OWN", "1600").parse().unwrap());
    let done: std::collections::HashSet<usize> = std::fs::read_to_string(&a[4]).unwrap_or_default().lines().filter(|l| l.ends_with(" .")).filter_map(|l| l.split(' ').next()?.parse().ok()).collect();
    let out = Mutex::new(std::fs::OpenOptions::new().create(true).append(true).open(&a[4]).unwrap()); let next = AtomicUsize::new(0); let t0 = Instant::now();
    std::thread::scope(|sc| for _ in 0..threads { let (teams, out, next, done, mode) = (&teams, &out, &next, &done, &mode); sc.spawn(move || loop {
        let g = next.fetch_add(1, Ordering::SeqCst); if g >= pairs { break } if done.contains(&g) { continue }
        let mut r = Xoshiro::new(seed.wrapping_mul(1_000_003).wrapping_add(g as u64)); let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize); let b0 = Battle::new([&teams[x].1, &teams[y].1]);
        let trust = [0, 50, 75, 100][r.random(4) as usize];
        let start = loop { let b = metagross::preview::start(&b0, [random_preview(6, &mut r), random_preview(6, &mut r)], r.next_u64()); if !b.ended { break b } };
        let (mut score, mut turns, mut seen, mut vs, mut lines) = (0.0, 0, [0usize; 4], [0usize; 3], String::new());
        for game in 0..2 {
            let mut side = |rule: u8| Side { net, st: Store::new(), rule, e, steps, r: Xoshiro::new(r.next_u64()), seen: [0; 3] };
            let mut s = [side(rule), side(if mode == "copy" { rule } else { 0 })];
            let mut reader = if mode == "copy" { let copy = side(rule); Some(Reader { copy, st: Store::new(), asks, steps: own, trust: trust as f32 / 100.0, r: Xoshiro::new(r.next_u64()), seen: [0; 4], guess: None }) } else { None };
            let mut gr = Xoshiro::new(r.next_u64()); let mut b = start; let mut k = 0;
            while !b.ended && k < 200 {
                k += 1;
                let both = if mode == "rec" {
                    [0, 1].map(|q| { let l = b.legal_choices(q, false); if l.len() == 1 { return l[0] } let f = s[q].search(&b, q); let top = cands(&f, 0.15, 0.0)[0];
                        if b.request == RequestKind::Move { lines += &format!("{g} {game} {}", b.turn);
                            for e in [0.005, 0.01, 0.02] { for floor in [0.15, 0.0] { let c = cands(&f, floor, e); let w = c.iter().map(|&i| worst(&f, i)).fold(0.0, f32::max) - worst(&f, top); lines += &format!(" {} {:.4}", c.len(), w) } }
                            lines += " .\n" }
                        f.mix[top].0 })
                } else if let Some(x) = reader.as_mut() {
                    // the victim sits opposite `game`
                    let (a, c) = (x.choose(&b, game), s[0].choose(&b, 1 - game)); if x.guess == Some(c) { x.seen[3] += 1 }
                    let mut both = [a, a]; both[1 - game] = c; both
                } else { [0, 1].map(|q| s[(q + game) % 2].choose(&b, q)) };
                b.choose(&mut Ctx::new(&mut gr), both)
            }
            // the points of side A (`price`) or of the exploiter (`copy`), which both sit on side `game`
            score += match b.winner { None => 0.5, Some(w) => (w as usize == game) as u8 as f32 }; turns += b.turn as usize;
            for i in 0..3 { vs[i] += s[0].seen[i] } if let Some(x) = reader { for i in 0..4 { seen[i] += x.seen[i] } }
        }
        let mut o = out.lock().unwrap();
        match mode.as_str() {
            "rec" => write!(o, "{lines}").unwrap(),
            "price" => writeln!(o, "{g} {score} {turns} {} {} {} .", vs[0], vs[1], vs[2]).unwrap(),
            "copy" => writeln!(o, "{g} {trust} {score} {turns} {} {} {} {} {} .", 100 * seen[1] / seen[2].max(1), 100 * seen[3] / seen[0].max(1), vs[0], vs[1], vs[2]).unwrap(),
            _ => panic!("mode") }
    }); });
    println!("{:.0} s", t0.elapsed().as_secs_f64());
}
