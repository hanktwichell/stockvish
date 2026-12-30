//! `student A B RUNS GAMES THREADS SEED TEAMS OUT`: runs of GAMES games in a row between A (`st:NET:...`, the student or its twin) and B (`mg:...` or `sw:...`), both keeping their six teams throughout and drawing up their own previews.
//! Run r plays the pair of teams r / 2, swapped in every second run; the seat changes from game to game. `SHEETS=half` (default): runs 0, 1, 4, 5, ... with open sheets and the others closed; `open` or `closed`: all. Closed: both guess the other's sets (six worlds), and the student remembers what it has seen.
//! A line: run, game, A's points, turns, the way played, then the student's counts so far. Every run is written when it is over; runs already in OUT are skipped.
use lab::{sal::Sw, student::Student, *};
use metagross::player::Mg;
use std::{io::Write, sync::{atomic::{AtomicUsize, Ordering}, Mutex}};
use vgc::{rng::{Rng, Xoshiro}, search::player::Player, sim::{choice::Choice, Ctx}, state::*};
enum Foe { M(Mg, metagross::search::Params, bool), S(Sw) }
fn main() {
    let a: Vec<String> = std::env::args().collect(); let (runs, games, threads, seed): (usize, usize, usize, u64) = (a[3].parse().unwrap(), a[4].parse().unwrap(), a[5].parse().unwrap(), a[6].parse().unwrap());
    let teams = read_teams(&a[7]); let pool = Pool::new(&read_teams(&std::env::var("POOL").unwrap_or("w/mg/engine/teams/ladder/regmd-bo3.txt.gz".into()))); let sheets = std::env::var("SHEETS").unwrap_or("half".into());
    let old = std::fs::read_to_string(&a[8]).unwrap_or_default(); let done: Vec<usize> = (0..runs).filter(|r| old.lines().filter(|l| l.split(' ').next() == Some(&r.to_string())).count() == games).collect();
    let out = Mutex::new(std::fs::OpenOptions::new().create(true).append(true).open(&a[8]).unwrap()); let next = AtomicUsize::new(0);
    std::thread::scope(|sc| for _ in 0..threads { sc.spawn(|| loop {
        let run = next.fetch_add(1, Ordering::SeqCst); if run >= runs { break; } if done.contains(&run) { continue; }
        let mut r = Xoshiro::new(seed.wrapping_mul(1_000_003).wrapping_add((run / 2) as u64)); let (mut x, mut y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize); if run % 2 == 1 { std::mem::swap(&mut x, &mut y) }
        let mut r = Xoshiro::new(seed.wrapping_mul(7_919).wrapping_add(run as u64)); let open = match sheets.as_str() { "open" => true, "closed" => false, _ => run % 4 < 2 }; let see = if open { ":sets=1:back=0:worlds=6" } else { ":sets=0:back=0:worlds=6" };
        let mut s = Student::new(&format!("{}{see}", a[1]), r.next_u64()); let mut f = if a[2].starts_with("mg:") { let m = Mg::new(&a[2], r.next_u64()); let p = m.p.clone(); Foe::M(m, p, open) } else { Foe::S(Sw::new(&format!("{}{see}", a[2]), r.next_u64())) };
        let lv = Level { sets: open as u8 as f32, back: 0.0, n: 6 }; let mut text = String::new();
        for g in 0..games {
            // the dice of a game come from its run and number alone, so that the student and its twin start each game alike
            let mut r = Xoshiro::new(seed.wrapping_mul(15_485_863).wrapping_add((run * games + g) as u64)); let me = g % 2; let foe = 1 - me;
            let six = if me == 0 { [&teams[x].1[..], &teams[y].1[..]] } else { [&teams[y].1[..], &teams[x].1[..]] }; let b0 = Battle::new([&six[0].to_vec(), &six[1].to_vec()]);
            let mut picks = [vgc::sim::choice::TeamChoice([0, 1, 2, 3]); 2]; picks[me] = s.preview(&b0, me); picks[foe] = match &mut f { Foe::M(m, ..) => m.team_preview(&b0, foe), Foe::S(z) => z.preview(&b0, foe) };
            let mut b = metagross::preview::start(&b0, picks, r.next_u64()); let mut gr = Xoshiro::new(r.next_u64()); let mut lr = Xoshiro::new(r.next_u64()); let mut k = Known::start(&b);
            let mut of_foe = Guess::new(&pool, six[foe], picks[foe], lv, &mut lr); s.know(six[foe], &picks[foe], &mut of_foe); let of_me = Guess::new(&pool, six[me], picks[me], lv, &mut lr); let mir = Guess::new(&pool, six[foe], picks[foe], Level { sets: open as u8 as f32, back: open as u8 as f32, n: 1 }, &mut lr);
            let way = if s.listen { s.way } else { 0 }; let mut n = 0;
            while !b.ended && n < 300 { n += 1;
                let mine = s.choose(&b, me, &of_foe, &k);
                let his: Choice = match &mut f { Foe::S(z) => z.choose(&b, foe, &of_me, &k), Foe::M(m, p, _) => { let l = b.legal_choices(foe, true); if l.len() == 1 { l[0] } else {
                    // as Metagross v0.2 plays: with closed sheets, three tenths of its opponent has to guess its sets
                    let w = of_me.worlds(&b, me, &k, 6, &mut lr); let mut alts = vec![]; if !open && b.request == RequestKind::Move { for z in &w { alts.push(mir.worlds(&z.1, foe, &k, 2, &mut lr).into_iter().map(|x| x.1).collect()) } }
                    let mut se = metagross::search::Search::new(m.judge.as_mut(), p.clone(), lr.next_u64()); if !alts.is_empty() { se.blind = alts; se.trust = 0.3 } let q = se.run(&w, foe, None); metagross::search::take(&q.mix, 1.0, &mut lr) } } };
                s.observe(&b, me, his); if let Foe::S(z) = &mut f { z.observe(mine) }
                let was = b; b.choose(&mut Ctx::new(&mut gr), if me == 0 { [mine, his] } else { [his, mine] }); k.after(&was, &b);
            }
            let w0 = match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 }; let won = if me == 0 { w0 } else { 1.0 - w0 }; s.over(&b, me, &k, &picks[foe], won);
            text.push_str(&format!("{run} {g} {won} {} {way} {}\n", b.turn, s.tell.map(|x| format!("{x:.1}")).join(" ")));
        }
        if std::env::var("SHOW").is_ok() { eprintln!("run {run} weights {} | gains {}", s.weights(), s.gains()) }
        out.lock().unwrap().write_all(text.as_bytes()).unwrap();
    }); });
}
