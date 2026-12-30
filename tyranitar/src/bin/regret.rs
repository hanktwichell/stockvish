//! `regret TEAMS POSITIONS [threads=4] [seed=1] [ms=2000] [ref=20000] ARM...`: how much win chance each way of searching gives away. Positions of quick games of the engine against itself are
//! searched for `ref` ms with wide menus; then each ARM (see=6:first=24:...) searches them for `ms`, and its choice is played against the reference's mix in the reference's game.
//! With old=N the reference looks at N actions a side below the root and chooses them without the move network.
//! An arm's line: win chance given away in points by its likeliest action, by its mix, and by its mix against the best answer to it; each with the difference to the first arm on the same positions.
use tyranitar::{battle::*, bring::*, pilot::*, player::Mind, rng::Rng, search::*, team::*}; use std::time::Duration;
fn arm(s: &str) -> Limits { let mut l = LIMITS; for kv in s.split(':') { let (k, v) = kv.split_once('=').expect("ARM is key=value:..."); let f = || v.parse::<f32>().unwrap(); let u = f() as usize;
    match k { "see" => l.see = u, "first" => l.first = u, "start" => l.start = u, "back" => l.back = u as u32, "root" => l.root = u, "joint" => l.joint = u, "one" => l.one = u, "trust" => l.trust = f(), "widen" => l.widen = f(), "explore" => l.explore = f(), "stray" => l.stray = f(), _ => panic!("{k}?") } } l }
fn main() {
    let a: Vec<String> = std::env::args().collect(); let own = ["threads=", "seed=", "ms=", "ref=", "old="]; let get = |k: &str, d: u64| a.iter().find_map(|x| x.strip_prefix(k).map(|x| x.parse().unwrap())).unwrap_or(d); let (threads, seed, ms, long) = (get("threads=", 4), get("seed=", 1), get("ms=", 2000), get("ref=", 20000));
    let pool: Vec<Team> = parse_teams(&std::fs::read_to_string(&a[1]).unwrap(), "t").0.into_iter().filter(|t| t.sets.len() == 6).collect(); let want: usize = a[2].parse().unwrap(); let arms: Vec<(&String, Limits)> = a[3..].iter().filter(|x| !own.iter().any(|k| x.starts_with(k))).map(|x| (x, arm(x))).collect();
    let old = get("old=", 0) as usize; let mind = Mind::standard(); let next = std::sync::atomic::AtomicUsize::new(0); let all = std::sync::Mutex::new(vec![vec![]; arms.len()]);
    std::thread::scope(|s| for _ in 0..threads { s.spawn(|| loop {
        let g = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed); if all.lock().unwrap()[0].len() >= want { return; } let mut r = Rng::new(seed << 34 ^ g as u64); let ways = plans(6);
        let t = [0, 1].map(|_| pool[r.below(pool.len())].sets.iter().map(Mon::new).collect::<Vec<_>>()); let f = [0, 1].map(|s| pick(&t[s], &ways[r.below(ways.len())])); let c = chart(&f[0], &f[1]); let mut b = Battle::new(&f[0], &f[1], Dice::Keyed(r.next())); let j = &mind.judge; b.start(&mut Sends { judge: j, c: &c });
        for _ in 0..r.below(6) { if b.over() { break; } let l = j.moves(&b, &c).unwrap(); let (x, y) = (draw(&l[0], &mut r), draw(&l[1], &mut r)); b.play_turn([x[0], x[1], y[0], y[1]], &mut Sends { judge: j, c: &c }); }
        if b.over() || j.moves(&b, &c).unwrap().iter().any(|l| l.len() < 6) { continue; } let v = j.value(&b, &c); if (v - 0.5).abs() > 0.4 { continue; }
        let wide = Limits { time: Duration::from_millis(long), first: 64, root: 64, see: if old > 0 { 0 } else { 10 }, joint: old.max(8), start: 0, ..LIMITS }; let (_, js, val, p) = Search::new(j, &c, wide, r.next()).game(&b); let m = js[1].len();
        let mut line = vec![]; for (_, l) in &arms { let q = Search::new(j, &c, Limits { time: Duration::from_millis(ms), ..*l }, r.next()).run(&b);
            let mut z = [0f64; 5]; for s in 0..2 { let sg = if s == 0 { 1.0 } else { -1.0 }; let at = |i: usize, k: usize| if s == 0 { val[i * m + k] } else { val[k * m + i] };
                let own: Vec<f32> = (0..js[s].len()).map(|i| sg * (0..js[1 - s].len()).map(|k| at(i, k) * p[1 - s][k]).sum::<f32>()).collect(); let best: f32 = own.iter().zip(&p[s]).map(|(v, w)| v * w).sum();
                let mix: Vec<(usize, f32)> = q.mix[s].iter().filter_map(|x| Some((js[s].iter().position(|y| *y == x.0)?, x.1))).collect(); let t: f32 = mix.iter().map(|x| x.1).sum(); z[3] += (1.0 - t) as f64 / 2.0; if t < 0.01 { z[0] += 0.05; z[1] += 0.05; z[2] += 0.1; continue; }
                let top = mix.iter().max_by(|x, y| x.1.total_cmp(&y.1)).unwrap().0; z[0] += (best - own[top]) as f64 / 2.0; z[1] += (best - mix.iter().map(|(i, w)| own[*i] * w).sum::<f32>() / t) as f64 / 2.0;
                let worst = (0..js[1 - s].len()).map(|k| sg * mix.iter().map(|(i, w)| at(*i, k) * w).sum::<f32>() / t).fold(f32::MAX, f32::min); z[2] += (best - worst) as f64 / 2.0; } z[4] = q.nodes as f64; line.push(z); }
        let mut all = all.lock().unwrap(); for (l, z) in all.iter_mut().zip(line) { l.push(z); } if all[0].len() % 50 == 0 { eprintln!("{} positions", all[0].len()); }
    }); });
    let all = all.into_inner().unwrap(); let n = all[0].len() as f64; println!("{n} positions, {ms} ms, reference {long} ms: points given away by the likeliest action | the mix | the mix against its best answer; difference to the first arm");
    for (k, (name, _)) in arms.iter().enumerate() { let col = |i: usize| { let m = 100.0 * all[k].iter().map(|z| z[i]).sum::<f64>() / n; let d: Vec<f64> = all[k].iter().zip(&all[0]).map(|(x, y)| 100.0 * (x[i] - y[i])).collect(); let e = d.iter().sum::<f64>() / n; let sd = (d.iter().map(|x| (x - e) * (x - e)).sum::<f64>()).sqrt() / n; format!("{m:.2} ({e:+.2} ± {:.2})", 1.96 * sd) };
        println!("{name}: {} | {} | {}; outside {:.1}%, nodes {:.0}", col(0), col(1), col(2), 100.0 * all[k].iter().map(|z| z[3]).sum::<f64>() / n, all[k].iter().map(|z| z[4]).sum::<f64>() / n); }
}
