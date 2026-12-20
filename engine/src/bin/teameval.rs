//! Scores each team of a file against a gauntlet: `teameval TEAMS GAUNTLET [games=200] [threads=4] [player=quick] [matrix=FILE]
//! [seed=1] [opp=SPEC]`. `opp` plays the gauntlet's side (default: `player`), e.g. `human` for opponents who play
//! like the human games. Every team meets the same opponents with the same seeds, on both sides in turn; prints the score with
//! a 95% interval, best first.
use std::collections::HashMap;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::{from_spec, Player};
use vgc::sim::Ctx;
use vgc::state::*;
use vgc::team::{parse_team_file, PokemonSet};

fn play(a: &mut dyn Player, b: &mut dyn Player, t0: &[PokemonSet], t1: &[PokemonSet], seed: u64) -> f32 {
    let mut battle = Battle::new([t0, t1]);
    let mut rng = Xoshiro::new(seed);
    let mut cx = Ctx::new(&mut rng);
    let picks = [a.team_preview(&battle, 0), b.team_preview(&battle, 1)];
    battle.team_preview(&mut cx, picks);
    let mut steps = 0;
    while !battle.ended && steps < 300 {
        steps += 1;
        let c0 = a.choose(&battle, 0);
        let c1 = b.choose(&battle, 1);
        battle.choose(&mut cx, [c0, c1]);
    }
    match battle.winner {
        Some(0) => 1.0,
        Some(_) => 0.0,
        None => 0.5,
    }
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let kv: HashMap<String, String> =
        args[3..].iter().filter_map(|a| a.split_once('=').map(|(k, v)| (k.to_string(), v.to_string()))).collect();
    let get = |k: &str, d: &str| kv.get(k).cloned().unwrap_or_else(|| d.to_string());
    let games: usize = get("games", "200").parse().unwrap();
    let threads: usize = get("threads", "4").parse().unwrap();
    let player = get("player", "quick");
    let opp = get("opp", &player);
    let seed: u64 = get("seed", "1").parse().unwrap();
    let teams = parse_team_file(&std::fs::read_to_string(&args[1]).unwrap()).unwrap();
    let gauntlet = parse_team_file(&std::fs::read_to_string(&args[2]).unwrap()).unwrap();
    let jobs: Vec<(usize, usize)> = (0..teams.len()).flat_map(|t| (0..games).map(move |g| (t, g))).collect();
    let next = AtomicUsize::new(0);
    let scores = Mutex::new(vec![0f64; teams.len()]);
    // per (team, gauntlet team): score and games, for `matrix=FILE`
    let cells = Mutex::new(vec![(0f64, 0u32); teams.len() * gauntlet.len()]);
    std::thread::scope(|s| {
        for _ in 0..threads {
            s.spawn(|| loop {
                let k = next.fetch_add(1, Ordering::SeqCst);
                if k >= jobs.len() {
                    break;
                }
                let (t, g) = jobs[k];
                let mut r = Xoshiro::new(seed ^ (g as u64 / 2).wrapping_mul(0x9E3779B97F4A7C15));
                let o = r.random(gauntlet.len() as u32) as usize;
                let sd = r.next_u64();
                let mut pa = from_spec(&player, sd ^ 0x55);
                let mut pb = from_spec(&opp, sd ^ 0xAA);
                let v = if g % 2 == 0 {
                    play(pa.as_mut(), pb.as_mut(), &teams[t].1, &gauntlet[o].1, sd)
                } else {
                    1.0 - play(pb.as_mut(), pa.as_mut(), &gauntlet[o].1, &teams[t].1, sd)
                };
                scores.lock().unwrap()[t] += v as f64;
                let mut c = cells.lock().unwrap();
                c[t * gauntlet.len() + o].0 += v as f64;
                c[t * gauntlet.len() + o].1 += 1;
            });
        }
    });
    let scores = scores.into_inner().unwrap();
    if let Some(f) = args.iter().find_map(|a| a.strip_prefix("matrix=")) {
        // one row per team, one column per gauntlet team: "score/games"
        let cells = cells.into_inner().unwrap();
        let mut out = String::from("team");
        for g in &gauntlet {
            out += &format!("\t{}", g.0);
        }
        out += "\n";
        for (t, team) in teams.iter().enumerate() {
            out += &team.0;
            for o in 0..gauntlet.len() {
                let (w, n) = cells[t * gauntlet.len() + o];
                out += &format!("\t{}/{}", w, n);
            }
            out += "\n";
        }
        std::fs::write(f, out).unwrap();
    }
    let mut order: Vec<usize> = (0..teams.len()).collect();
    order.sort_by(|&a, &b| scores[b].partial_cmp(&scores[a]).unwrap());
    for i in order {
        let p = scores[i] / games as f64;
        let half = 1.96 * (p * (1.0 - p) / games as f64).sqrt();
        let names: Vec<String> = teams[i].1.iter().map(|s| vgc::dex::dex().sp(s.species).name.clone()).collect();
        println!("{:.3} ±{:.3}  {}  {}", p, half, teams[i].0, names.join(" / "));
    }
}
