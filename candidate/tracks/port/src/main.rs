//! `track1 play ARM TEAMS FOE STEPS RUNS GAMES THREADS SEED OUT`: runs of GAMES games in a row of g3 in the bench (`reader.rs`) against one engine that remembers nothing.
//! ARM: twin, learn, full, told=PREFIX (PREFIX.0 plays the even runs, PREFIX.1 the odd ones; each was fitted on the other half only). TEAMS: change (a new pair of teams every two games, both played from each side, one memory for the run: bar 1) or same (one pair for the run: bar 3; swapped in every second run). FOE: `mg:NET:...`, `sw:NET:...`, a player without a search `sal:NET:policy=1:...` (sees everything; draws its moves with floor=0), or `turn;N;MG;SAL`: the engine MG for the first N games of a run, then the player SAL.
//! Runs 0, 1, 4, 5, ... with open sheets, the others closed. Teams and first dice of a game come from its seed, run and number, so all arms meet the same. A line: run, game, points, turns, way, seconds, the reader's counts so far. Runs already in OUT are skipped. `FIRST=N`: runs N to RUNS - 1 only. `KEEP=DIR`: the turns of each run, for `fit`.
//! `track1 fit DIR PREFIX H`: from the kept turns of the twin's runs, weights and a way for the even runs from the odd ones and the other way round, and what they promise there.
mod reader;
use lab::{sal::Sw, *};
use metagross::player::Mg;
use reader::*;
use std::{io::Write, sync::{atomic::{AtomicUsize, Ordering}, Mutex}};
use vgc::{rng::{Rng, Xoshiro}, search::player::Player, sim::{choice::{Choice, SlotChoice}, Ctx}, state::*};
enum Foe { M(Mg, metagross::search::Params), S(Sw), P(Box<dyn Player>), /** the first so many games as the one, then as the other */ T(usize, Mg, metagross::search::Params, Box<dyn Player>) }
fn main() { let a: Vec<String> = std::env::args().collect(); match a[1].as_str() { "play" => play(&a[2..]), "fit" => fit(&a[2..]), x => panic!("{x}") } }
fn play(a: &[String]) {
    let e = |k: &str, d: &str| std::env::var(k).unwrap_or(d.into()); let u = |i: usize| a[i].parse::<usize>().unwrap(); let lab = concat!(env!("CARGO_MANIFEST_DIR"), "/../../lab/w/mg");
    let (steps, runs, games, threads, seed) = (u(3), u(4), u(5), u(6), u(7) as u64); let same = match a[1].as_str() { "same" => true, "change" => false, x => panic!("{x}") };
    let (arm, model) = match a[0].as_str() { "twin" => (Arm::Twin, None), "learn" => (Arm::Learn, None), "seen" => (Arm::Seen, None), "full" => (Arm::Full, None), x => { let p = x.strip_prefix("told=").unwrap(); (Arm::Told, Some([0, 1].map(|h| Model::load(&format!("{p}.{h}"))))) } };
    let audit = e("AUDIT", "0") == "1"; let (all, place, fog) = (e("ALL", "0") == "1", e("PLACE", "0") == "1", e("FOG", "0") == "1"); let nets = e("NETS", "nets"); let pv: u64 = e("PV", "300").parse().unwrap(); let teams = read_teams(&format!("{lab}/metagross/teams/dev.txt")); let pool = Pool::new(&read_teams(&format!("{lab}/engine/teams/ladder/regmd-bo3.txt.gz")));
    let habit: &'static _ = Box::leak(Box::new(salamence::habit::Habit::load(&format!("{lab}/salamence/nets/habit.json")).unwrap())); let keep = std::env::var("KEEP").ok();
    let old = std::fs::read_to_string(&a[8]).unwrap_or_default(); let done: Vec<usize> = (0..runs).filter(|r| old.lines().filter(|l| l.split(' ').next() == Some(&r.to_string())).count() == games).collect();
    let out = Mutex::new(std::fs::OpenOptions::new().create(true).append(true).open(&a[8]).unwrap()); let next = AtomicUsize::new(e("FIRST", "0").parse().unwrap());
    std::thread::scope(|sc| for _ in 0..threads { sc.spawn(|| loop {
        let run = next.fetch_add(1, Ordering::SeqCst); if run >= runs { break; } if done.contains(&run) { continue; }
        let open = run % 4 < 2; let see = if open { ":sets=1:back=0:worlds=6" } else { ":sets=0:back=0:worlds=6" };
        let pair = |z: u64| { let mut r = Xoshiro::new(seed.wrapping_mul(1_000_003).wrapping_add(z)); let x = r.random(teams.len() as u32) as usize; let mut y = r.random(teams.len() as u32 - 1) as usize; if y >= x { y += 1 } (x, y) };
        let mut r = Xoshiro::new(seed.wrapping_mul(7_919).wrapping_add(run as u64)); let mut s = Reader::new(arm, model.as_ref().map(|m| &m[run % 2]), &format!("{nets}/r8.bin"), &format!("{nets}/c128.bin"), steps, pv, see, habit, r.next_u64()); if keep.is_some() { s.keep = Some(vec![]) } s.place = place;
        let mut f = if let Some(x) = a[2].strip_prefix("turn;") { let x: Vec<&str> = x.split(';').collect(); let m = Mg::new(x[1], r.next_u64()); let p = m.p.clone(); Foe::T(x[0].parse().unwrap(), m, p, salamence::player::from_spec(x[2], r.next_u64())) } else if a[2].starts_with("sal:") { Foe::P(salamence::player::from_spec(&a[2], r.next_u64())) } else if a[2].starts_with("mg:") { let m = Mg::new(&a[2], r.next_u64()); let p = m.p.clone(); Foe::M(m, p) } else { Foe::S(Sw::new(&format!("{}{see}", a[2]), r.next_u64())) }; let begin = if let Foe::S(z) = &f { Some(z.s.belief.clone()) } else { None };
        let lv = Level { sets: open as u8 as f32, back: 0.0, n: 6 }; let mut text = String::new();
        for g in 0..games {
            let t0 = std::time::Instant::now(); let mut r = Xoshiro::new(seed.wrapping_mul(15_485_863).wrapping_add((run * games + g) as u64));
            // teams (x, y), then (y, x); the seat changes with every game of a pair and between pairs
            let (x, y) = if same { let (x, y) = pair(run as u64 / 2); if run % 2 == 1 { (y, x) } else { (x, y) } } else { let (x, y) = pair((run * games + g / 2) as u64); if g % 2 == 1 { (y, x) } else { (x, y) } }; let me = if same { g % 2 } else { (g / 2 + g) % 2 }; let foe = 1 - me;
            let six = if me == 0 { [&teams[x].1[..], &teams[y].1[..]] } else { [&teams[y].1[..], &teams[x].1[..]] }; let b0 = Battle::new([&six[0].to_vec(), &six[1].to_vec()]);
            if let (Foe::S(z), Some(b)) = (&mut f, &begin) { z.s.belief = b.clone() }
            let mut picks = [vgc::sim::choice::TeamChoice([0, 1, 2, 3]); 2]; picks[me] = s.preview(&b0, me, open); picks[foe] = match &mut f { Foe::T(n, m, _, _) if g < *n => m.team_preview(&b0, foe), Foe::M(m, _) => m.team_preview(&b0, foe), Foe::S(z) => z.preview(&b0, foe), Foe::P(z) | Foe::T(_, _, _, z) => z.team_preview(&b0, foe) };
            let mut b = metagross::preview::start(&b0, picks, r.next_u64()); let mut gr = Xoshiro::new(r.next_u64()); let mut lr = Xoshiro::new(r.next_u64()); let mut k = Known::start(&b);
            let of_foe = Guess::new(&pool, six[foe], picks[foe], lv, &mut lr); let of_me = Guess::new(&pool, six[me], picks[me], lv, &mut lr); let mir = Guess::new(&pool, six[foe], picks[foe], Level { sets: open as u8 as f32, back: open as u8 as f32, n: 1 }, &mut lr);
            let way = s.m.way; let mut n = 0;
            while !b.ended && n < 300 { n += 1;
                let mine = s.choose(&b, me, &of_foe, &k);
                let his: Choice = match &mut f { Foe::S(z) => z.choose(&b, foe, &of_me, &k), Foe::P(z) => z.choose(&b, foe), Foe::T(n, _, _, z) if g >= *n => z.choose(&b, foe), Foe::M(m, p) | Foe::T(_, m, p, _) => { let l = b.legal_choices(foe, true); if l.len() == 1 { l[0] } else {
                    // as Metagross v0.2 plays: with closed sheets, three tenths of its opponent has to guess its sets
                    let w = of_me.worlds(&b, me, &k, 6, &mut lr); let mut alts = vec![]; if !open && b.request == RequestKind::Move { for z in &w { alts.push(mir.worlds(&z.1, foe, &k, 2, &mut lr).into_iter().map(|x| x.1).collect()) } }
                    let mut se = metagross::search::Search::new(m.judge.as_mut(), p.clone(), lr.next_u64()); if !alts.is_empty() { se.blind = alts; se.trust = 0.3 } let q = se.run(&w, foe, None); metagross::search::take(&q.mix, 1.0, &mut lr) } } };
                if let Foe::S(z) = &mut f { z.observe(mine) }
                let was = b; let mut log = vec![]; { let c = if me == 0 { [mine, his] } else { [his, mine] }; if matches!(arm, Arm::Seen | Arm::Twin) { b.choose(&mut Ctx::with_log(&mut gr, &mut log), c) } else { b.choose(&mut Ctx::new(&mut gr), c) }; } if audit && was.request == RequestKind::Move { let n = |s: usize| { let side = &was.sides[s]; (0..side.n as usize).map(|i| format!("{{\"name\":\"{}\",\"ability\":\"{}\",\"at\":{}}}", side.mons[i].name(), vgc::dex::dex().ability(side.mons[i].ability).name, side.active.iter().position(|&a| a as usize == i && side.mons[i].hp > 0).map_or(-1, |x| x as i32))).collect::<Vec<_>>().join(",") }; let t = [0, 1].map(|q| { let (_, a, aim) = reader::act(&was, foe, q, &his.slots[q]); format!("{} {aim} {}", if a < 9999 { vgc::dex::dex().mv(a as _).name.clone() } else { a.to_string() }, matches!(his.slots[q], SlotChoice::Move { mega: true, .. })) }); println!("{{\"foe\":{foe},\"p1\":[{}],\"p2\":[{}],\"true\":{t:?},\"shown\":{:?},\"log\":{log:?}}}", n(0), n(1), reader::shown(&was, foe, &his, &log, false).0.map(|x| format!("{x:?}"))); }
                // FOG=1, a check for leaks: what the log doesn't show is swapped for another choice that would have shown the same; the games must not change by a hair
                let told = if fog && was.request == RequestKind::Move { let t = reader::shown(&was, foe, &his, &log, all); let l: Vec<Choice> = was.legal_choices(foe, false).into_iter().filter(|c| *c != his && reader::shown(&was, foe, c, &log, all) == t).collect(); FOGGED[l.is_empty() as usize].fetch_add(1, Ordering::Relaxed); if l.is_empty() { his } else { l[(g * 31 + n * 7) % l.len()] } } else { his };
                s.saw(&was, me, told, &log, all); k.after(&was, &b);
            }
            let w0 = match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 }; let won = if me == 0 { w0 } else { 1.0 - w0 }; s.over(&b, me, &k, &picks[foe], six[foe], won);
            text.push_str(&format!("{run} {g} {won} {} {way} {:.1} {} | {} | {}\n", b.turn, t0.elapsed().as_secs_f64(), s.tell.map(|x| format!("{x:.1}")).join(" "), s.gain.map(|x| format!("{x:.2}")).join(" "), s.log.map(|x| x.to_string()).join(" ")));
        }
        if let (Some(d), Some(t)) = (&keep, &s.keep) { save(&format!("{d}/{run}.turns"), t) }
        out.lock().unwrap().write_all(text.as_bytes()).unwrap();
    }); });
    if fog { eprintln!("swapped {} replies, no other for {}", FOGGED[0].load(Ordering::Relaxed), FOGGED[1].load(Ordering::Relaxed)) }
}
/// turns whose reply was swapped for another that looks the same, and those with no such other
static FOGGED: [AtomicUsize; 2] = [AtomicUsize::new(0), AtomicUsize::new(0)];
fn save(f: &str, t: &[Turn]) {
    let mut o: Vec<u8> = vec![]; let mut p = |x: u32| o.extend(x.to_le_bytes());
    for z in t { p(z.x.len() as u32); p(z.y as u32); p(z.safe.len() as u32); for x in &z.x { for v in x.f { p(v.to_bits()) } p(x.own.len() as u32); for v in &x.own { p(*v) } } for v in z.safe.iter().chain(&z.pay) { p(v.to_bits()) } }
    std::fs::write(f, o).unwrap()
}
fn load(f: &std::path::Path) -> Vec<Turn> {
    let d = std::fs::read(f).unwrap(); let mut i = d.chunks_exact(4).map(|x| u32::from_le_bytes(x.try_into().unwrap())); let mut o = vec![];
    while let Some(k) = i.next() { let y = i.next().unwrap() as usize; let n = i.next().unwrap() as usize; let x = (0..k).map(|_| { let f = [0; F].map(|_| f32::from_bits(i.next().unwrap())); let c = i.next().unwrap(); Opt { f, own: (0..c).map(|_| i.next().unwrap()).collect() } }).collect(); let safe = (0..n).map(|_| f32::from_bits(i.next().unwrap())).collect(); let pay = (0..n * k as usize).map(|_| f32::from_bits(i.next().unwrap())).collect(); o.push(Turn { x, y, part: vec![], safe, pay }) }
    o
}
fn fit(a: &[String]) {
    let mut runs: Vec<(usize, Vec<Turn>)> = std::fs::read_dir(&a[0]).unwrap().map(|x| x.unwrap().path()).filter(|x| x.extension().map_or(false, |e| e == "turns")).map(|f| (f.file_stem().unwrap().to_str().unwrap().parse().unwrap(), load(&f))).collect(); runs.sort_by_key(|x| x.0); let h: usize = a[2].parse().unwrap();
    let games: f64 = std::env::var("GAMES").ok().and_then(|x| x.parse().ok()).unwrap_or(100.0);
    let of = |t: &dyn Fn(usize) -> bool| -> Vec<&Turn> { runs.iter().filter(|x| t(x.0)).flat_map(|x| &x.1).collect() }; let count = |t: &dyn Fn(usize) -> bool| runs.iter().filter(|x| t(x.0)).count() as f64;
    let teach = |t: &[&Turn]| { let mut m = Model::new(h); m.fit(t, 400); m };
    let read = |m: &Model, t: &[&Turn]| { let mut g = [0f64; WAYS]; let mut l = [0f64; 4]; for z in t { let (_, w) = m.ways(z); for (a, x) in g.iter_mut().zip(&w[z.y]) { *a += *x as f64 } let q = m.chances(&z.x); let e: Vec<f32> = z.x.iter().map(|x| x.f[4].exp()).collect(); let s: f32 = e.iter().sum(); l[0] += (e[z.y] / s).max(1e-3).ln() as f64; l[1] += q[z.y].max(1e-3).ln() as f64; l[2] += (top(&e) == z.y) as u8 as f64; l[3] += (top(&q) == z.y) as u8 as f64 } (g, l.map(|x| x / t.len() as f64)) };
    for p in 0..2usize {
        // the way comes from the teaching half alone, each quarter read with what the other taught
        let mut g = [0f64; WAYS]; for q in 0..2 { let m = teach(&of(&|r| r % 2 != p && r / 4 % 2 != q)); for (x, y) in g.iter_mut().zip(read(&m, &of(&|r| r % 2 != p && r / 4 % 2 == q)).0) { *x += y } }
        let mut m = teach(&of(&|r| r % 2 != p)); m.way = (0..WAYS).max_by(|&x, &y| g[x].total_cmp(&g[y]).then(y.cmp(&x))).unwrap(); m.save(&format!("{}.{p}", a[1]));
        let (g, l) = read(&m, &of(&|r| r % 2 == p)); let n = count(&|r| r % 2 == p) * games;
        println!("half {p}: way {}; on the other half, never seen: log chance {:.3} -> {:.3}, first guess right {:.3} -> {:.3}; points a game by our own search's reckoning, by way: {}", m.way, l[0], l[1], l[2], l[3], g.iter().map(|x| format!("{:.2}", 100.0 * x / n)).collect::<Vec<_>>().join(" "));
    }
}
