//! `bench TEAMS GAMES [WEIGHTS|-] [fast|deep|wide]`: games a second on one thread; with a weights file, its score against the built-in ones
use tyranitar::{battle::*, pilot::*, rng::Rng, team::*};
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let (teams, _) = parse_teams(&std::fs::read_to_string(&a[1]).unwrap(), "t"); let n: usize = a[2].parse().unwrap();
    let w2: Option<Weights> = a.get(3).filter(|x| *x != "-").map(|f| { let v: Vec<f32> = serde_json::from_str(&std::fs::read_to_string(f).unwrap()).unwrap(); v.try_into().unwrap() });
    let wide = match a.get(4).map(|x| x.as_str()) { Some("fast") => FAST, Some("deep") => DEEP, Some("wide") => WIDE, Some(x) if x.contains(':') => { let v: Vec<usize> = x.split(':').map(|y| y.parse().unwrap()).collect(); Width { one: v[0], joint: v[1], deep: false, rounds: v[2] } } _ => FULL };
    let t0 = std::time::Instant::now(); let threads = 4;
    let r: Vec<(f64, u64, f64, f64)> = std::thread::scope(|s| (0..threads).map(|k| { let teams = &teams; let w2 = &w2; s.spawn(move || {
        let (mut sc, mut turns, mut draws, mut sq) = (0.0, 0u64, 0.0, 0.0); let mut r = Rng::new(77 + k as u64);
        for g in 0..n / threads / 2 {
            let mut pick = || { let mut t = teams[r.below(teams.len())].sets.clone(); r.shuffle(&mut t); t.truncate(4); t.iter().map(Mon::new).collect::<Vec<_>>() };
            let (x, y) = (pick(), pick()); let mut two = 0.0;
            for sw in 0..2 {
                let (p, q) = if sw == 0 { (&x, &y) } else { (&y, &x) };
                let v = play_with(p, q, (k * 1_000_000 + g) as u64, [w2.as_ref().unwrap_or(&WEIGHTS), &WEIGHTS], [wide, WIDE], &mut |_, _| turns += 1);
                if v == 0.5 { draws += 1.0; } two += v as f64 / 2.0;
            }
            sc += two; sq += (two - 0.5) * (two - 0.5);
        }
        (sc, turns, draws, sq)
    }) }).collect::<Vec<_>>().into_iter().map(|h| h.join().unwrap()).collect());
    let el = t0.elapsed().as_secs_f64(); let (sc, tu, dr, sq) = r.iter().fold((0.0, 0, 0.0, 0.0), |a, b| (a.0 + b.0, a.1 + b.1, a.2 + b.2, a.3 + b.3)); let m = (n / threads / 2 * threads) as f64;
    println!("{:.0} games/s on {threads} threads, {:.1} turns a game, {:.1}% unfinished, score {:.1}% ± {:.1}", 2.0 * m / el, tu as f64 / m / 2.0, 100.0 * dr / m / 2.0, 100.0 * sc / m, 100.0 * sq.sqrt() / m);
}
