//! `twobuilds TEAMS RUNS THREADS STEPS`: RUNS runs of 10 games in a row of the candidate as bar 2 plays it (`Reader`, its networks, its learning between games) against the student, one pair of teams a run, sides swapped every game, half the runs with open sheets. No clock anywhere: STEPS search steps a move, and previews by the fixed number of searches that `run.sh` writes into this test's copy of the preview.
//! Prints for each run a checksum of every preview and every move of both players, and one of all. No score. NETS as for `bar2`.
#[path = "../../bar2/src/play.rs"] #[allow(dead_code)] mod play;
#[path = "../../bar2/src/reader.rs"] #[allow(dead_code)] mod reader;
use lab::{student::Student, *};
use play::{Eyes, Victim};
use reader::{Arm, Reader};
use std::{hash::{Hash, Hasher}, sync::{atomic::{AtomicU64, Ordering}, Mutex}};
use vgc::{rng::{Rng, Xoshiro}, sim::Ctx, state::*};
fn main() {
    let a: Vec<String> = std::env::args().collect(); let u = |i: usize| a[i].parse::<u64>().unwrap(); let (runs, threads, steps) = (u(2), u(3), u(4)); let nets = std::env::var("NETS").unwrap(); let lab = concat!(env!("CARGO_MANIFEST_DIR"), "/../../lab/w/mg");
    let teams = read_teams(&a[1]); let pool = Pool::new(&read_teams(&format!("{lab}/engine/teams/ladder/regmd-bo3.txt.gz"))); let habit: &'static _ = Box::leak(Box::new(salamence::habit::Habit::load(&format!("{lab}/salamence/nets/habit.json")).unwrap()));
    let next = AtomicU64::new(0); let out = Mutex::new(vec![]);
    std::thread::scope(|sc| for _ in 0..threads { sc.spawn(|| loop {
        let run = next.fetch_add(1, Ordering::SeqCst); if run >= runs { break }
        let open = run % 2 == 0; let see = if open { ":sets=1:back=0:worlds=6" } else { ":sets=0:back=0:worlds=6" }; let lv = Level { sets: open as u8 as f32, back: 0.0, n: 6 }; let mut r = Xoshiro::new(78_800 + run); let mut h = std::collections::hash_map::DefaultHasher::new();
        let mut v = Victim::G(Reader::new(Arm::Twin, None, &format!("{nets}/r8.bin"), &format!("{nets}/c128.bin"), &format!("steps={steps}"), 1000, see, habit, r.next_u64()));
        let mut s = Student::new(&format!("st:{lab}/salamence/nets/salamence.bin:steps=300:pv=1000:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:learn=1:pfloor=1{see}"), r.next_u64()); let draw = |r: &mut Xoshiro| r.random(teams.len() as u32) as usize; let (x, y) = (draw(&mut r), draw(&mut r)); let mut n = [0usize; 3];
        for g in 0..10 { let me = g % 2; let foe = 1 - me; let six = if me == 0 { [&teams[x].1[..], &teams[y].1[..]] } else { [&teams[y].1[..], &teams[x].1[..]] }; let b0 = Battle::new([&six[0].to_vec(), &six[1].to_vec()]);
            let (mine, his) = (s.preview(&b0, me), v.preview(&b0, foe, open)); format!("{:?}{:?}", mine.0, his.0).hash(&mut h); let picks = if me == 0 { [mine, his] } else { [his, mine] };
            let mut b = metagross::preview::start(&b0, picks, r.next_u64()); let mut gr = Xoshiro::new(r.next_u64()); let mut lr = Xoshiro::new(r.next_u64()); let mut k = Known::start(&b); let mut of_foe = Guess::new(&pool, six[foe], picks[foe], lv, &mut lr); s.know(six[foe], &picks[foe], &mut of_foe);
            let eyes = Eyes { of_foe: Guess::new(&pool, six[me], picks[me], lv, &mut lr), mirror: Guess::new(&pool, six[foe], picks[foe], Level { sets: open as u8 as f32, back: open as u8 as f32, n: 1 }, &mut lr), open }; let (mut turns, mut met) = (0, false);
            while !b.ended && turns < 300 { turns += 1; let mine = s.choose(&b, me, &of_foe, &k); let his = v.choose(&b, foe, &eyes, &k); format!("{mine:?}{his:?}").hash(&mut h); n[0] += 1; v.observe(&b, foe, mine); s.observe(&b, me, his); let was = b; b.choose(&mut Ctx::new(&mut gr), if me == 0 { [mine, his] } else { [his, mine] }); k.after(&was, &b);
                met |= (0..2).any(|q| b.sides[q].mons.iter().any(|m| m.vol.leech_seed.is_some() || m.vol.partial_trap > 0 || m.vol.curse || m.vol.destiny_bond)) }
            n[2] += met as usize; let w0 = match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 }; let won = if me == 0 { w0 } else { 1.0 - w0 }; v.over(&b, foe, &k, &picks[me], six[me], 1.0 - won); s.over(&b, me, &k, &picks[foe], won); n[1] += 1 }
        out.lock().unwrap().push((run, open, n, h.finish())); }); });
    let mut o = out.into_inner().unwrap(); o.sort(); let mut all = std::collections::hash_map::DefaultHasher::new(); let mut t = [0usize; 3];
    for (run, open, n, z) in o { z.hash(&mut all); for i in 0..3 { t[i] += n[i] } println!("run {run} {}: {} games, {} choices, {z:016x}", if open { "open" } else { "closed" }, n[1], n[0]) }
    println!("ALL {} games, {} choices, {:016x} (in {} games a Leech Seed, binding move, Curse or Destiny Bond was in place)", t[1], t[0], all.finish(), t[2]);
}
