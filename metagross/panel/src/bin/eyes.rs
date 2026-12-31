//! Both networks on the same positions, no search of theirs used for learning: `eyes MGNET[,MGNET..] SALNET[,SALNET..] PAIRS THREADS SEED TEAMS OUT.csv [steps=100] [own]`. own: Metagross plays both sides.
//! Games: Metagross (first MGNET) against Salamence (first SALNET), both seats, random fours, likeliest move. One line a searched move decision:
//! game, turn, who chose (0 Metagross, 1 Salamence), the chooser's result, then every network's win chance for the chooser, then for the chooser's searched
//! strategy over joint choices: its entropy, the loss of the two slots' marginals multiplied (the best any slot-by-slot scoring could do), and every network's loss.
use std::io::Write;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::random_preview;
use vgc::sim::choice::Choice;
use vgc::sim::Ctx;
use vgc::state::*;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    if a.len() < 8 { eprintln!("eyes MGNETS SALNETS PAIRS THREADS SEED TEAMS OUT [steps=N]"); std::process::exit(2); }
    let (pairs, threads, seed): (usize, usize, u64) = (a[3].parse().unwrap(), a[4].parse().unwrap(), a[5].parse().unwrap());
    let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[6]).unwrap()).unwrap();
    let steps: usize = a.iter().find_map(|x| x.strip_prefix("steps=")).map_or(100, |x| x.parse().unwrap());
    let own = a.iter().any(|x| x == "own");
    let out = Mutex::new(std::io::BufWriter::new(std::fs::File::create(&a[7]).unwrap()));
    let next = AtomicUsize::new(0);
    std::thread::scope(|sc| for _ in 0..threads { let (a, teams, next, out) = (&a, &teams, &next, &out); sc.spawn(move || {
        let mut mg: Vec<_> = a[1].split(',').map(|x| metagross::player::judge(x)).collect();
        let sn: Vec<&'static salamence::net::Net> = a[2].split(',').map(|x| salamence::player::net(x)).collect();
        let mut st: Vec<_> = sn.iter().map(|_| salamence::net::Store::new()).collect();
        loop {
            let g = next.fetch_add(1, Ordering::SeqCst);
            if g >= pairs { break; }
            let mut r = Xoshiro::new(seed.wrapping_mul(7_919).wrapping_add(g as u64));
            let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
            let fours = [random_preview(teams[x].1.len(), &mut r), random_preview(teams[y].1.len(), &mut r)];
            for game in 0..2usize {
                let sal = salamence::player::Sal::new(&format!("sal:{}:steps={steps}:mine=14:theirs=14:floor=1", a[2].split(',').next().unwrap()), r.next_u64());
                let mut b = Battle::new([&teams[x].1, &teams[y].1]);
                let mut gr = Xoshiro::new(r.next_u64());
                b.team_preview(&mut Ctx::new(&mut gr), fours);
                let mut lines: Vec<(usize, String)> = vec![];
                let mut n = 0;
                while !b.ended && n < 300 {
                    n += 1;
                    let mut ch: Vec<Choice> = vec![];
                    for s in 0..2 {
                        let l = b.legal_choices(s, true);
                        if l.len() == 1 { ch.push(l[0]); continue; }
                        let who = if own { 0 } else { s ^ game };
                        let mix: Vec<(Choice, f32)> = if who == 0 {
                            let mut p = metagross::search::Params::default(); p.steps = steps; p.time = std::time::Duration::from_secs(60);
                            metagross::search::Search::new(mg[0].as_mut(), p, r.next_u64()).run(&[(1.0, b)], s, None).mix
                        } else {
                            if st[0].full() { st[0] = salamence::net::Store::new() }
                            let mut p = sal.p.clone(); p.types = sal.belief.types();
                            salamence::search::Search::new(sn[0], &mut st[0], p, r.next_u64()).run(&[(1.0, b)], s, None).mix
                        };
                        ch.push(mix.iter().max_by(|a, b| a.1.total_cmp(&b.1)).unwrap().0);
                        if b.request != RequestKind::Move { continue; }
                        let mut val = vec![]; let mut loss = vec![];
                        let mut legal = vec![];
                        let ce = |legal: &[Choice], q: &[f32]| -> f32 { mix.iter().filter(|m| m.1 > 0.0).map(|m| -m.1 * legal.iter().position(|c| *c == m.0).map_or(1e-6, |i| q[i].max(1e-6)).ln()).sum() };
                        for j in mg.iter_mut() { let z = j.see(&b, true); val.push(if s == 0 { z.value } else { 1.0 - z.value }); loss.push(ce(&z.legal[s], &z.prior[s])); legal = z.legal[s].clone(); }
                        for (q, net) in sn.iter().enumerate() {
                            if st[q].full() { st[q] = salamence::net::Store::new() }
                            let v = net.value(&b, &mut st[q]); val.push(if s == 0 { v } else { 1.0 - v });
                            let z = net.see(&b, &mut st[q]); let mut p = net.policy(&b, &z, &st[q], s, &legal); let t: f32 = p.iter().sum::<f32>().max(1e-9); for x in p.iter_mut() { *x /= t }
                            loss.push(ce(&legal, &p));
                        }
                        let h: f32 = mix.iter().filter(|m| m.1 > 0.0).map(|m| -m.1 * m.1.ln()).sum();
                        let mut pr: Vec<f32> = legal.iter().map(|c| (0..2).map(|k| mix.iter().filter(|m| m.0.slots[k] == c.slots[k]).map(|m| m.1).sum::<f32>()).product()).collect();
                        let t: f32 = pr.iter().sum::<f32>().max(1e-9); for x in pr.iter_mut() { *x /= t }
                        let f = |v: &[f32]| v.iter().map(|x| format!("{x:.4}")).collect::<Vec<_>>().join(",");
                        lines.push((s, format!("{},{who},Z,{},{h:.4},{:.4},{}", b.turn, f(&val), ce(&legal, &pr), f(&loss))));
                    }
                    b.choose(&mut Ctx::new(&mut gr), [ch[0], ch[1]]);
                }
                if !b.ended { continue; }
                let w0 = match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 };
                let mut o = out.lock().unwrap();
                for (s, l) in lines { writeln!(o, "{},{}", 2 * g + game, l.replace('Z', &format!("{}", if s == 0 { w0 } else { 1.0 - w0 }))).unwrap() }
            }
        }
    }); });
}
