//! `learn NET TEAMS OUT.rec GAMES THREADS SEED [key=value ...]`: games from which the exploiter's own judge of positions learns to beat one frozen opponent (E1b of bar 2). `NETS` holds the victim's `r8.bin` and `c128.bin`; `VICTIM_NET=FILE` in it: another victim, for trying this out.
//! The learner is the copy exploiter with NET as its own network, the victim `g3` with its own dice and its likeliest moves. Keys: `steps` 100 of the victim, `own` 150 of the learner, `pv` 250 ms of each preview, `know` 0.65: in that share of its decisions the learner is told the victim's real move or plan, as
//! a copy that was asked would mostly have said it (asking costs a search each time; this doesn't); `eps` 0.04 moves drawn blindly; `trust` 0.75; `td` 0.9: the value target goes back from the result, mixed a tenth a turn with what the learner's search said; `more=FILE:SHARE`: teams from there with that share.
//! Every turn is one of Salamence's training records: for the learner's side its search's mix, for the victim's side the move it really made. Whole games only. The last line gives the learner's score, which is the test of NET: it was trained on earlier games only.
#[path = "../play.rs"] mod play;
#[path = "../reader.rs"] #[allow(dead_code)] mod reader;
use lab::*;
use play::{Copy, Eyes, Victim};
use reader::{Arm, Reader};
use salamence::rec;
use std::{io::Write, sync::{atomic::{AtomicUsize, Ordering}, Mutex}, time::Instant};
use vgc::{rng::{Rng, Xoshiro}, sim::{choice::{Choice, TeamChoice}, Ctx}, state::*};
fn main() {
    let a: Vec<String> = std::env::args().collect(); if a.len() < 7 { eprintln!("learn NET TEAMS OUT.rec GAMES THREADS SEED [key=value ...]"); std::process::exit(2) }
    let get = |k: &str, d: f64| a.iter().skip(7).find_map(|x| x.strip_prefix(&format!("{k}="))).map_or(d, |x| x.parse().unwrap()); let nets = std::env::var("NETS").unwrap(); let foe_net = std::env::var("VICTIM_NET").unwrap_or("r8.bin".into());
    let (games, threads, seed): (usize, usize, u64) = (a[4].parse().unwrap(), a[5].parse().unwrap(), a[6].parse().unwrap()); let (steps, own, pv, know, eps, trust, td) = (get("steps", 100.0) as usize, get("own", 150.0) as usize, get("pv", 250.0) as u64, get("know", 0.65), get("eps", 0.04), get("trust", 0.75), get("td", 0.9) as f32);
    let teams = read_teams(&a[2]); let more: Vec<(Vec<_>, f64)> = a.iter().skip(7).filter_map(|x| x.strip_prefix("more=")).map(|x| { let (f, s) = x.rsplit_once(':').unwrap(); (read_teams(f), s.parse().unwrap()) }).collect();
    let lab = concat!(env!("CARGO_MANIFEST_DIR"), "/../../lab/w/mg"); let pool = Pool::new(&read_teams(&format!("{lab}/engine/teams/ladder/regmd-bo3.txt.gz"))); let habit: &'static _ = Box::leak(Box::new(salamence::habit::Habit::load(&format!("{lab}/salamence/nets/habit.json")).unwrap()));
    let out = Mutex::new(std::io::BufWriter::with_capacity(1 << 22, std::fs::File::create(&a[3]).unwrap())); let next = AtomicUsize::new(0); let sum = Mutex::new([0f64; 6]); let t0 = Instant::now();
    std::thread::scope(|sc| for _ in 0..threads { sc.spawn(|| { let mut held: [Option<(Victim, Copy, u32)>; 2] = [None, None]; loop {
        let g = next.fetch_add(1, Ordering::SeqCst); if g >= games { break } let mut r = Xoshiro::new(seed.wrapping_mul(1_000_003).wrapping_add(g as u64)); let open = r.random(2) == 0; let lv = Level { sets: open as u8 as f32, back: 0.0, n: 6 }; let see = if open { ":sets=1:back=0:worlds=6" } else { ":sets=0:back=0:worlds=6" };
        // the victim's memory is by the opponent's six, which hardly ever comes twice here; both start afresh after 100 games, so that it doesn't grow
        if held[open as usize].as_ref().is_none_or(|x| x.2 >= 100) { let mut v = || Victim::G(Reader::new(Arm::Twin, None, &format!("{nets}/{foe_net}"), &format!("{nets}/c128.bin"), &format!("steps={steps}"), pv, see, habit, r.next_u64())); let (x, y) = (v(), v()); held[open as usize] = Some((x, Copy::new(&format!(":asks=0:pvasks=0:trust={trust}:steps={own}"), y, &a[1], &format!("{nets}/c128.bin"), 10_000, pv, r.next_u64()), 0)) }
        let (v, s, n) = held[open as usize].as_mut().unwrap(); *n += 1; let mut team = || { let mut u = r.next_f64(); for (t, w) in &more { if u < *w { return &t[r.random(t.len() as u32) as usize].1 } u -= w } &teams[r.random(teams.len() as u32) as usize].1 };
        let six = [team(), team()]; let me = g % 2; let foe = 1 - me; let b0 = Battle::new([six[0], six[1]]); let mut picks = [TeamChoice([0, 1, 2, 3]); 2]; picks[foe] = v.preview(&b0, foe, open); s.hint4 = (r.next_f64() < know).then_some(picks[foe]); picks[me] = s.preview(&b0, me, open);
        let mut b = metagross::preview::start(&b0, picks, r.next_u64()); let mut gr = Xoshiro::new(r.next_u64()); let mut lr = Xoshiro::new(r.next_u64()); let mut k = Known::start(&b);
        let of_foe = Guess::new(&pool, six[foe], picks[foe], Level { sets: 1.0, ..lv }, &mut lr); let eyes = Eyes { of_foe: Guess::new(&pool, six[me], picks[me], lv, &mut lr), mirror: Guess::new(&pool, six[foe], picks[foe], Level { sets: open as u8 as f32, back: open as u8 as f32, n: 1 }, &mut lr), open };
        let mut hist: Vec<(Battle, [Vec<(Choice, f32)>; 2], f32)> = vec![]; let mut turns = 0;
        while !b.ended && turns < 200 { turns += 1; let l = [0, 1].map(|x| b.legal_choices(x, false)); let his = v.choose(&b, foe, &eyes, &k); s.hint = (r.next_f64() < know).then_some(his); s.last = None; let mut mine = s.choose(&b, me, &of_foe, &eyes, &k); s.hint = None;
            if let Some((mix, val)) = s.last.take() { let mut m = [vec![], vec![]]; m[me] = mix; if l[foe].len() > 1 { m[foe] = vec![(his, 1.0)] } hist.push((b, m, if me == 0 { val } else { 1.0 - val })) }
            if l[me].len() > 1 && r.next_f64() < eps { mine = l[me][r.random(l[me].len() as u32) as usize] }
            v.observe(&b, foe, mine); s.v.observe(&b, foe, mine); let was = b; b.choose(&mut Ctx::new(&mut gr), if me == 0 { [mine, his] } else { [his, mine] }); k.after(&was, &b) }
        if !b.ended { continue } let y = match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 }; let won = if me == 0 { y } else { 1.0 - y }; v.over(&b, foe, &k, &picks[me], six[me], 1.0 - won); if let Victim::G(q) = &mut s.v { q.plan = picks[foe] } s.v.over(&b, foe, &k, &picks[me], six[me], 1.0 - won);
        let mut goal: Vec<f32> = hist.iter().map(|x| x.2).collect(); let mut z = y; for v in goal.iter_mut().rev() { z = (1.0 - td) * *v + td * z; *v = z } let mut buf = vec![]; let mut e = [1.0, won as f64, 0.0, 0.0, b.turn as f64, 0.0];
        for ((q, m, val), goal) in hist.iter().zip(goal) { let at = salamence::enc::places(q); let mut alive = [255u8; 8]; for s in 0..2 { for i in 0..4 { if at[s][i] != salamence::enc::EMPTY { alive[s * 4 + i] = b.sides[s].mons[at[s][i] as usize].alive() as u8 } } }
            let ok = rec::write(q, &rec::Target { mix: [0, 1].map(|s| (!m[s].is_empty()).then_some(&m[s][..])), single: [[None; 2]; 2], value: goal, outcome: y, group: (seed as u32).wrapping_mul(97_003).wrapping_add(g as u32), turn: q.turn.min(255) as u8, weight: 1.0, alive }, &mut buf).unwrap(); e[2] += ok as u8 as f64; e[3] += ((val - y) as f64).powi(2) }
        out.lock().unwrap().write_all(&buf).unwrap(); let mut t = sum.lock().unwrap(); for i in 0..6 { t[i] += e[i] }
        if t[0] as usize % 1000 == 0 { eprintln!("{} games, {:.2} a second", t[0], t[0] / t0.elapsed().as_secs_f64()) } } }); });
    out.into_inner().unwrap().flush().unwrap(); let t = sum.into_inner().unwrap(); let p = t[1] / t[0];
    println!("{} games, the learner {:.2} ± {:.2}, {} records, {:.1} turns, {:.2} games a second; squared error of its search's value {:.4}", t[0], 100.0 * p, 196.0 * (p * (1.0 - p) / t[0]).sqrt(), t[2], t[4] / t[0], t[0] / t0.elapsed().as_secs_f64(), t[3] / t[2]);
}
