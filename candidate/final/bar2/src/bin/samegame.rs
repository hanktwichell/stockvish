//! `samegame TEAMS`: do two builds of this program (target-cpu=native on other processors) play the same games? The player code of `bar2`, but a fixed number of steps instead of the clock, and plans drawn blindly, since a preview always ends by the clock.
//! The student against Metagross v0.2 (its entry test) and against `g3` (the final test), 6 runs of 5 games each, with its learning between games. Prints a checksum of every move for each run and one of all. NETS as for `bar2`.
#[path = "../play.rs"] #[allow(dead_code)] mod play;
#[path = "../reader.rs"] #[allow(dead_code)] mod reader;
use lab::{student::Student, *};
use metagross::player::Mg;
use play::{Eyes, Victim};
use reader::{Arm, Reader};
use std::hash::{Hash, Hasher};
use vgc::{rng::{Rng, Xoshiro}, sim::{choice::TeamChoice, Ctx}, state::*};
fn main() {
    let a: Vec<String> = std::env::args().collect(); let nets = std::env::var("NETS").unwrap(); let lab = concat!(env!("CARGO_MANIFEST_DIR"), "/../../lab/w/mg"); let teams = read_teams(&a[1]); let pool = Pool::new(&read_teams(&format!("{lab}/engine/teams/ladder/regmd-bo3.txt.gz")));
    let habit: &'static _ = Box::leak(Box::new(salamence::habit::Habit::load(&format!("{lab}/salamence/nets/habit.json")).unwrap())); let mut all = std::collections::hash_map::DefaultHasher::new(); let mut sum = [0usize; 2];
    for mg in [true, false] { for run in 0..6u64 {
        let open = run % 2 == 0; let see = if open { ":sets=1:back=0:worlds=6" } else { ":sets=0:back=0:worlds=6" }; let lv = Level { sets: open as u8 as f32, back: 0.0, n: 6 }; let mut r = Xoshiro::new(77_700 + run); let mut h = std::collections::hash_map::DefaultHasher::new();
        let mut v = if mg { Victim::M(Mg::new(&format!("mg:{lab}/metagross/nets/metagross.bin:steps=300:floor=1:pfloor=0.15"), r.next_u64()), Xoshiro::new(r.next_u64())) } else { Victim::G(Reader::new(Arm::Twin, None, &format!("{nets}/r8.bin"), &format!("{nets}/c128.bin"), "steps=300", 1000, see, habit, r.next_u64())) };
        let mut s = Student::new(&format!("st:{lab}/salamence/nets/salamence.bin:steps=600:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:learn=1:pfloor=1{see}"), r.next_u64()); let mut draw = |r: &mut Xoshiro| r.random(teams.len() as u32) as usize; let (x, y) = (draw(&mut r), draw(&mut r)); let mut n = [0usize; 2];
        for g in 0..5 { let me = g % 2; let foe = 1 - me; let six = if me == 0 { [&teams[x].1[..], &teams[y].1[..]] } else { [&teams[y].1[..], &teams[x].1[..]] }; let b0 = Battle::new([&six[0].to_vec(), &six[1].to_vec()]);
            let mut four = || { let mut p = [0u8, 1, 2, 3, 4, 5]; for i in 0..4 { p.swap(i, i + r.random(6 - i as u32) as usize) } TeamChoice([p[0], p[1], p[2], p[3]]) }; let picks = [four(), four()];
            let mut b = metagross::preview::start(&b0, picks, r.next_u64()); let mut gr = Xoshiro::new(r.next_u64()); let mut lr = Xoshiro::new(r.next_u64()); let mut k = Known::start(&b); let mut of_foe = Guess::new(&pool, six[foe], picks[foe], lv, &mut lr); s.know(six[foe], &picks[foe], &mut of_foe);
            let eyes = Eyes { of_foe: Guess::new(&pool, six[me], picks[me], lv, &mut lr), mirror: Guess::new(&pool, six[foe], picks[foe], Level { sets: open as u8 as f32, back: open as u8 as f32, n: 1 }, &mut lr), open }; let mut turns = 0;
            while !b.ended && turns < 300 { turns += 1; let mine = s.choose(&b, me, &of_foe, &k); let his = v.choose(&b, foe, &eyes, &k); format!("{mine:?}{his:?}").hash(&mut h); n[0] += 1; v.observe(&b, foe, mine); s.observe(&b, me, his); let was = b; b.choose(&mut Ctx::new(&mut gr), if me == 0 { [mine, his] } else { [his, mine] }); k.after(&was, &b) }
            let w0 = match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 }; let won = if me == 0 { w0 } else { 1.0 - w0 }; v.over(&b, foe, &k, &picks[me], six[me], 1.0 - won); s.over(&b, me, &k, &picks[foe], won); n[1] += 1 }
        let z = h.finish(); z.hash(&mut all); sum[0] += n[0]; sum[1] += n[1]; println!("{} run {run}: {} games, {} turns, {z:016x}", if mg { "metagross" } else { "g3" }, n[1], n[0]) } }
    println!("ALL {} games {} turns {:016x}", sum[1], sum[0], all.finish());
}
