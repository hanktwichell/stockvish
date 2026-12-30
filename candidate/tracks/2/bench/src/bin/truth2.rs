//! Track 2's copy of `lab/src/bin/truth.rs`: also appends every position whole to OUT.raw (game number, then the `Battle`; only the same build can read it), with REPS 0 too.
//! `truth SPEC1,SPEC2 TEAMS OUT POSITIONS THREADS SEED REPS NET...`: how near each network's judgement is to how games between searching players end.
//! One position a game: three in eight an opening, half of the games from random fours; else a later whole turn or replacement drawn evenly from the game. The games are played by SPEC1 on both sides with 0 or 10 choices in a hundred at
//! random; from the position on, each SPEC plays both sides REPS times to the end, both seeing everything, new dice each time. NET: a Salamence network, or `mg=NET` one of Metagross's.
//! A line: game, kind (0 opening, 1 turn, 2 replacement), turn, wins of side 0 over REPS for each SPEC, then what each NET says of side 0. OUT.pos holds the positions as records (`lab::sal::position`).
//! REPS 0: no games to the end; for the same positions (same SPEC1, TEAMS and SEED) the win chance of side 0 by a search of every further SPEC (`sal:`), which sees everything.
//! `own:NET` as a SPEC: about how Salamence's self-play chose its moves.
//! `GEN=SPEC`: the positions come from games of SPEC instead of SPEC1's (the same positions for other players from there on).
//! `SALT=N`: the games to the end take their dice from a stream of their own, apart from those of a run without it.
//! Resumable: games already in OUT are skipped (their records stay in OUT.pos, in the same order).
use lab::sal::position;
use lab::*;
use metagross::judge::Judge;
use salamence::net::Store;
use std::io::Write;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::{random_preview, Player};
use vgc::sim::{choice::{Choice, TeamChoice}, Ctx};
use vgc::state::*;

/// `own:NET`: about how Salamence's self-play chose its moves (`gen.rs`, round 8 on): drawn from the mix, 3 searches in 10 of 24 steps on menus of 14, the rest of 6 steps on menus of 8, 4 choices in 100 at random.
/// Left out: in a fifth of those games one side played a bare policy.
struct Own { p: [Box<dyn Player>; 2], r: Xoshiro }
impl Player for Own {
    fn name(&self) -> String { "own".into() }
    fn choose(&mut self, b: &Battle, s: usize) -> Choice { if self.r.random(100) < 4 { let l = b.legal_choices(s, false); return l[self.r.random(l.len() as u32) as usize] } let k = (self.r.random(10) >= 3) as usize; self.p[k].choose(b, s) }
    fn team_preview(&mut self, b: &Battle, s: usize) -> TeamChoice { self.p[0].team_preview(b, s) }
    fn rng(&mut self) -> &mut Xoshiro { &mut self.r }
}
fn make(s: &str, seed: u64) -> Box<dyn Player> { if let Some(n) = s.strip_prefix("own:") { let mut r = Xoshiro::new(seed); return Box::new(Own { p: [("24", "14"), ("6", "8")].map(|(k, m)| salamence::player::from_spec(&format!("sal:{n}:steps={k}:mine={m}:theirs={m}:inner=5:floor=0"), r.next_u64())), r }) } if s.starts_with("mg:") { Box::new(metagross::player::Mg::new(s, seed)) } else { salamence::player::from_spec(s, seed) } }
fn play(p: &mut [Box<dyn Player>; 2], mut b: Battle, r: &mut Xoshiro, wild: u32, mut kept: Option<&mut Vec<Battle>>) -> f32 {
    let mut gr = Xoshiro::new(r.next_u64()); let mut k = 0;
    while !b.ended && k < 200 {
        k += 1;
        if let Some(v) = kept.as_mut() { v.push(b) }
        let c = [0, 1].map(|s| { let l = b.legal_choices(s, false); if l.len() == 1 { l[0] } else if wild > 0 && r.random(100) < wild { l[r.random(l.len() as u32) as usize] } else { p[s].choose(&b, s) } });
        b.choose(&mut Ctx::new(&mut gr), c);
    }
    match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 }
}
enum N { S(&'static salamence::net::Net, Store), M(Box<dyn Judge + Send>) }
impl N { fn value(&mut self, b: &Battle) -> f32 { match self { N::S(n, st) => { if st.full() { *st = Store::new() } n.value(b, st) } N::M(j) => j.see(b, false).value } } }

fn raw(g: usize, b: &Battle) -> Vec<u8> { let mut o = (g as u64).to_le_bytes().to_vec(); o.extend(unsafe { std::slice::from_raw_parts(b as *const Battle as *const u8, std::mem::size_of::<Battle>()) }); o }
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let specs: Vec<&str> = a[1].split(',').collect(); let teams = read_teams(&a[2]); let gen = std::env::var("GEN").unwrap_or(specs[0].to_string()); let gen = gen.as_str();
    let (n, threads, seed, reps): (usize, usize, u64, usize) = (a[4].parse().unwrap(), a[5].parse().unwrap(), a[6].parse().unwrap(), a[7].parse().unwrap());
    let mut done = vec![false; n];
    for l in std::fs::read_to_string(&a[3]).unwrap_or_default().lines() { if let Some(g) = l.split(' ').next().and_then(|x| x.parse::<usize>().ok()) { if g < n { done[g] = true } } }
    let app = |p: String| std::fs::OpenOptions::new().create(true).append(true).open(p).unwrap();
    let out = Mutex::new((app(a[3].clone()), app(format!("{}.pos", a[3])), app(format!("{}.raw", a[3]))));
    let next = AtomicUsize::new(0); let t0 = std::time::Instant::now();
    std::thread::scope(|sc| for _ in 0..threads { let (specs, teams, out, next, a, done) = (&specs, &teams, &out, &next, &a, &done); sc.spawn(move || {
        let mut nets: Vec<N> = a[8..].iter().map(|x| match x.strip_prefix("mg=") { Some(p) => N::M(metagross::player::judge(p)), None => N::S(salamence::player::net(x), Store::new()) }).collect();
        loop {
            let g = next.fetch_add(1, Ordering::SeqCst); if g >= n { break; } if done[g] { continue; }
            let mut r = Xoshiro::new(seed.wrapping_mul(1_000_003).wrapping_add(g as u64));
            let b = loop {
                let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
                let b0 = Battle::new([&teams[x].1, &teams[y].1]);
                let mut p = [make(gen, r.next_u64()), make(gen, r.next_u64())];
                // half the games start from the players' own previews, half from random ones
                let picks = if g % 2 == 0 { [0, 1].map(|s| p[s].team_preview(&b0, s)) } else { [random_preview(6, &mut r), random_preview(6, &mut r)] };
                let start = metagross::preview::start(&b0, picks, r.next_u64());
                if start.ended || start.request != RequestKind::Move { continue; }
                if g % 4 < 1 || g % 8 == 1 { break start; }
                let mut seen = vec![]; let wild = [0, 10][r.random(2) as usize]; play(&mut p, start, &mut r, wild, Some(&mut seen)); seen.remove(0);
                if !seen.is_empty() { break seen[r.random(seen.len() as u32) as usize]; }
            };
            if let Some(x) = std::env::var("SALT").ok().and_then(|x| x.parse::<u64>().ok()) { r = Xoshiro::new((seed ^ (x << 40)).wrapping_mul(1_000_003).wrapping_add(g as u64)) }
            if reps == 0 {
                let v: Vec<f32> = specs[1..].iter().map(|s| { let mut p = salamence::player::Sal::new(s, r.next_u64()); let f = salamence::search::Search::new(p.net, &mut p.st, p.p.clone(), r.next_u64()).run(&[(1.0, b)], 0, None); f.value }).chain(nets.iter_mut().map(|x| x.value(&b))).collect();
                let mut o = out.lock().unwrap(); o.2.write_all(&raw(g, &b)).unwrap();
                writeln!(o.0, "{g} {} {}", b.turn, v.iter().map(|x| format!("{x:.5}")).collect::<Vec<_>>().join(" ")).unwrap(); continue;
            }
            let wins: Vec<f32> = specs.iter().map(|s| (0..reps).map(|_| { let mut p = [make(s, r.next_u64()), make(s, r.next_u64())]; play(&mut p, b, &mut r, 0, None) }).sum()).collect();
            let v: Vec<f32> = nets.iter_mut().map(|x| x.value(&b)).collect();
            let kind = if b.turn <= 1 && b.request == RequestKind::Move { 0 } else if b.request == RequestKind::Move { 1 } else { 2 };
            let mut buf = vec![]; position(&b, kind, wins.iter().sum::<f32>() / (reps * specs.len()) as f32, v[0], &mut buf);
            let f = |v: &[f32], d: usize| v.iter().map(|x| format!("{x:.d$}")).collect::<Vec<_>>().join(" ");
            let mut o = out.lock().unwrap(); o.1.write_all(&buf).unwrap(); o.2.write_all(&raw(g, &b)).unwrap();
            writeln!(o.0, "{g} {kind} {} {} {}", b.turn, f(&wins, 1), f(&v, 5)).unwrap();
        }
    }); });
    println!("{:.0} s", t0.elapsed().as_secs_f64());
}
