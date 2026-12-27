//! `pg play NET EYE TEAMS OUT GAMES THREADS SEED [LAMBDA]`: self-play by the network alone, every choice drawn at its own odds; both players' decisions recorded.
//! `pg duel NETA EYEA NETB EYEB TEAMS PAIRS THREADS SEED [top]`: a paired match of two networks without search at a closed table; `top`: likeliest choices.
//! `pg rolls NET TEAMS OUT GAMES THREADS SEED REPS LATE`: positions (every second game's opening, and LATE later ones of each, whole turns and replacements alike) with the share of REPS quick games won from there.
//! `pg teams IN OUT`: a team file with the commonest stat points filled in. EYE: info, open, wN (`lab::pg::Eye`). The pool of guesses is $POOL.
use lab::pg::*;
use lab::view::*;
use lab::*;
use metagross::judge::{terminal, Judge, NetJudge};
use metagross::net::Net;
use metagross::search::draw;
use std::io::Write;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::random_preview;
use vgc::sim::Ctx;
use vgc::state::*;

fn eye(s: &str) -> Eye { match s { "info" => Eye::Info, "open" => Eye::Open, w => Eye::Worlds(w[1..].parse().unwrap()) } }
fn pool() -> Pool { Pool::new(&read_teams(&std::env::var("POOL").unwrap_or("w/mg/engine/teams/ladder/regmd-bo3.txt.gz".into()))) }
fn main() {
    let a: Vec<String> = std::env::args().collect();
    match a[1].as_str() {
        "teams" => {
            let mut t = read_teams(&a[2]);
            let p = metagross::belief::Params::default();
            let d = vgc::dex::dex();
            let mut n = 0;
            for x in t.iter_mut() { for m in x.1.iter_mut() { if m.sp.iter().all(|v| *v == 0) { if let Some(s) = metagross::belief::spreads(&d.sp(m.species).id, &d.item(m.item).id, &vgc::dex::to_id(&d.natures[m.nature].name), &p).first() { m.sp = s.0; n += 1 } } } }
            let mut o = std::fs::File::create(&a[3]).unwrap();
            for x in &t { if x.1.len() == 6 { write!(o, "=== {} ===\n\n{}\n\n", x.0, vgc::team::to_paste(&x.1)).unwrap() } }
            println!("{} teams, {} sets filled in", t.len(), n);
        }
        "play" => {
            let net = Net::load(&a[2]).unwrap();
            // $FOE: a fixed network that plays its likeliest move in one seat of each game (the seats take turns); only our decisions are recorded
            let foe = std::env::var("FOE").ok().map(|x| Net::load(&x).unwrap());
            // $LEAGUE: a file with a share of the games and a network on each line; that network sits in one seat of so many of the games and draws its choices, and only our decisions are recorded. The other games are self-play
            let league: Vec<(f32, Net)> = std::env::var("LEAGUE").ok().map_or(vec![], |f| std::fs::read_to_string(&f).unwrap().lines().filter_map(|l| { let (s, n) = l.split_once(' ')?; Some((s.parse().unwrap(), Net::load(n.trim()).unwrap())) }).collect());
            let (e, teams, pool) = (eye(&a[3]), read_teams(&a[4]), pool());
            let (games, threads, seed): (usize, usize, u64) = (a[6].parse().unwrap(), a[7].parse().unwrap(), a[8].parse().unwrap());
            let lam: f32 = a.get(9).map_or(0.95, |x| x.parse().unwrap());
            let out = Mutex::new(std::io::BufWriter::with_capacity(1 << 22, std::fs::File::create(&a[5]).unwrap()));
            let (next, tot) = (AtomicUsize::new(0), Mutex::new([0f64; 4]));
            let t0 = std::time::Instant::now();
            std::thread::scope(|sc| for _ in 0..threads { let (net, teams, pool, out, next, tot, foe, league) = (&net, &teams, &pool, &out, &next, &tot, &foe, &league); sc.spawn(move || loop {
                let g = next.fetch_add(1, Ordering::SeqCst); if g >= games { break; }
                let mut r = Xoshiro::new(seed.wrapping_mul(1_000_003).wrapping_add(g as u64));
                let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
                let b0 = Battle::new([&teams[x].1, &teams[y].1]);
                let picks = [random_preview(6, &mut r), random_preview(6, &mut r)];
                let mut b = metagross::preview::start(&b0, picks, r.next_u64());
                let t = if e == Eye::Info { Table::new(pool, &b, [&teams[x].1, &teams[y].1]) } else { Table { sets: Default::default() } };
                let mut gr = Xoshiro::new(r.next_u64());
                let mut buf = [vec![], vec![]]; let mut n = [0usize; 2]; let mut k = 0; let mut ent = 0.0;
                let old = if league.is_empty() { None } else { let mut u = r.random(1 << 20) as f32 / (1 << 20) as f32; league.iter().find(|x| { u -= x.0; u < 0.0 }).map(|x| &x.1) };
                while !b.ended && k < 200 {
                    k += 1;
                    let mut ch = [0, 1].map(|s| b.legal_choices(s, true)[0]);
                    for s in 0..2 {
                        if b.legal_choices(s, true).len() < 2 { continue; }
                        if let (Some(f), true) = (foe, s != g % 2) { let l = look(f, e, &b, s, &t, None, &mut r); let i = (0..l.p.len()).max_by(|&a, &b| l.p[a].total_cmp(&l.p[b])).unwrap(); ch[s] = choice(&l, s, i); continue; }
                        if let (Some(f), true) = (old, s != g % 2) { let l = look(f, e, &b, s, &t, None, &mut r); let i = draw(&l.p, &mut r); ch[s] = choice(&l, s, i); continue; }
                        let l = look(net, e, &b, s, &t, None, &mut r);
                        let i = draw(&l.p, &mut r);
                        ch[s] = choice(&l, s, i);
                        ent -= l.p.iter().map(|p| if *p > 0.0 { (p * p.ln()) as f64 } else { 0.0 }).sum::<f64>();
                        if write(&l.f, s, i, l.p[i].max(1e-9).ln(), l.v, &mut buf[s]) { n[s] += 1 }
                    }
                    b.choose(&mut Ctx::new(&mut gr), ch);
                }
                if !b.ended { continue; }
                let z = match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 };
                finish(&mut buf[0], n[0], z, lam); finish(&mut buf[1], n[1], 1.0 - z, lam);
                let mut o = out.lock().unwrap(); o.write_all(&buf[0]).unwrap(); o.write_all(&buf[1]).unwrap(); drop(o);
                let mut t = tot.lock().unwrap(); t[0] += (n[0] + n[1]) as f64; t[1] += b.turn as f64; t[2] += ent; t[3] += if g % 2 == 0 { z as f64 } else { 1.0 - z as f64 };
            }); });
            let t = tot.into_inner().unwrap();
            println!("{} games, {} decisions, {:.1} turns, {:.0} games a second, entropy {:.3}{}", games, t[0], t[1] / games as f64, games as f64 / t0.elapsed().as_secs_f64(), t[2] / t[0], if foe.is_some() { format!(", score {:.1}%", 100.0 * t[3] / games as f64) } else { String::new() });
        }
        // positions and how often side 0 wins from there when the network plays both sides on by its own first guesses (`train_judge.py`)
        "rolls" => {
            let net = Net::load(&a[2]).unwrap(); let teams = read_teams(&a[3]);
            let (games, threads, seed, reps, late): (usize, usize, u64, usize, usize) = (a[5].parse().unwrap(), a[6].parse().unwrap(), a[7].parse().unwrap(), a[8].parse().unwrap(), a[9].parse().unwrap());
            let out = Mutex::new(std::io::BufWriter::with_capacity(1 << 22, std::fs::File::create(&a[4]).unwrap()));
            let (next, tot) = (AtomicUsize::new(0), Mutex::new([0f64; 2])); let t0 = std::time::Instant::now();
            std::thread::scope(|sc| for _ in 0..threads { let (net, teams, out, next, tot) = (&net, &teams, &out, &next, &tot); sc.spawn(move || {
                let mut j = NetJudge::new(net);
                loop {
                    let g = next.fetch_add(1, Ordering::SeqCst); if g >= games { break; }
                    let mut r = Xoshiro::new(seed.wrapping_mul(1_000_003).wrapping_add(g as u64));
                    let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
                    let b0 = Battle::new([&teams[x].1, &teams[y].1]);
                    let q = [random_preview(6, &mut r), random_preview(6, &mut r)];
                    let mut picks = q;
                    // half the games: each side takes the best of eight random plans against a random one of the other side
                    if g % 2 == 0 { for s in 0..2 { let mut best = -1.0; for _ in 0..8 {
                        let c = random_preview(6, &mut r); let mut z = q; z[s] = c;
                        let v = j.see(&metagross::preview::start(&b0, z, 1), false).value; let v = if s == 0 { v } else { 1.0 - v };
                        if v > best { best = v; picks[s] = c } } } }
                    let start = metagross::preview::start(&b0, picks, r.next_u64());
                    if start.ended || start.request != RequestKind::Move { continue; }
                    let mut play = |b: Battle, r: &mut Xoshiro, wild: u32, mut kept: Option<&mut Vec<Battle>>| -> f32 {
                        let mut b = b; let mut gr = Xoshiro::new(r.next_u64()); let mut k = 0;
                        while !b.ended && k < 200 {
                            k += 1;
                            if let Some(v) = kept.as_mut() { v.push(b) }
                            let z = j.see(&b, true);
                            let c = [0, 1].map(|q| if wild > 0 && r.random(100) < wild { z.legal[q][r.random(z.legal[q].len() as u32) as usize] } else { z.legal[q][draw(&z.prior[q], r)] });
                            b.choose(&mut Ctx::new(&mut gr), c);
                        }
                        terminal(&b)
                    };
                    let mut seen = vec![]; let wild = [0, 4, 10, 25][r.random(4) as usize];
                    play(start, &mut r, wild, Some(&mut seen)); seen.remove(0);
                    let mut todo = if g % 4 < 2 { vec![(0u8, start)] } else { vec![] };
                    for _ in 0..late { if seen.is_empty() { break; } let i = r.random(seen.len() as u32) as usize; let b = seen.swap_remove(i); todo.push((if b.request == RequestKind::Move { 1 } else { 2 }, b)); }
                    let mut buf = vec![]; let (mut n, mut e) = (0.0, 0.0);
                    for (kind, b) in todo {
                        let w: f32 = (0..reps).map(|_| play(b, &mut r, 0, None)).sum::<f32>() / reps as f32;
                        let me = r.random(2) as usize; let f = metagross::feat::Feat::new(&b, me, false); let v = net.eval(&f, false).value; let y = if me == 0 { w } else { 1.0 - w };
                        position(&f, kind, y, v, &mut buf); n += 1.0; e += ((y - v) as f64).powi(2);
                    }
                    out.lock().unwrap().write_all(&buf).unwrap();
                    let mut t = tot.lock().unwrap(); t[0] += n; t[1] += e;
                }
            }); });
            let t = tot.into_inner().unwrap();
            println!("{} games, {} positions, {:.0} s, mean square distance of the network from the playouts {:.4}", games, t[0], t0.elapsed().as_secs_f64(), t[1] / t[0]);
        }
        "duel" => {
            let nets = [Net::load(&a[2]).unwrap(), Net::load(&a[4]).unwrap()];
            let eyes = [eye(&a[3]), eye(&a[5])];
            let (teams, pool) = (read_teams(&a[6]), pool());
            let (pairs, threads, seed): (usize, usize, u64) = (a[7].parse().unwrap(), a[8].parse().unwrap(), a[9].parse().unwrap());
            let top = a.get(10).map_or(false, |x| x == "top");
            let (next, res) = (AtomicUsize::new(0), Mutex::new(vec![]));
            let t0 = std::time::Instant::now();
            std::thread::scope(|sc| for _ in 0..threads { let (nets, teams, pool, next, res) = (&nets, &teams, &pool, &next, &res); sc.spawn(move || loop {
                let g = next.fetch_add(1, Ordering::SeqCst); if g >= pairs { break; }
                let mut r = Xoshiro::new(seed.wrapping_mul(7_919).wrapping_add(g as u64));
                let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
                let picks = [random_preview(6, &mut r), random_preview(6, &mut r)];
                let b0 = Battle::new([&teams[x].1, &teams[y].1]);
                let mut score = 0.0;
                for game in 0..2 {
                    let mut b = metagross::preview::start(&b0, picks, r.next_u64());
                    let t = Table::new(pool, &b, [&teams[x].1, &teams[y].1]);
                    let l1 = Level { sets: 0.0, back: 1.0, n: 1 };
                    let gs = [Guess::new(pool, &teams[x].1, picks[0], l1, &mut r), Guess::new(pool, &teams[y].1, picks[1], l1, &mut r)];
                    let mut gr = Xoshiro::new(r.next_u64()); let mut k = 0;
                    while !b.ended && k < 200 {
                        k += 1;
                        let mut ch = [0, 1].map(|s| b.legal_choices(s, true)[0]);
                        for s in 0..2 {
                            if b.legal_choices(s, true).len() < 2 { continue; }
                            let who = if s == game { 0 } else { 1 };
                            let l = look(&nets[who], eyes[who], &b, s, &t, Some(&gs[1 - s]), &mut r);
                            let i = if top { (0..l.p.len()).max_by(|&a, &b| l.p[a].total_cmp(&l.p[b])).unwrap() } else { draw(&l.p, &mut r) };
                            ch[s] = choice(&l, s, i);
                        }
                        b.choose(&mut Ctx::new(&mut gr), ch);
                    }
                    let w0 = match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 };
                    score += if game == 0 { w0 } else { 1.0 - w0 };
                }
                res.lock().unwrap().push((g, score / 2.0));
            }); });
            let mut v = res.into_inner().unwrap(); v.sort_by_key(|x| x.0);
            // $PAIRS_OUT: each pair's score, for anyone who wants to work out the interval again (`score.py`)
            if let Ok(p) = std::env::var("PAIRS_OUT") { let mut o = std::fs::File::create(p).unwrap(); writeln!(o, "# {} {} | {} {} | seed {} | {} | {}", a[2], a[3], a[4], a[5], seed, a[6], if top { "likeliest" } else { "drawn" }).unwrap(); for x in &v { writeln!(o, "{} {}", x.0, x.1).unwrap() } }
            let v: Vec<f64> = v.into_iter().map(|x| x.1).collect(); let n = v.len() as f64; let m = v.iter().sum::<f64>() / n;
            let se = (v.iter().map(|x| (x - m).powi(2)).sum::<f64>() / (n - 1.0) / n).sqrt();
            println!("{} {} against {} {}: {:.1}% ± {:.1} ({} games, {:.0} s)", a[2], a[3], a[4], a[5], 100.0 * m, 196.0 * se, 2 * v.len(), t0.elapsed().as_secs_f64());
        }
        _ => panic!("play, rolls, duel or teams"),
    }
}
