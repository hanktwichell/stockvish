//! Plays two players against each other in the simulator: `arena P1 P2 GAMES [THREADS] [SEED] [TEAM_FILE]`.
//! Players: random, greedy, search:MS. Sides alternate; each game draws two teams from the file.
//! `WHOLE_TEAMS=1`: no team preview, all six play (the random formats; teams from `tools/random_sets.js --paste`).
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::{from_spec, Player};
use vgc::sim::Ctx;
use vgc::state::*;
use vgc::team::parse_team_file;

fn play(a: &mut dyn Player, b: &mut dyn Player, t0: &[vgc::team::PokemonSet], t1: &[vgc::team::PokemonSet], seed: u64) -> (Option<u8>, u16) {
    let mut battle = Battle::new([t0, t1]);
    let mut rng = Xoshiro::new(seed);
    let mut cx = Ctx::new(&mut rng);
    if std::env::var("WHOLE_TEAMS").is_ok() {
        battle.start_whole(&mut cx);
    } else {
        let picks = [a.team_preview(&battle, 0), b.team_preview(&battle, 1)];
        battle.team_preview(&mut cx, picks);
    }
    let mut steps = 0;
    while !battle.ended && steps < 400 {
        steps += 1;
        let c0 = a.choose(&battle, 0);
        let c1 = b.choose(&battle, 1);
        a.observe(&battle, 0, c1);
        b.observe(&battle, 1, c0);
        battle.choose(&mut cx, [c0, c1]);
    }
    (battle.winner, battle.turn)
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let p1 = args.get(1).cloned().unwrap_or_else(|| "search:100".into());
    let p2 = args.get(2).cloned().unwrap_or_else(|| "random".into());
    let games: usize = args.get(3).and_then(|s| s.parse().ok()).unwrap_or(100);
    let threads: usize = args.get(4).and_then(|s| s.parse().ok()).unwrap_or(4);
    let seed: u64 = args.get(5).and_then(|s| s.parse().ok()).unwrap_or(1);
    let file = args.get(6).cloned().unwrap_or_else(|| "teams/sample/generated.txt".into());
    let teams = parse_team_file(&std::fs::read_to_string(&file).unwrap()).unwrap();
    let next = AtomicUsize::new(0);
    let res = Mutex::new((0f64, 0usize, 0usize, 0usize, 0u64));
    std::thread::scope(|s| {
        for _ in 0..threads {
            s.spawn(|| loop {
                let g = next.fetch_add(1, Ordering::SeqCst);
                if g >= games {
                    break;
                }
                let mut r = Xoshiro::new(seed.wrapping_mul(7919).wrapping_add(g as u64 / 2));
                let ta = r.random(teams.len() as u32) as usize;
                let tb = r.random(teams.len() as u32) as usize;
                // each pair of games swaps sides and teams
                let swap = g % 2 == 1;
                let mut pa = from_spec(&p1, seed ^ (g as u64) << 8);
                let mut pb = from_spec(&p2, seed ^ (g as u64) << 8 ^ 0xABCDEF);
                let (t_a, t_b) = if swap { (&teams[tb].1, &teams[ta].1) } else { (&teams[ta].1, &teams[tb].1) };
                let gseed = r.next_u64();
                let (w, turns) = if swap {
                    let (w, t) = play(pb.as_mut(), pa.as_mut(), t_b, t_a, gseed);
                    (w.map(|x| 1 - x), t)
                } else {
                    play(pa.as_mut(), pb.as_mut(), t_a, t_b, gseed)
                };
                let mut m = res.lock().unwrap();
                match w {
                    Some(0) => {
                        m.0 += 1.0;
                        m.1 += 1
                    }
                    Some(_) => m.2 += 1,
                    None => {
                        m.0 += 0.5;
                        m.3 += 1
                    }
                }
                m.4 += turns as u64;
            });
        }
    });
    let (score, w, l, t, turns) = *res.lock().unwrap();
    let n = games as f64;
    let p = score / n;
    let z = 1.96;
    let den = 1.0 + z * z / n;
    let centre = (p + z * z / (2.0 * n)) / den;
    let half = z * ((p * (1.0 - p) / n + z * z / (4.0 * n * n)).sqrt()) / den;
    let elo = |p: f64| -400.0 * (1.0 / p.clamp(1e-3, 1.0 - 1e-3) - 1.0).log10();
    println!(
        "{p1} vs {p2}: {w}-{l}-{t} score {:.3} [{:.3}, {:.3}] Elo {:+.0} [{:+.0}, {:+.0}], {:.1} turns/game",
        p,
        centre - half,
        centre + half,
        elo(p),
        elo(centre - half),
        elo(centre + half),
        turns as f64 / n
    );
}
