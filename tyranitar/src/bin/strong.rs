//! `strong OUT TEAMS GAMES NET[;NET...] [threads=4] [seed=1] [root=10] [nodes=1] [keep=0.5] [ours=TEAMS]`: games in which both sides solve every turn's matrix game with one of
//! the judges, written as tools/train.py reads them: a share `keep` of the positions, each with the game's result and the search's value. Half the games start with random
//! turns, which are not written, so that uneven positions come up too. Teams are those of TEAMS, varied: members swapped, stat points moved;
//! three sides in ten play one of `ours` as it is.
use std::io::Write; use tyranitar::{battle::*, bring::*, net::*, pilot::*, rng::Rng, search::*, team::*, value::*};
fn vary(t: &[Set], pool: &[Team], r: &mut Rng) -> Vec<Set> { let mut t = t.to_vec();
    if r.below(3) > 0 { for _ in 0..1 + r.below(3) { let i = r.below(t.len()); for _ in 0..20 { let q = &pool[r.below(pool.len())].sets; let m = &q[r.below(q.len())]; if t.iter().enumerate().any(|(k, x)| k != i && (x.species == m.species || x.item == m.item)) { continue; } t[i] = m.clone(); break; } } }
    for m in &mut t { if r.below(3) > 0 { continue; } for _ in 0..1 + r.below(4) { let (a, b) = (r.below(6), r.below(6)); if a == b { continue; } let sp = &mut m.spread.sp; let k = (4 + r.below(20) as u8).min(sp[a]).min(32 - sp[b].min(32)); sp[a] -= k; sp[b] += k; } } t }
fn main() {
    let a: Vec<String> = std::env::args().collect(); let get = |k: &str, d: f64| a.iter().find_map(|x| x.strip_prefix(k).map(|x| x.parse().unwrap())).unwrap_or(d); let (threads, seed, root, nodes, keep) = (get("threads=", 4.0) as usize, get("seed=", 1.0) as u64, get("root=", 10.0) as usize, get("nodes=", 1.0) as usize, get("keep=", 0.5));
    let pool: Vec<Team> = parse_teams(&std::fs::read_to_string(&a[2]).unwrap(), "t").0.into_iter().filter(|t| t.sets.len() == 6).collect(); let ours: Vec<Team> = a.iter().find_map(|x| x.strip_prefix("ours=")).map_or(vec![], |f| parse_teams(&std::fs::read_to_string(f).unwrap(), "o").0); let n: usize = a[3].parse().unwrap(); let small = || judge("data/value.net"); let brief = || judge("data/brief.net");
    let nets: Vec<Three> = a[4].split(';').map(|f| Three { search: judge(f), quick: small(), brief: brief(), policy: None }).collect(); let out = std::sync::Mutex::new(std::io::BufWriter::with_capacity(1 << 22, std::fs::File::create(&a[1]).unwrap())); let next = std::sync::atomic::AtomicUsize::new(0); let count = std::sync::atomic::AtomicUsize::new(0); let t0 = std::time::Instant::now(); println!("{} teams", pool.len());
    std::thread::scope(|s| for _ in 0..threads { let (pool, ours, out, next, nets, count) = (&pool, &ours, &out, &next, &nets, &count); s.spawn(move || { let all = plans(6); let mut x = Wide::default(); loop {
        let g = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed); if g * 4 >= n { return; } let mut r = Rng::new(seed << 34 ^ g as u64);
        let t = [0, 1].map(|_| if !ours.is_empty() && r.f() < 0.3 { ours[r.below(ours.len())].sets.clone() } else { vary(&pool[r.below(pool.len())].sets, pool, &mut r) }.iter().map(Mon::new).collect::<Vec<_>>()); let mu = scout(&t[0], &t[1], 48, r.next());
        for _ in 0..4 { let net = &nets[r.below(nets.len())]; let f = [0, 1].map(|s| pick(&t[s], &if r.f() < 0.6 { mu.draw(s, &mut r) } else { all[r.below(all.len())] }));
            let c = chart(&f[0], &f[1]); let mut b = Battle::new(&f[0], &f[1], Dice::Keyed(r.next())); b.start(&mut Sends { judge: net, c: &c }); let from = if r.f() < 0.5 { 0 } else { 1 + r.below(4) }; let mut turn = 0; let mut rows: Vec<Vec<i16>> = vec![];
            while !b.over() && b.turn < MAX_TURNS { turn += 1;
                let l = Limits { nodes, root, time: std::time::Duration::from_secs(100), ..LIMITS }; let q = Search::new(net, &c, l, r.next()).run(&b); let (i, j) = (draw(&q.mix[0], &mut r), draw(&q.mix[1], &mut r)); let mut acts = [i[0], i[1], j[0], j[1]];
                if turn <= from { for s in 0..2 { if r.f() < 0.4 { let mut l = vec![]; joints(&b, s, 6, &mut l); let j = l[r.below(l.len())].0; acts[2 * s] = j[0]; acts[2 * s + 1] = j[1]; } } }
                else if r.f() < keep { read(&b, &c, &mut x); let q0 = |v: &f32| (v * 100.0).round().clamp(-32000.0, 32000.0) as i16; let s = &x.base; let mut w: Vec<i16> = Vec::with_capacity(1400); w.extend(s.mon.iter().flatten().chain(s.side.iter().flatten()).chain(&s.field).chain(x.pair.iter().flatten().flatten().flatten()).map(q0)); w.extend(x.ids.iter().flatten().map(|&i| i as i16)); w.extend(s.there.map(|t| t as i16)); w.extend([0, (q.value * 1000.0) as i16]); assert_eq!(w.len(), MF * 8 + 2 * SF + GF + 32 * PF + 8 * IDS + 10); rows.push(w); }
                b.play_turn(acts, &mut Sends { judge: net, c: &c }); }
            let y = if b.over() { [1000i16, 0, 500][b.winner.min(2) as usize] } else { 500 }; let mut buf = vec![]; for w in &mut rows { let k = w.len(); w[k - 2] = y; for v in w.iter() { buf.extend(v.to_le_bytes()); } } count.fetch_add(rows.len(), std::sync::atomic::Ordering::Relaxed); out.lock().unwrap().write_all(&buf).unwrap(); }
    } }); });
    println!("{n} games, {} positions, {:.0} s", count.into_inner(), t0.elapsed().as_secs_f64());
}
