//! `arena TEAMS GAMES A B [threads=4] [seed=1]`: two players on random pairings of the file's teams, fours scouted, each game twice with
//! sides swapped. A player is `wide`, `full` (the tuner's pilots) or `ms=200,root=24,one=5,joint=8,trust=0.5,widen=0.6,explore=0.1`,
//! with `net=FILE` for a value network and `foresee=FILE,start=0.8,cap=0.95` to predict the other player and lean on it as far as it proves right.
use tyranitar::{battle::*, bring::*, pilot::*, foresee::{expect, Reader, Watch}, rng::Rng, search::*, team::*};
#[derive(Clone)] enum P { W(Width), S(Limits, Option<std::sync::Arc<Box<dyn Judge + Send + Sync>>>, Option<(std::sync::Arc<Reader>, f32, f32)>) }
fn player(s: &str) -> P {
    match s { "wide" => P::W(WIDE), "full" => P::W(FULL), "best" => P::W(Width { one: 12, joint: 200, deep: false, rounds: 0 }),
        _ => { let mut l = LIMITS; let mut net = None; let (mut reader, mut start, mut cap) = (None, 0.8, 0.95); for kv in s.split(',') { let (k, v) = kv.split_once('=').unwrap(); if k == "net" { net = Some(std::sync::Arc::new(tyranitar::value::judge(v))); continue; } if k == "foresee" { reader = Some(std::sync::Arc::new(Reader::load(&std::fs::read(v).unwrap()))); continue; } let f: f32 = v.parse().unwrap(); match k { "ms" => l.time = std::time::Duration::from_micros((f * 1000.0) as u64), "nodes" => { l.nodes = f as usize; l.time = std::time::Duration::from_secs(1000) } "root" => l.root = f as usize, "one" => l.one = f as usize, "joint" => l.joint = f as usize, "trust" => l.trust = f, "widen" => l.widen = f, "explore" => l.explore = f, "hold" => l.hold = f as usize, "start" => start = f, "cap" => cap = f, _ => panic!("{k}?") } } P::S(l, net, reader.map(|r| (r, start, cap))) } }
}
fn main() {
    let a: Vec<String> = std::env::args().collect(); let (teams, _) = parse_teams(&std::fs::read_to_string(&a[1]).unwrap(), "t"); let n: usize = a[2].parse().unwrap(); let ps = [player(&a[3]), player(&a[4])];
    let get = |k: &str, d: u64| a.iter().find_map(|x| x.strip_prefix(k)).map_or(d, |x| x.parse().unwrap()); let (threads, seed) = (get("threads=", 4) as usize, get("seed=", 1));
    let next = std::sync::atomic::AtomicUsize::new(0); let t0 = std::time::Instant::now();
    let r: Vec<(f64, [f64; 5])> = std::thread::scope(|s| (0..threads).map(|_| { let (teams, ps, next) = (&teams, &ps, &next); s.spawn(move || { let mut out = vec![]; loop {
        let g = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed); if g >= n / 2 { return out; } let mut r = Rng::new(seed << 32 ^ g as u64);
        let t = [0, 1].map(|_| teams[r.below(teams.len())].sets.iter().map(Mon::new).collect::<Vec<_>>()); let mu = scout(&t[0], &t[1], 300, r.next()); let f = [pick(&t[0], &mu.draw(0, &mut r)), pick(&t[1], &mu.draw(1, &mut r))];
        let mut two = 0.0; let mut st = [0.0f64; 5];
        for sw in 0..2 {     // the first player has side `sw`
            let c = chart(&f[0], &f[1]); let mut b = Battle::new(&f[0], &f[1], Dice::Keyed(r.next())); b.start(&mut Bench(&c)); let mut watch = [0, 1].map(|k| if let P::S(_, _, Some((_, s, cap))) = &ps[k] { Watch::one(*s, *cap) } else { Watch::one(0.0, 0.0) });
            while !b.over() && b.turn < MAX_TURNS {
                let mut acts = [Act::Pass; 4];
                for k in 0..2 { let side = k ^ sw; let j: Joint = match &ps[k] { P::W(w) => { let x = choose(&b, &c, [&WEIGHTS; 2], [*w; 2]); [x[side * 2], x[side * 2 + 1]] }
                    P::S(l, net, reader) => { let sd = r.next(); let f = match net { Some(n) => { let t1 = std::time::Instant::now(); let lean = reader.as_ref().map(|(r, ..)| { let e = expect(std::slice::from_ref(&**r), &**n, &c, &b, 1 - side); let mix = watch[k].mix(&e); watch[k].guess(e); Lean { side: 1 - side, mix, trust: watch[k].trust() } }); let l = Limits { time: l.time.saturating_sub(t1.elapsed()), ..*l }; Search::new(&**n, &c, l, sd).leaning(lean).run(&b) } None => Search::new(&Linear, &c, *l, sd).run(&b) }; if k == 0 { st[0] += 1.0; st[1] += f.nodes as f64; st[2] += f.sims as f64; st[3] += f.mean_depth as f64; st[4] += f.depth as f64; } draw(&f.mix[side], &mut r) } };
                    acts[side * 2] = j[0]; acts[side * 2 + 1] = j[1]; }
                for k in 0..2 { let o = 1 - (k ^ sw); watch[k].saw(&b, o, &[acts[o * 2], acts[o * 2 + 1]]); }
                b.play_turn(acts, &mut Bench(&c));
            }
            two += if !b.over() || b.winner > 1 { 0.5 } else if b.winner as usize == sw { 1.0 } else { 0.0 };
        }
        out.push((two / 2.0, st));
    } }) }).collect::<Vec<_>>().into_iter().flat_map(|h| h.join().unwrap()).collect());
    let m = r.len() as f64; let x = r.iter().map(|x| x.0).sum::<f64>() / m; let se = (r.iter().map(|y| (y.0 - x).powi(2)).sum::<f64>()).sqrt() / m; let k = |i: usize| r.iter().map(|x| x.1[i]).sum::<f64>(); let d = k(0).max(1.0);
    println!("{} | {}: {:.1}% ± {:.1} over {} games; {:.0} nodes, {:.0} sims, depth {:.1} (deepest {:.1}) a move; {:.0} s", a[3], a[4], 100.0 * x, 100.0 * se, r.len() * 2, k(1) / d, k(2) / d, k(3) / d, k(4) / d, t0.elapsed().as_secs_f64());
}
