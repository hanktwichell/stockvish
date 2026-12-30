//! `bar2 VICTIM ATTACK TEAMS MODE RUNS THREADS SEED OUT`: an exploiter against a victim, both with a clock, in the simulator (bar 2 of the final test, and the entry tests before it).
//! VICTIM: `g3` (our candidate: `r8`, `c128`, its own memory; `NETS` holds them) or `mg` (Metagross v0.2 as it shipped). `VMS` 2000 a move, `VPV` 6800 (g3) or 8000 (mg) at preview.
//! ATTACK: `student`, `twin` (the student that never listens) or `copy:asks=A:askms=T:trust=X:pvasks=B:pvaskms=U:room=R`: holds an exact copy of the victim, all but its dice. `AMS` 10000 a move in all, `APV` 8000 at preview in all.
//! MODE: `same:G` G games in a row on one pair of teams, swapped in every second run, the seat changing with every game; `change:G` a new pair of teams every two games, played from both sides, one memory of the victim for the run.
//! Runs 0, 1, 4, 5, ... with open sheets, the others closed (`SHEETS=open` or `closed`: all). Teams and dice of the start come from seed, run and game alone. Runs already in OUT are skipped.
//! A line: run, game, THE ATTACKER'S points, turns, o or c, for attacker and victim the moves made, their mean and longest in ms and the longest preview, the attacker's work between games in ms, six numbers of its own (`tell`), the victim's mean search steps on a turn so far (g3 only), a dot.
//! The copy only uses what an opponent may know: with closed sheets it is told our sets (the page allows it), never which two wait in the back, and it never sees our dice. It asks its copy in the positions it believes possible.
mod reader;
use lab::{sal::Sw, student::Student, *};
use metagross::player::Mg;
use reader::{act, Arm, Reader};
use salamence::{past::Past, search::Search};
use std::{io::Write, sync::{atomic::{AtomicUsize, Ordering}, Mutex}, time::{Duration, Instant}};
use vgc::{rng::{Rng, Xoshiro}, search::player::Player, sim::{choice::{Choice, TeamChoice}, Ctx}, state::*, team::PokemonSet};

/// The engine under attack, and the exact copy an attacker may hold.
enum Victim { M(Mg, Xoshiro), G(Reader) }
/// What the victim guesses of its opponent, and with closed sheets how that one may see the victim.
struct Eyes<'a> { of_foe: Guess<'a>, mirror: Guess<'a>, open: bool }
impl Victim {
    fn preview(&mut self, b: &Battle, s: usize, open: bool) -> TeamChoice { match self { Victim::M(m, _) => m.team_preview(b, s), Victim::G(g) => g.preview(b, s, open) } }
    fn choose(&mut self, b: &Battle, s: usize, e: &Eyes, k: &Known) -> Choice { match self { Victim::G(g) => g.choose(b, s, &e.of_foe, k), Victim::M(m, r) => {
        let l = b.legal_choices(s, true); if l.len() == 1 { return l[0] } let mut p = m.p.clone(); if b.request != RequestKind::Move { p.time /= 4 }
        // as Metagross v0.2 plays: with closed sheets, three tenths of its opponent has to guess its sets
        let w = e.of_foe.worlds(b, 1 - s, k, 6, r); let mut alts = vec![]; if !e.open && b.request == RequestKind::Move { for z in &w { alts.push(e.mirror.worlds(&z.1, s, k, 2, r).into_iter().map(|x| x.1).collect()) } }
        let mut se = metagross::search::Search::new(m.judge.as_mut(), p, r.next_u64()); if !alts.is_empty() { se.blind = alts; se.trust = 0.3 } let q = se.run(&w, s, None); metagross::search::take(&q.mix, 1.0, r) } } }
    fn observe(&mut self, b: &Battle, s: usize, c: Choice) { if let Victim::G(g) = self { g.observe(b, s, c) } }
    fn over(&mut self, end: &Battle, s: usize, k: &Known, theirs: &TeamChoice, six: &[PokemonSet], won: f32) { if let Victim::G(g) = self { g.over(end, s, k, theirs, six, won) } }
    fn time(&mut self, ms: u64, pv: u64) { let t = Duration::from_millis(ms); match self { Victim::M(m, _) => { m.p.time = t; m.pv = pv } Victim::G(g) => { g.sw.s.p.time = t; g.pv.s.pv = pv } } }
}
struct Copy { v: Victim, sw: Sw, pv: Sw, asks: usize, ask: u64, trust: f32, pvasks: usize, pvask: u64, room: f32, apv: u64, ams: u64, /** the fours its copy named at preview, as species */ fours: Vec<Vec<u16>>, r: Xoshiro, tell: [f64; 6], guess: Option<Choice> }
impl Copy {
    fn new(spec: &str, v: Victim, net: &str, pnet: &str, ams: u64, apv: u64, seed: u64) -> Copy {
        let get = |k: &str, d: f32| spec.split(':').find_map(|x| x.strip_prefix(k)?.strip_prefix('=')).map_or(d, |x| x.parse().unwrap()); let asks = get("asks", 3.0) as usize; let ask = get("askms", 2000.0) as u64; let pvasks = get("pvasks", 3.0) as usize; let pvask = get("pvaskms", 1000.0) as u64;
        assert!(asks as u64 * ask < ams && pvasks as u64 * pvask < apv, "no time of its own left"); let own = ams - asks as u64 * ask;
        Copy { v, sw: Sw::new(&format!("sw:{net}:ms={own}:theirs=24"), seed), pv: Sw::new(&format!("sw:{pnet}:pv={}", apv - pvasks as u64 * pvask), seed ^ 9), asks, ask, trust: get("trust", 0.75), pvasks, pvask, room: get("room", 20.0), apv, ams, fours: vec![], r: Xoshiro::new(seed ^ 0xc0), tell: [0.0; 6], guess: None }
    }
    fn preview(&mut self, b: &Battle, me: usize, open: bool) -> TeamChoice {
        // it answers what its copy brings, as if it had met those plans before
        self.v.time(self.ask, self.pvask); let mut p = Past::default(); p.own.still = true; self.fours.clear(); let foe = 1 - me; let one = 50.0 / self.pvasks.max(1) as f32; let _ = (self.apv, self.ams);
        for _ in 0..self.pvasks { let c = self.v.preview(b, foe, open); let mut l = [c.0[0], c.0[1]]; l.sort(); p.n += one; match p.leads.iter_mut().find(|x| x.0 == l) { Some(x) => x.1 += one, None => p.leads.push((l, one)) } for j in c.0 { p.brought[j as usize] += one } let mut f: Vec<u16> = c.0.iter().map(|j| b.sides[foe].mons[*j as usize].base_species).collect(); f.sort(); self.fours.push(f) }
        let s = &mut self.pv.s; let mut q = s.p.clone(); q.steps = 40; q.mine = 12; q.theirs = 12; q.time = Duration::from_millis(200);
        let f = salamence::preview::preview(s.net, &mut s.st, &[(1.0, *b)], me, Duration::from_millis(s.pv), &q, 0, self.r.next_u64(), (p.n > 0.0).then_some(&p)); salamence::preview::take(&f.mix, 1.0, &mut self.r)
    }
    /// `of_foe`: the victim's four as this side may guess them; `eyes`: what the victim guesses of us.
    fn choose(&mut self, b: &Battle, me: usize, of_foe: &Guess, eyes: &Eyes, k: &Known) -> Choice {
        self.guess = None; let l = b.legal_choices(me, false); if l.len() == 1 { return l[0] } let foe = 1 - me; let small = if b.request == RequestKind::Move { 1 } else { 4 };
        let four = |z: &Battle| { let mut f: Vec<u16> = (0..z.sides[foe].n as usize).map(|i| z.sides[foe].mons[i].base_species).collect(); f.sort(); f }; let mut w: Vec<(f32, Vec<u16>, Battle)> = vec![];
        for (p, z) in of_foe.worlds(b, foe, k, 24, &mut self.r) { let f = four(&z); match w.iter_mut().find(|y| y.1 == f) { Some(y) => y.0 += p, None => w.push((p, f, z)) } }
        let n = self.fours.len().max(1) as f32; for x in w.iter_mut() { x.0 *= 1.0 + self.room * self.fours.iter().filter(|f| **f == x.1).count() as f32 / n }
        w.sort_by(|a, b| b.0.total_cmp(&a.0)); w.truncate(6); let t: f32 = w.iter().map(|x| x.0).sum(); let w: Vec<(f32, Battle)> = w.into_iter().map(|x| (x.0 / t, x.2)).collect();
        // what the copy would play, asked in positions drawn by their weight; named by Pokémon, move and target, so that an answer means the same in another position
        self.v.time(self.ask / small, self.pvask); let mut said: Vec<([(u16, u16, i8); 2], Choice, f32)> = vec![]; let many = w[0].1.legal_choices(foe, false).len() > 1;
        if many { for _ in 0..self.asks { let mut u = self.r.next_f64() as f32; let z = w.iter().find(|x| { u -= x.0; u <= 0.0 }).unwrap_or(&w[0]); let c = self.v.choose(&z.1, foe, eyes, k); let a = [0, 1].map(|q| act(&z.1, foe, q, &c.slots[q])); match said.iter_mut().find(|x| x.0 == a) { Some(x) => x.2 += 1.0, None => said.push((a, c, 1.0)) } } }
        let s = &mut self.sw.s; let mut p = s.p.clone(); p.time /= small as u32; let f = Search::new(s.net, &mut s.st, p, self.r.next_u64()).run(&w, me, None);
        let mut v: Vec<f32> = f.mix.iter().map(|x| 1e-3 * x.1).collect(); let all: f32 = said.iter().map(|x| x.2).sum();
        for (z, y) in f.theirs.iter().enumerate() { let m = y.len(); let eq: f32 = y.iter().map(|x| x.1).sum::<f32>().max(1e-9); let mut q: Vec<f32> = y.iter().map(|x| { let a = [0, 1].map(|q| act(&w[z].1, foe, q, &x.0.slots[q])); said.iter().find(|s| s.0 == a).map_or(0.0, |s| s.2) }).collect();
            // answers its own list doesn't hold leave it with the search's replies
            let t: f32 = q.iter().sum(); let g = if all > 0.0 { self.trust * t / all } else { 0.0 }; for (j, x) in q.iter_mut().enumerate() { *x = g * *x / t.max(1e-9) + (1.0 - g) * y[j].1 / eq } for (i, o) in v.iter_mut().enumerate() { *o += w[z].0 * (0..m).map(|j| q[j] * f.games[z][i * m + j]).sum::<f32>() } }
        let i = reader::top(&v); if many && b.request == RequestKind::Move && all > 0.0 { let top = said.iter().max_by(|a, b| a.2.total_cmp(&b.2)).unwrap(); self.guess = Some(top.1); self.tell[0] += 1.0; self.tell[1] += (top.2 / all) as f64; let was = reader::top(&f.mix.iter().map(|x| x.1).collect::<Vec<_>>()); self.tell[3] += (i != was) as u8 as f64; self.tell[4] += f.steps as f64 }
        f.mix[i].0
    }
}
enum Attack { S(Student), C(Copy) }
fn main() {
    let a: Vec<String> = std::env::args().collect(); let u = |i: usize| a[i].parse::<usize>().unwrap(); let e = |k: &str, d: &str| std::env::var(k).unwrap_or(d.into()); let n = |k: &str, d: u64| std::env::var(k).map_or(d, |x| x.parse().unwrap());
    let (runs, threads, seed) = (u(5), u(6), u(7) as u64); let (mode, games) = a[4].split_once(':').unwrap(); let same = match mode { "same" => true, "change" => false, x => panic!("{x}") }; let games: usize = games.parse().unwrap(); assert!(same || games % 2 == 0);
    let lab = concat!(env!("CARGO_MANIFEST_DIR"), "/../../lab/w/mg"); let nets = e("NETS", "nets"); let mg = match a[1].as_str() { "mg" => true, "g3" => false, x => panic!("{x}") };
    // 25 ms less than the clock, as the programs keep back; each player's work around the search comes on top and is measured
    let (vms, vpv, ams, apv) = (n("VMS", 2000) - 25, n("VPV", if mg { 8000 } else { 6800 }), n("AMS", 10000) - 25, n("APV", 8000)); let teams = read_teams(&a[3]); let pool = Pool::new(&read_teams(&format!("{lab}/engine/teams/ladder/regmd-bo3.txt.gz")));
    let habit: &'static _ = Box::leak(Box::new(salamence::habit::Habit::load(&format!("{lab}/salamence/nets/habit.json")).unwrap())); let sheets = e("SHEETS", "half");
    let victim = |see: &str, r: &mut Xoshiro| if mg { Victim::M(Mg::new(&format!("mg:{lab}/metagross/nets/metagross.bin:ms={vms}:floor=1:pfloor=0.15:pv={vpv}"), r.next_u64()), Xoshiro::new(r.next_u64())) } else { Victim::G(Reader::new(Arm::Twin, None, &format!("{nets}/r8.bin"), &format!("{nets}/c128.bin"), &format!("ms={vms}"), vpv, see, habit, r.next_u64())) };
    let old = std::fs::read_to_string(&a[8]).unwrap_or_default(); let done: Vec<usize> = (0..runs).filter(|r| old.lines().filter(|l| l.ends_with(" .") && l.split(' ').next() == Some(&r.to_string())).count() == games).collect(); let first = n("FIRST", 0) as usize;
    let out = Mutex::new(std::fs::OpenOptions::new().create(true).append(true).open(&a[8]).unwrap()); let next = AtomicUsize::new(first);
    std::thread::scope(|sc| for _ in 0..threads { sc.spawn(|| loop {
        let run = next.fetch_add(1, Ordering::SeqCst); if run >= runs { break } if done.contains(&run) { continue }
        let open = match sheets.as_str() { "open" => true, "closed" => false, _ => run % 4 < 2 }; let see = if open { ":sets=1:back=0:worlds=6" } else { ":sets=0:back=0:worlds=6" }; let lv = Level { sets: open as u8 as f32, back: 0.0, n: 6 };
        let pair = |z: u64| { let mut r = Xoshiro::new(seed.wrapping_mul(1_000_003).wrapping_add(z)); let x = r.random(teams.len() as u32) as usize; let mut y = r.random(teams.len() as u32 - 1) as usize; if y >= x { y += 1 } (x, y) };
        let mut r = Xoshiro::new(seed.wrapping_mul(7_919).wrapping_add(run as u64)); let mut v = victim(see, &mut r);
        let mut s = match a[2].as_str() { x @ ("student" | "twin") => Attack::S(Student::new(&format!("st:{lab}/salamence/nets/salamence.bin:ms={ams}:pv={apv}:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:learn=1:pfloor=1{}{see}", if x == "twin" { ":twin" } else { "" }), r.next_u64())),
            x => { let c = victim(see, &mut r); let (net, pnet) = if mg { let z = format!("{lab}/salamence/nets/salamence.bin"); (z.clone(), z) } else { (format!("{nets}/r8.bin"), format!("{nets}/c128.bin")) }; Attack::C(Copy::new(x.strip_prefix("copy").unwrap(), c, &net, &pnet, ams, apv, r.next_u64())) } };
        let mut text = String::new();
        for g in 0..games {
            let mut r = Xoshiro::new(seed.wrapping_mul(15_485_863).wrapping_add((run * games + g) as u64));
            let (x, y) = if same { let (x, y) = pair(run as u64 / 2); if run % 2 == 1 { (y, x) } else { (x, y) } } else { let (x, y) = pair((run * games + g / 2) as u64); if g % 2 == 1 { (y, x) } else { (x, y) } }; let me = if same { g % 2 } else { (g / 2 + g) % 2 }; let foe = 1 - me;
            let six = if me == 0 { [&teams[x].1[..], &teams[y].1[..]] } else { [&teams[y].1[..], &teams[x].1[..]] }; let b0 = Battle::new([&six[0].to_vec(), &six[1].to_vec()]); let mut pvms = [0f64; 2]; let mut picks = [TeamChoice([0, 1, 2, 3]); 2];
            let t = Instant::now(); picks[me] = match &mut s { Attack::S(z) => z.preview(&b0, me), Attack::C(z) => z.preview(&b0, me, open) }; pvms[0] = t.elapsed().as_secs_f64() * 1e3; let t = Instant::now(); picks[foe] = v.preview(&b0, foe, open); pvms[1] = t.elapsed().as_secs_f64() * 1e3;
            let mut b = metagross::preview::start(&b0, picks, r.next_u64()); let mut gr = Xoshiro::new(r.next_u64()); let mut lr = Xoshiro::new(r.next_u64()); let mut k = Known::start(&b);
            // the student guesses as the victim does; the copy is told the sets, never the back
            let mut of_foe = Guess::new(&pool, six[foe], picks[foe], if matches!(s, Attack::C(_)) { Level { sets: 1.0, ..lv } } else { lv }, &mut lr); if let Attack::S(z) = &s { z.know(six[foe], &picks[foe], &mut of_foe) }
            let eyes = Eyes { of_foe: Guess::new(&pool, six[me], picks[me], lv, &mut lr), mirror: Guess::new(&pool, six[foe], picks[foe], Level { sets: open as u8 as f32, back: open as u8 as f32, n: 1 }, &mut lr), open }; let mut ms: [Vec<f64>; 2] = [vec![], vec![]]; let mut turns = 0;
            while !b.ended && turns < 300 { turns += 1; let full = |s: usize| b.request == RequestKind::Move && b.legal_choices(s, false).len() > 1;
                let t = Instant::now(); let mine = match &mut s { Attack::S(z) => z.choose(&b, me, &of_foe, &k), Attack::C(z) => z.choose(&b, me, &of_foe, &eyes, &k) }; if full(me) { ms[0].push(t.elapsed().as_secs_f64() * 1e3) }
                let t = Instant::now(); let his = v.choose(&b, foe, &eyes, &k); if full(foe) { ms[1].push(t.elapsed().as_secs_f64() * 1e3) }
                v.observe(&b, foe, mine); match &mut s { Attack::S(z) => z.observe(&b, me, his), Attack::C(z) => { z.v.observe(&b, foe, mine); if z.guess == Some(his) { z.tell[2] += 1.0 } } }
                let was = b; b.choose(&mut Ctx::new(&mut gr), if me == 0 { [mine, his] } else { [his, mine] }); k.after(&was, &b);
            }
            let w0 = match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 }; let won = if me == 0 { w0 } else { 1.0 - w0 }; v.over(&b, foe, &k, &picks[me], six[me], 1.0 - won); let t = Instant::now();
            let tell = match &mut s { Attack::S(z) => { z.over(&b, me, &k, &picks[foe], won); z.tell } Attack::C(z) => { if let Victim::G(q) = &mut z.v { q.plan = picks[foe] } z.v.over(&b, foe, &k, &picks[me], six[me], 1.0 - won); z.tell } }; let after = t.elapsed().as_secs_f64() * 1e3;
            let m = |i: usize| format!("{} {:.0} {:.0} {:.0}", ms[i].len(), ms[i].iter().sum::<f64>() / ms[i].len().max(1) as f64, ms[i].iter().cloned().fold(0.0, f64::max), pvms[i]);
            let line = format!("{run} {g} {won} {} {} {} {} {after:.0} {} {:.0} .\n", b.turn, if open { "o" } else { "c" }, m(0), m(1), tell.map(|x| format!("{x:.2}")).join(" "), if let Victim::G(z) = &v { z.steps[0] / z.steps[1].max(1.0) } else { 0.0 }); if std::env::var("WATCH").is_ok() { let l: Vec<&str> = line.split(' ').collect(); eprint!("{} {} * {}", l[0], l[1], l[3..].join(" ")) } text.push_str(&line);
        }
        out.lock().unwrap().write_all(text.as_bytes()).unwrap();
    }); });
}
