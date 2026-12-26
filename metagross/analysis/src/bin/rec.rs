//! Metagross against Salamence inside the simulator with a full record of every move decision, for the study in
//! `analysis/README.md`. `rec A B PAIRS THREADS SEED TEAMS OUT [same] [ref=R] [x=1]`
//! A is an `mg:` spec, B a `sal:` spec (as the panel's). One line of JSON per finished pair is appended to OUT; pairs
//! already there are skipped. `$REC_SECS`: start no new pair after this many seconds.
//! Per move decision: the position in short (actives, HP, who is left, field), the choice in words, the chooser's
//! searched win chance and, with `x=1`, what the OTHER engine would have played in the same seat at the same steps.
//! With `ref=R`, two referees (Metagross's search and Salamence's, R steps each, wide root menus) give the win chance
//! of the choice played and of the other engine's choice against the referee's own strategy for the opponent.
//! Measuring only: nothing is trained on these games and no Salamence code or weights enter Metagross.
use metagross::player::Mg;
use salamence::player::Sal;
use std::io::Write;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use std::time::Instant;
use vgc::dex::dex;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::random_preview;
use vgc::sim::choice::{Choice, SlotChoice, TeamChoice};
use vgc::sim::Ctx;
use vgc::state::*;

/// What a search found: the choice it would play, its win chance, and each root choice with its share and its worth.
struct Out { c: Choice, v: f32, menu: Vec<(Choice, f32, f32)>, /** the opponent's strategy in the search's eyes */ foe: Vec<(Choice, f32)> }
fn mg_search(m: &mut Mg, b: &Battle, side: usize, seed: u64) -> Out {
    let f = metagross::search::Search::new(m.judge.as_mut(), m.p.clone(), seed).run(&[(1.0, *b)], side, None);
    let c = m.pick(&f);
    let menu = f.mix.iter().enumerate().map(|(i, x)| (x.0, x.1, f.each.get(i).copied().unwrap_or(f32::NAN))).collect();
    Out { c, v: f.value, menu, foe: f.theirs.first().cloned().unwrap_or_default() }
}
/// `learn`: keep what the search says of the opponent's types for `observe` (the playing Salamence only).
fn sal_search(s: &mut Sal, b: &Battle, side: usize, seed: u64, seen: Option<&mut Vec<Vec<(Choice, [f32; 4])>>>) -> Out {
    let mut p = s.p.clone(); p.types = s.belief.types();
    let f = salamence::search::Search::new(s.net, &mut s.st, p, seed).run(&[(1.0, *b)], side, None);
    let c = salamence::search::take(&f.mix, 1.0, &mut Xoshiro::new(seed));
    let menu = f.mix.iter().enumerate().map(|(i, x)| (x.0, x.1, f.each.get(i).copied().unwrap_or(f32::NAN))).collect();
    let foe = f.theirs.first().cloned().unwrap_or_default();
    if let Some(z) = seen { *z = f.types }
    Out { c, v: f.value, menu, foe }
}
fn worth(o: &Out, c: Choice) -> f32 { o.menu.iter().find(|x| x.0 == c).map_or(f32::NAN, |x| x.2) }
fn best(o: &Out) -> f32 { o.menu.iter().map(|x| x.2).filter(|x| !x.is_nan()).fold(f32::MIN, f32::max) }
fn num(x: f32) -> String { if x.is_nan() || x == f32::MIN { "null".into() } else { format!("{x:.4}") } }

fn mon_name(m: &Mon) -> String { dex().sp(m.species).name.replace('"', "") }
/// A choice in words: per slot `Species|move name|target|mega` (target: a foe's species, `ally`, or empty) or `Species|switch|Incoming`.
fn words(b: &Battle, side: usize, c: &Choice) -> String {
    let mut parts = vec![];
    for slot in 0..2 {
        let Some(m) = b.mon(Pos::new(side, slot)) else { parts.push("\"\"".to_string()); continue };
        let me = mon_name(m);
        parts.push(match c.slots[slot] {
            SlotChoice::Pass => format!("\"{me}|pass\""),
            SlotChoice::Switch(i) => format!("\"{me}|switch|{}\"", mon_name(&b.sides[side].mons[i as usize])),
            SlotChoice::Move { slot: ms, target, mega } => {
                let name = if ms < 4 { dex().mv(m.moves[ms as usize]).name.clone() } else { "Struggle".into() };
                let t = if target > 0 { b.mon(Pos::new(1 - side, (target - 1) as usize)).map_or("empty".into(), mon_name) } else if target < 0 { "ally".into() } else { String::new() };
                format!("\"{me}|{name}|{t}{}\"", if mega { "|mega" } else { "" })
            }
        });
    }
    format!("[{}]", parts.join(","))
}
/// The position in short, side 0 first: actives `[species, hp per cent, status?]`, the bench's hp per cent, then the field.
fn short(b: &Battle) -> String {
    let side = |s: usize| {
        let sd = &b.sides[s];
        let act: Vec<String> = (0..2).map(|k| b.mon(Pos::new(s, k)).map_or("null".into(), |m| format!("[\"{}\",{},{}]", mon_name(m), (100 * m.hp as u32 / m.maxhp.max(1) as u32), (m.status != vgc::dex::Status::None) as u8))).collect();
        let bench: Vec<String> = (0..sd.n as usize).filter(|&i| !sd.active.contains(&(i as u8))).map(|i| { let m = &sd.mons[i]; format!("[\"{}\",{}]", mon_name(m), if m.fainted { 0 } else { 100 * m.hp as u32 / m.maxhp.max(1) as u32 }) }).collect();
        format!("{{\"act\":[{}],\"bench\":[{}],\"tw\":{},\"mega\":{}}}", act.join(","), bench.join(","), sd.cond.tailwind, sd.mega_used as u8)
    };
    format!("{{\"s\":[{},{}],\"tr\":{},\"w\":{}}}", side(0), side(1), b.field.trick_room, b.field.weather as u8)
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    if a.len() < 8 { eprintln!("rec A B PAIRS THREADS SEED TEAMS OUT [same] [ref=R] [x=1]"); std::process::exit(2); }
    let (pairs, threads, seed): (usize, usize, u64) = (a[3].parse().unwrap(), a[4].parse().unwrap(), a[5].parse().unwrap());
    let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[6]).unwrap()).unwrap();
    let same = a[8..].iter().any(|x| x == "same");
    let refn: usize = a[8..].iter().find_map(|x| x.strip_prefix("ref=")).map_or(0, |x| x.parse().unwrap());
    let vars: Vec<String> = a[8..].iter().find_map(|x| x.strip_prefix("var=")).map_or(vec![], |x| x.split(';').map(|k| format!("{}:{k}", a[1])).collect());
    let cross = vars.is_empty() && (refn > 0 || a[8..].iter().any(|x| x == "x=1"));
    let limit: f64 = std::env::var("REC_SECS").ok().and_then(|x| x.parse().ok()).unwrap_or(f64::MAX);
    let mut done = vec![false; pairs];
    let mut sum = (0.0, 0usize);
    for l in std::fs::read_to_string(&a[7]).unwrap_or_default().lines() {
        let num = |k: &str| l.split(k).nth(1).and_then(|x| x.split(|c| c == ',' || c == '}').next()).and_then(|x| x.parse::<f64>().ok());
        if let (Some(g), Some(s)) = (num("\"g\":"), num("\"score\":")) { if (g as usize) < pairs && !done[g as usize] { done[g as usize] = true; sum.0 += s; sum.1 += 1; } }
    }
    // the specs of the players that only look: the other engine in the seat (same settings as the one playing) and the referees
    let strip = |s: &str| s.split(':').filter(|k| !k.starts_with("steps=") && !k.starts_with("ms=") && !k.starts_with("floor=")).collect::<Vec<_>>().join(":");
    let (rm, rs) = (format!("{}:steps={refn}:mine=24:theirs=20:floor=1", strip(&a[1])), format!("{}:steps={refn}", strip(&a[2])));
    let head = format!("{{\"a\":\"{}\",\"b\":\"{}\",\"seed\":{},\"same\":{},\"ref\":{}", a[1], a[2], seed, same, refn);
    let next = AtomicUsize::new(0);
    let sum = Mutex::new(sum);
    let t0 = Instant::now();
    std::thread::scope(|sc| for _ in 0..threads { let (next, teams, a, done, sum, head, rm, rs, vars) = (&next, &teams, &a, &done, &sum, &head, &rm, &rs, &vars); sc.spawn(move || {
        loop {
            let g = next.fetch_add(1, Ordering::SeqCst);
            if g >= pairs || t0.elapsed().as_secs_f64() > limit { break; }
            if done[g] { continue; }
            let mut r = Xoshiro::new(seed.wrapping_mul(7_919).wrapping_add(g as u64));
            let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
            let fours = [random_preview(teams[x].1.len(), &mut r), random_preview(teams[y].1.len(), &mut r)];
            let mut score = 0.0;
            let mut games = vec![];
            for game in 0..2 {
                // game 0: A (Metagross) has team x and is side 0; game 1: A has team y and is side 1
                let am = game; // A's side
                let mut m = Mg::new(&a[1], r.next_u64());
                let mut s = Sal::new(&a[2], r.next_u64());
                let (mut xm, mut xs) = (Mg::new(&a[1], r.next_u64()), Sal::new(&a[2], r.next_u64()));
                let (mut fm, mut fs) = (Mg::new(rm, r.next_u64()), Sal::new(rs, r.next_u64()));
                let mut sr = Xoshiro::new(r.next_u64());
                let mut vm: Vec<Mg> = vars.iter().map(|v| Mg::new(v, r.next_u64())).collect();
                let b0 = Battle::new([&teams[x].1, &teams[y].1]);
                let (p0, p1): (TeamChoice, TeamChoice) = if same { (fours[0], fours[1]) } else {
                    use vgc::search::player::Player;
                    if am == 0 { (m.team_preview(&b0, 0), s.team_preview(&b0, 1)) } else { (s.team_preview(&b0, 0), m.team_preview(&b0, 1)) } };
                let mut b = b0;
                let mut gr = Xoshiro::new(r.next_u64());
                b.team_preview(&mut Ctx::new(&mut gr), [p0, p1]);
                let mut n = 0;
                let mut dec: Vec<String> = vec![];
                let mut opp: Vec<String> = vec![];
                let mut seen: Vec<Vec<(Choice, [f32; 4])>> = vec![];
                while !b.ended && n < 300 {
                    n += 1;
                    let mut ch = [Choice::PASS; 2];
                    let mut foes: [Option<Vec<(Choice, f32)>>; 2] = [None, None];
                    let pos = if b.request == RequestKind::Move { short(&b) } else { String::new() };
                    for side in 0..2 {
                        let is_m = side == am;
                        let l = b.legal_choices(side, is_m);
                        if l.len() == 1 { ch[side] = l[0]; continue; }
                        let o = if is_m { mg_search(&mut m, &b, side, sr.next_u64()) } else { sal_search(&mut s, &b, side, sr.next_u64(), Some(&mut seen)) };
                        ch[side] = o.c;
                        if b.request != RequestKind::Move { continue; }
                        foes[side] = Some(o.foe.clone());
                        let top = o.menu.iter().map(|x| x.1).fold(0.0, f32::max);
                        let live = o.menu.iter().filter(|x| x.1 >= 0.15).count();
                        let mut d = format!("{{\"t\":{},\"who\":{},\"n\":{},\"v\":{:.4},\"c\":{},\"top\":{:.3},\"live\":{}", b.turn, (!is_m) as u8, l.len(), o.v, words(&b, side, &o.c), top, live);
                        // variants of Metagross in its own seat, judged by Salamence's referee (and ours): [same choice, worth by Salamence's referee, by ours]
                        if is_m && !vm.is_empty() && o.v > 0.03 && o.v < 0.97 {
                            let fs_o = sal_search(&mut fs, &b, side, sr.next_u64(), None);
                            let fm_o = mg_search(&mut fm, &b, side, sr.next_u64());
                            d += &format!(",\"rs\":[{:.4},{},{}],\"rm\":[{:.4},{},{}],\"vars\":[", fs_o.v, num(worth(&fs_o, o.c)), num(best(&fs_o)), fm_o.v, num(worth(&fm_o, o.c)), num(best(&fm_o)));
                            for (k, v) in vm.iter_mut().enumerate() {
                                let vo = mg_search(v, &b, side, sr.next_u64());
                                d += &format!("{}[{},{},{}]", if k > 0 { "," } else { "" }, (vo.c == o.c) as u8, num(worth(&fs_o, vo.c)), num(worth(&fm_o, vo.c)));
                            }
                            d += "]";
                        }
                        // the others look only while the game is open
                        if cross && o.v > 0.03 && o.v < 0.97 {
                            let xo = if is_m { sal_search(&mut xs, &b, side, sr.next_u64(), None) } else { mg_search(&mut xm, &b, side, sr.next_u64()) };
                            let so = if is_m { mg_search(&mut xm, &b, side, sr.next_u64()) } else { sal_search(&mut xs, &b, side, sr.next_u64(), None) };
                            d += &format!(",\"self\":{},\"sv\":{:.4}", (so.c == o.c) as u8, so.v);
                            d += &format!(",\"x\":{},\"xv\":{:.4},\"same\":{},\"xin\":{}", words(&b, side, &xo.c), xo.v, (xo.c == o.c) as u8, num(worth(&o, xo.c)));
                            if refn > 0 {
                                for (k, f) in [("rm", mg_search(&mut fm, &b, side, sr.next_u64())), ("rs", sal_search(&mut fs, &b, side, sr.next_u64(), None))] {
                                    d += &format!(",\"{k}\":[{:.4},{},{},{},{}]", f.v, num(worth(&f, o.c)), num(worth(&f, xo.c)), num(best(&f)), words(&b, side, &f.c));
                                }
                            }
                        }
                        d += "}";
                        dec.push(format!("{{\"p\":{pos},\"d\":{d}}}"));
                    }
                    // how each search saw the choice the opponent then made: [turn, who, the share it gave it (null: not on its list), the list's length, the share of its first guess, first guess right]
                    for side in 0..2 { if let Some(f) = &foes[side] { if !f.is_empty() {
                        let hit = f.iter().find(|x| x.0 == ch[1 - side]).map(|x| x.1);
                        let top = f.iter().max_by(|a, b| a.1.total_cmp(&b.1)).unwrap();
                        opp.push(format!("[{},{},{},{},{:.3},{}]", b.turn, (side != am) as u8, hit.map_or("null".into(), |h| format!("{h:.3}")), f.len(), top.1, (top.0 == ch[1 - side]) as u8));
                    } } }
                    // the playing Salamence learns what kind of opponent it has, as its player does
                    for z in std::mem::take(&mut seen) { s.belief.saw(&[(1.0, &z)], |c| *c == ch[am]) }
                    b.choose(&mut Ctx::new(&mut gr), [ch[0], ch[1]]);
                }
                let w0 = match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 };
                let wa = if am == 0 { w0 } else { 1.0 - w0 };
                score += wa;
                let pk = |p: &TeamChoice| format!("[{},{},{},{}]", p.0[0], p.0[1], p.0[2], p.0[3]);
                games.push(format!("{{\"a\":{wa},\"aside\":{am},\"turns\":{},\"picks\":[{},{}],\"d\":[{}],\"opp\":[{}]}}", b.turn, pk(&p0), pk(&p1), dec.join(","), opp.join(",")));
            }
            let line = format!("{head},\"g\":{g},\"score\":{},\"tx\":{x},\"ty\":{y},\"games\":[{}]}}\n", score / 2.0, games.join(","));
            let mut v = sum.lock().unwrap();
            std::fs::OpenOptions::new().create(true).append(true).open(&a[7]).and_then(|mut f| f.write_all(line.as_bytes())).expect("writing OUT");
            v.0 += score / 2.0; v.1 += 1;
            if v.1 % 10 == 0 { eprintln!("{} pairs, {:.1}%, {:.0} s", v.1, 100.0 * v.0 / v.1 as f64, t0.elapsed().as_secs_f64()) }
        }
    }); });
    let v = sum.into_inner().unwrap();
    println!("{} against {}: {:.1}% after {} of {} pairs ({:.0} s)", a[1], a[2], 100.0 * v.0 / v.1.max(1) as f64, v.1, pairs, t0.elapsed().as_secs_f64());
}
