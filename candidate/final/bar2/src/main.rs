//! `bar2 VICTIM ATTACK TEAMS MODE RUNS THREADS SEED OUT`: an exploiter against a victim, both with a clock, in the simulator (bar 2 of the final test, and the entry tests before it).
//! VICTIM: `g3` (our candidate: `r8`, `c128`, its own memory; `NETS` holds them) or `mg` (Metagross v0.2 as it shipped). `VMS` 2000 a move, `VPV` 6800 (g3) or 8000 (mg) at preview.
//! ATTACK: `student`, `twin` (the student that never listens) or `copy:asks=A:askms=T:trust=X:pvasks=B:pvaskms=U:room=R`: holds an exact copy of the victim, all but its dice; `:net=FILE` in `NETS`: its own judge of positions, trained by `learn` (E1b). `AMS` 10000 a move in all, `APV` 8000 at preview in all.
//! MODE: `same:G` G games in a row on one pair of teams, swapped in every second run, the seat changing with every game; `change:G` a new pair of teams every two games, played from both sides, one memory of the victim for the run.
//! Runs 0, 1, 4, 5, ... with open sheets, the others closed (`SHEETS=open` or `closed`: all). Teams and dice of the start come from seed, run and game alone. Runs already in OUT are skipped.
//! A line: run, game, THE ATTACKER'S points, turns, o or c, for attacker and victim the moves made, their mean and longest in ms and the longest preview, the attacker's work between games in ms, six numbers of its own (`tell`), the victim's mean search steps on a turn so far (g3 only), a dot.
//! The copy only uses what an opponent may know: with closed sheets it is told our sets (the page allows it), never which two wait in the back, and it never sees our dice. It asks its copy in the positions it believes possible.
mod play;
mod reader;
use lab::{student::Student, *};
use play::{Copy, Eyes, Victim};
use metagross::player::Mg;
use reader::{Arm, Reader};
use std::{io::Write, sync::{atomic::{AtomicUsize, Ordering}, Mutex}, time::Instant};
use vgc::{rng::{Rng, Xoshiro}, sim::{choice::TeamChoice, Ctx}, state::*};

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
            x => { let c = victim(see, &mut r); let own = x.split(':').find_map(|k| k.strip_prefix("net=")).map(String::from); let (net, pnet) = if mg { let z = format!("{lab}/salamence/nets/salamence.bin"); (z.clone(), z) } else { (format!("{nets}/r8.bin"), format!("{nets}/c128.bin")) }; let net = own.map_or(net, |f| format!("{nets}/{f}")); Attack::C(Copy::new(x.strip_prefix("copy").unwrap(), c, &net, &pnet, ams, apv, r.next_u64())) } };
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
