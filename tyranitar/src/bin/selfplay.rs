//! Self-play for training the value network.
//! `selfplay play OUT GAMES [ours=TEAMS] [threads=4] [seed=1] [net=FILE] [nodes=N] [stray=0.0]`: whole games between equal pilots. Teams come from the
//! pool of known ones and, for 30% of the sides, from `ours`. Without `nodes` the quick pilots play, with it the search does; `stray` is
//! the share of a side's turns played at random among its reasonable actions, so that the network also sees uneven positions.
//! `selfplay encode OUT IN...`: the positions of recorded games as inputs for tools/train.py
//! `selfplay check FILE NET`: the network's loss on encoded positions, to compare with what train.py says, and its speed
use std::io::Write;
use tyranitar::{battle::*, bring::*, meta::*, net::*, pilot::*, rng::Rng, search::*, team::*, value::*};
const SIZE: usize = std::mem::size_of::<Battle>();
/// i16s in an encoded position: hundredths of the inputs, the ids, 8 flags, the result and the search's value for side 0 (thousandths)
const WORDS: usize = MF * 8 + 2 * SF + GF + 32 * PF + 8 * IDS + 8 + 2;

fn main() {
    let a: Vec<String> = std::env::args().collect(); match a[1].as_str() { "play" => play(&a[1..]), "encode" => encode(&a[2], &a[3..]), "check" => check(&a[2], &a[3]), x => panic!("{x}?") }
}
fn put(a: Act) -> [u8; 3] { match a { Act::Pass => [0, 0, 0], Act::Move { slot, target, mega } => [1 + mega as u8, slot, target], Act::Switch(i) => [3, i, 0] } }
fn got(x: &[u8]) -> Act { match x[0] { 0 => Act::Pass, 3 => Act::Switch(x[1]), k => Act::Move { slot: x[1], target: x[2], mega: k == 2 } } }
/// A game's record: how many turns, the battle before it starts (as it lies in memory: read it with the build that wrote it), each
/// turn's four actions and value, the result
fn play(a: &[String]) {
    let n: usize = a[2].parse().unwrap(); let get = |k: &str| a.iter().find_map(|x| x.strip_prefix(k).map(str::to_string));
    let (threads, seed) = (get("threads=").map_or(4, |x| x.parse().unwrap()), get("seed=").map_or(1u64, |x| x.parse().unwrap())); let nodes: usize = get("nodes=").map_or(0, |x| x.parse().unwrap()); let stray: f64 = get("stray=").map_or(0.0, |x| x.parse().unwrap());
    let net: Box<dyn Judge + Send + Sync> = get("net=").map_or(Box::new(Linear), |f| judge(&f));
    let m = Meta::load().unwrap(); let u = usage(&m.events, day(&m.latest().date) + 1, "M-D", PARAMS); let pool = m.field(&u, 3000, seed * 7 + 1, &|_| true); let ours = get("ours=").map(|f| parse_teams(&std::fs::read_to_string(f).unwrap(), "o").0).unwrap_or_default();
    let out = std::sync::Mutex::new(std::io::BufWriter::new(std::fs::File::create(&a[1]).unwrap())); let next = std::sync::atomic::AtomicUsize::new(0); let count = std::sync::atomic::AtomicUsize::new(0); let t0 = std::time::Instant::now();
    std::thread::scope(|s| for _ in 0..threads { let (pool, ours, out, next, net, count) = (&pool, &ours, &out, &next, &net, &count); s.spawn(move || loop {
        let g = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed); if g * 8 >= n { return; } let mut r = Rng::new(seed << 34 ^ g as u64);
        let t = [0, 1].map(|_| { let l = if !ours.is_empty() && r.f() < 0.3 { ours } else { pool }; l[r.below(l.len())].sets.iter().map(Mon::new).collect::<Vec<_>>() });
        // half the fours are scouted, half are any four: the network must know bad ones too
        let all = plans(6); let mu = scout(&t[0], &t[1], 48, r.next()); for _ in 0..8 { let f = [0, 1].map(|s| pick(&t[s], &if r.f() < 0.5 { mu.draw(s, &mut r) } else { all[r.below(all.len())] }));
        let c = chart(&f[0], &f[1]); let mut b = Battle::new(&f[0], &f[1], Dice::Keyed(r.next())); let first = b; b.start(&mut Bench(&c)); let mut rec: Vec<u8> = vec![]; let mut turns = 0u32;
        while !b.over() && b.turn < MAX_TURNS {
            let (mut acts, v) = if nodes == 0 { (choose(&b, &c, [&WEIGHTS; 2], [WIDE; 2]), 0.5) } else {
                let l = Limits { nodes, root: 12, time: std::time::Duration::from_secs(100), ..LIMITS }; let q = Search::new(net, &c, l, r.next()).run(&b); let (i, j) = (draw(&q.mix[0], &mut r), draw(&q.mix[1], &mut r)); ([i[0], i[1], j[0], j[1]], q.value) };
            if stray > 0.0 { for s in 0..2 { if r.f() < stray { let mut l = vec![]; joints(&b, s, 6, &mut l); let j = l[r.below(l.len())].0; acts[2 * s] = j[0]; acts[2 * s + 1] = j[1]; } } }
            for x in acts { rec.extend(put(x)); } rec.extend(((v * 1000.0) as i16).to_le_bytes()); turns += 1; b.play_turn(acts, &mut Bench(&c));
        }
        rec.push(if b.over() { b.winner.min(2) } else { 2 }); count.fetch_add(turns as usize, std::sync::atomic::Ordering::Relaxed);
        let raw: [u8; SIZE] = unsafe { std::mem::transmute(first) }; let mut o = out.lock().unwrap(); o.write_all(&turns.to_le_bytes()).unwrap(); o.write_all(&raw).unwrap(); o.write_all(&rec).unwrap(); }
    }); });
    println!("{} games, {} positions, {:.0} s", n, count.load(std::sync::atomic::Ordering::Relaxed), t0.elapsed().as_secs_f64());
}
fn encode(to: &str, from: &[String]) {
    let mut out = std::io::BufWriter::with_capacity(1 << 22, std::fs::File::create(to).unwrap()); let (mut n, mut games, mut wrong) = (0, 0, 0); let mut x = Wide::default();
    for f in from { let raw = std::fs::read(f).unwrap(); let mut at = 0;
        while at + 4 + SIZE <= raw.len() { let turns = u32::from_le_bytes(raw[at..at + 4].try_into().unwrap()) as usize; at += 4; if at + SIZE + turns * 14 + 1 > raw.len() { break; }   // cut off
            let mut b: Battle = unsafe { std::mem::transmute::<[u8; SIZE], Battle>(raw[at..at + SIZE].try_into().unwrap()) }; at += SIZE; let res = raw[at + turns * 14]; let y: i16 = [1000, 0, 500][res as usize];
            let c = chart(&b.sides[0].mons[..b.sides[0].n as usize], &b.sides[1].mons[..b.sides[1].n as usize]); b.start(&mut Bench(&c)); let mut buf: Vec<i16> = vec![];
            for _ in 0..turns { let z = &raw[at..at + 14]; at += 14; read(&b, &c, &mut x); let q = |v: &f32| (v * 100.0).round().clamp(-32000.0, 32000.0) as i16; let s = &x.base;
                buf.extend(s.mon.iter().flatten().chain(s.side.iter().flatten()).chain(&s.field).chain(x.pair.iter().flatten().flatten().flatten()).map(q)); buf.extend(x.ids.iter().flatten().map(|&i| i as i16)); buf.extend(s.there.map(|t| t as i16)); buf.extend([y, i16::from_le_bytes([z[12], z[13]])]);
                b.play_turn(std::array::from_fn(|k| got(&z[3 * k..])), &mut Bench(&c)); n += 1; }
            at += 1; games += 1; wrong += (res != if b.over() { b.winner.min(2) } else { 2 }) as usize; for v in buf { out.write_all(&v.to_le_bytes()).unwrap(); } }
    }
    println!("{games} games, {n} positions, {WORDS} words each, {} words in the vocabulary; {wrong} games replayed to another result", vocabulary());
}
fn check(file: &str, net: &str) {
    use std::io::{Read, Seek}; let net = std::fs::read(net).unwrap(); let (n, old) = if net.len() < 200_000 { (None, Some(Net::load(&net))) } else { (Some(Deep::load(&net)), None) }; let mut f = std::fs::File::open(file).unwrap(); let all = f.metadata().unwrap().len() as usize / WORDS / 2;
    let few = (all - (all - (all as f64 * 0.04) as usize)).min(400_000); f.seek(std::io::SeekFrom::Start(((all - few) * WORDS * 2) as u64)).unwrap(); let mut raw = vec![]; f.read_to_end(&mut raw).unwrap(); let (mut l, mut k, mut took) = (0.0, 0, 0.0); let mut x = Wide::default();
    for z in raw.chunks_exact(WORDS * 2) { let z: Vec<i16> = z.chunks_exact(2).map(|c| i16::from_le_bytes([c[0], c[1]])).collect(); let mut at = 0; let mut f = || { at += 1; z[at - 1] as f32 / 100.0 };
        x.base.mon.iter_mut().flatten().for_each(|v| *v = f()); x.base.side.iter_mut().flatten().for_each(|v| *v = f()); x.base.field.iter_mut().for_each(|v| *v = f()); x.pair.iter_mut().flatten().flatten().flatten().for_each(|v| *v = f());
        let ids = &z[MF * 8 + 2 * SF + GF + 32 * PF..]; for (i, v) in x.ids.iter_mut().flatten().enumerate() { *v = ids[i] as u16; } for i in 0..8 { x.base.there[i] = ids[8 * IDS + i] > 0; }
        let t = std::time::Instant::now(); let p = match (&n, &old) { (Some(n), _) => n.run(&x), (_, Some(n)) => n.run(&x.base), _ => 0.5 }.clamp(1e-6, 1.0 - 1e-6) as f64; took += t.elapsed().as_secs_f64(); let y = z[WORDS - 2] as f64 / 1000.0; l -= y * p.ln() + (1.0 - y) * (1.0 - p).ln(); k += 1; }
    println!("loss {:.4} over the last {k}, {:.2} µs each", l / k as f64, took * 1e6 / k as f64);
}
