//! Random self-play: plays battles between teams with uniformly random legal choices, to shake out simulator bugs
//! and measure speed. `selfplay [TEAM_FILE] [GAMES] [SEED] [--log]`
use std::time::Instant;
use vgc::rng::{Rng, Xoshiro};
use vgc::sim::choice::TeamChoice;
use vgc::sim::Ctx;
use vgc::state::*;
use vgc::team::parse_team_file;

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let file = args.get(1).cloned().unwrap_or_else(|| "teams/sample/generated.txt".into());
    let games: usize = args.get(2).and_then(|s| s.parse().ok()).unwrap_or(1000);
    let seed: u64 = args.get(3).and_then(|s| s.parse().ok()).unwrap_or(1);
    let log = args.iter().any(|a| a == "--log");
    let teams = parse_team_file(&std::fs::read_to_string(&file).expect("team file")).expect("teams");
    let mut rng = Xoshiro::new(seed);
    let t0 = Instant::now();
    let (mut turns, mut wins, mut long) = (0usize, [0usize; 3], 0usize);
    for g in 0..games {
        let a = rng.random(teams.len() as u32) as usize;
        let b = rng.random(teams.len() as u32) as usize;
        let mut lines = vec![];
        let mut b_rng = Xoshiro::new(seed.wrapping_mul(1000003).wrapping_add(g as u64));
        let mut battle = Battle::new([&teams[a].1, &teams[b].1]);
        let res = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
            let mut cx = if log { Ctx::with_log(&mut b_rng, &mut lines) } else { Ctx::new(&mut b_rng) };
            let mut pick = |n: usize, r: &mut Xoshiro| {
                let mut idx: Vec<u8> = (0..n as u8).collect();
                for i in (1..idx.len()).rev() {
                    let j = r.random(i as u32 + 1) as usize;
                    idx.swap(i, j);
                }
                TeamChoice([idx[0], idx[1], idx[2], idx[3]])
            };
            let mut prng = Xoshiro::new(seed ^ (g as u64) << 20);
            let picks = [pick(teams[a].1.len(), &mut prng), pick(teams[b].1.len(), &mut prng)];
            battle.team_preview(&mut cx, picks);
            let mut steps = 0;
            while !battle.ended && steps < 1000 {
                steps += 1;
                let c0 = battle.legal_choices(0, false);
                let c1 = battle.legal_choices(1, false);
                let ch = [c0[prng.random(c0.len() as u32) as usize], c1[prng.random(c1.len() as u32) as usize]];
                battle.choose(&mut cx, ch);
            }
        }));
        if let Err(e) = res {
            let msg = e.downcast_ref::<String>().cloned().or_else(|| e.downcast_ref::<&str>().map(|s| s.to_string()));
            eprintln!("game {g} ({} vs {}) panicked at turn {}: {:?}", teams[a].0, teams[b].0, battle.turn, msg);
            if log {
                for l in lines.iter().rev().take(40).collect::<Vec<_>>().into_iter().rev() {
                    eprintln!("{l}");
                }
            }
            std::process::exit(1);
        }
        if !battle.ended {
            long += 1;
        }
        turns += battle.turn as usize;
        wins[battle.winner.map(|w| w as usize).unwrap_or(2)] += 1;
    }
    let dt = t0.elapsed().as_secs_f64();
    println!(
        "{games} games, {turns} turns ({:.1}/game), p1 {} p2 {} tie {}, unfinished {long}; {:.0} games/s, {:.0} turns/s",
        turns as f64 / games as f64,
        wins[0],
        wins[1],
        wins[2],
        games as f64 / dt,
        turns as f64 / dt
    );
}
