//! `selfplay OUT GAMES [ours=TEAMS] [threads=4] [seed=1] [net=FILE] [nodes=N]`: positions of games between equal pilots, for tools/train.py. Teams come from
//! the pool of known ones and, for 30% of the sides, from `ours`. Without `nodes` the quick pilots play, with it the search does.
//! A record is MF*8 mon features, 2*SF, GF, as i16 hundredths, 8 flags, the game's result and the search's value (i16, thousandths, for side 0).
use std::io::Write;
use tyranitar::{battle::*, bring::*, meta::*, net::*, pilot::*, rng::Rng, search::*, team::*};
/// `selfplay check FILE NET`: the network's loss on a file's positions, to compare with what train.py says, and its speed
fn check(file: &str, net: &str) {
    let n = Net::load(&std::fs::read(net).unwrap()); let raw: Vec<i16> = std::fs::read(file).unwrap().chunks_exact(2).map(|c| i16::from_le_bytes([c[0], c[1]])).collect(); let size = MF * 8 + 2 * SF + GF + 10;
    let xs: Vec<(Input, f32)> = raw.chunks_exact(size).map(|z| { let mut x = Input { mon: [[0.0; MF]; 8], there: [false; 8], side: [[0.0; SF]; 2], field: [0.0; GF] }; let f = |i: usize| z[i] as f32 / 100.0; let m = MF * 8;
        for k in 0..8 { for i in 0..MF { x.mon[k][i] = f(k * MF + i); } x.there[k] = z[m + 2 * SF + GF + k] > 0; } for s in 0..2 { for i in 0..SF { x.side[s][i] = f(m + s * SF + i); } } for i in 0..GF { x.field[i] = f(m + 2 * SF + i); } (x, z[size - 2] as f32 / 1000.0) }).collect();
    let t = std::time::Instant::now(); let l: f64 = xs.iter().map(|(x, y)| { let p = n.run(x).clamp(1e-6, 1.0 - 1e-6) as f64; let y = *y as f64; -(y * p.ln() + (1.0 - y) * (1.0 - p).ln()) }).sum(); println!("loss {:.4} over {}, {:.2} µs each", l / xs.len() as f64, xs.len(), t.elapsed().as_secs_f64() * 1e6 / xs.len() as f64);
}
fn main() {
    if std::env::args().nth(1).as_deref() == Some("check") { return check(&std::env::args().nth(2).unwrap(), &std::env::args().nth(3).unwrap()); }
    let a: Vec<String> = std::env::args().collect(); let n: usize = a[2].parse().unwrap(); let get = |k: &str| a.iter().find_map(|x| x.strip_prefix(k).map(str::to_string));
    let (threads, seed) = (get("threads=").map_or(4, |x| x.parse().unwrap()), get("seed=").map_or(1u64, |x| x.parse().unwrap())); let nodes: usize = get("nodes=").map_or(0, |x| x.parse().unwrap());
    let net = get("net=").map(|f| Net::load(&std::fs::read(f).unwrap()));
    let m = Meta::load().unwrap(); let u = usage(&m.events, day(&m.latest().date) + 1, "M-D", PARAMS); let pool = m.field(&u, 3000, seed * 7 + 1, &|_| true); let ours = get("ours=").map(|f| parse_teams(&std::fs::read_to_string(f).unwrap(), "o").0).unwrap_or_default();
    let out = std::sync::Mutex::new(std::io::BufWriter::new(std::fs::File::create(&a[1]).unwrap())); let next = std::sync::atomic::AtomicUsize::new(0); let count = std::sync::atomic::AtomicUsize::new(0); let t0 = std::time::Instant::now();
    std::thread::scope(|s| for _ in 0..threads { let (pool, ours, out, next, net, count) = (&pool, &ours, &out, &next, &net, &count); s.spawn(move || loop {
        let g = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed); if g * 8 >= n { return; } let mut r = Rng::new(seed << 34 ^ g as u64);
        let t = [0, 1].map(|_| { let l = if !ours.is_empty() && r.f() < 0.3 { ours } else { pool }; l[r.below(l.len())].sets.iter().map(Mon::new).collect::<Vec<_>>() });
        // half the fours are scouted, half are any four: the network must know bad ones too
        let all = plans(6); let mu = scout(&t[0], &t[1], 48, r.next()); for _ in 0..8 { let f = [0, 1].map(|s| pick(&t[s], &if r.f() < 0.5 { mu.draw(s, &mut r) } else { all[r.below(all.len())] }));
        let c = chart(&f[0], &f[1]); let mut b = Battle::new(&f[0], &f[1], Dice::Keyed(r.next())); b.start(&mut Bench(&c)); let mut rec: Vec<(Input, f32)> = vec![];
        while !b.over() && b.turn < MAX_TURNS {
            let mut x = Input { mon: [[0.0; MF]; 8], there: [false; 8], side: [[0.0; SF]; 2], field: [0.0; GF] }; encode(&b, &c, &mut x);
            let (acts, v) = if nodes == 0 { (choose(&b, &c, [&WEIGHTS; 2], [WIDE; 2]), 0.5) } else {
                let mut l = LIMITS; l.nodes = nodes; l.root = 12; l.time = std::time::Duration::from_secs(100); let sd = r.next();
                let q = match net { Some(n) => Search::new(n, &c, l, sd).run(&b), None => Search::new(&Linear, &c, l, sd).run(&b) }; let (i, j) = (draw(&q.mix[0], &mut r), draw(&q.mix[1], &mut r)); ([i[0], i[1], j[0], j[1]], q.value) };
            rec.push((x, v)); b.play_turn(acts, &mut Bench(&c));
        }
        let y = if !b.over() || b.winner > 1 { 0.5 } else { 1.0 - b.winner as f32 }; let mut buf: Vec<u8> = vec![];
        for (x, v) in &rec { for z in x.mon.iter().flatten().chain(x.side.iter().flatten()).chain(&x.field) { buf.extend(((z * 100.0).round().clamp(-32000.0, 32000.0) as i16).to_le_bytes()); } for &t in &x.there { buf.extend((t as i16).to_le_bytes()); } buf.extend(((y * 1000.0) as i16).to_le_bytes()); buf.extend(((v * 1000.0) as i16).to_le_bytes()); }
        count.fetch_add(rec.len(), std::sync::atomic::Ordering::Relaxed); out.lock().unwrap().write_all(&buf).unwrap(); }
    }); });
    println!("{} games, {} positions, {:.0} s", n, count.load(std::sync::atomic::Ordering::Relaxed), t0.elapsed().as_secs_f64());
}
