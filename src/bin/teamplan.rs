//! A game plan for one team against each team of a gauntlet: `teamplan TEAMS GAUNTLET [team=N] [games=40]
//! [threads=4] [ms=1500] [player=quick] [seed=1] [human=0.9]`. `human`: the weight of the human players' preview
//! habits in the opponent's preview, as the engine's own (`engine`'s default). For each opponent: what to bring and
//! lead (the team preview matrix game, `ms` of playouts), and the win rate when the team previews that way and
//! `player` plays both sides. Prints a Markdown table, worst matchups first.
use std::collections::HashMap;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use vgc::dex::dex;
use vgc::rng::Xoshiro;
use vgc::search::player::from_spec;
use vgc::search::preview::{preview_search, PreviewResult};
use vgc::sim::choice::TeamChoice;
use vgc::sim::Ctx;
use vgc::state::*;
use vgc::team::{parse_team_file, PokemonSet};

fn play(player: &str, ours: &[PokemonSet], theirs: &[PokemonSet], plan: &PreviewResult, seed: u64) -> f32 {
    let mut battle = Battle::new([ours, theirs]);
    let mut rng = Xoshiro::new(seed);
    let mut pa = from_spec(player, seed ^ 0x55);
    let mut pb = from_spec(player, seed ^ 0xAA);
    let mine = plan.pick(&mut rng);
    let picks = [mine, pb.team_preview(&battle, 1)];
    let mut cx = Ctx::new(&mut rng);
    battle.team_preview(&mut cx, picks);
    let mut steps = 0;
    while !battle.ended && steps < 300 {
        steps += 1;
        let c0 = pa.choose(&battle, 0);
        let c1 = pb.choose(&battle, 1);
        battle.choose(&mut cx, [c0, c1]);
    }
    match battle.winner {
        Some(0) => 1.0,
        Some(_) => 0.0,
        None => 0.5,
    }
}

fn names(t: &[PokemonSet], c: &TeamChoice) -> String {
    let n = |i: u8| dex().sp(t[i as usize].species).name.clone();
    format!("{} + {} / {} + {}", n(c.0[0]), n(c.0[1]), n(c.0[2]), n(c.0[3]))
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    if args.len() < 3 {
        eprintln!("usage: teamplan TEAMS GAUNTLET [team=N] [games=40] [threads=4] [ms=1500] [player=quick] [seed=1]");
        std::process::exit(1);
    }
    let kv: HashMap<String, String> =
        args[3..].iter().filter_map(|a| a.split_once('=').map(|(k, v)| (k.to_string(), v.to_string()))).collect();
    let get = |k: &str, d: &str| kv.get(k).cloned().unwrap_or_else(|| d.to_string());
    let games: usize = get("games", "40").parse().unwrap();
    let threads: usize = get("threads", "4").parse().unwrap();
    let ms: u64 = get("ms", "1500").parse().unwrap();
    let player = get("player", "quick");
    let seed: u64 = get("seed", "1").parse().unwrap();
    let human: f32 = get("human", "0.9").parse().unwrap();
    let teams = parse_team_file(&std::fs::read_to_string(&args[1]).unwrap()).unwrap();
    let (tname, ours) = &teams[get("team", "0").parse::<usize>().unwrap()];
    let gauntlet = parse_team_file(&std::fs::read_to_string(&args[2]).unwrap()).unwrap();
    let next = AtomicUsize::new(0);
    let rows = Mutex::new(vec![]);
    std::thread::scope(|s| {
        for _ in 0..threads {
            s.spawn(|| loop {
                let k = next.fetch_add(1, Ordering::SeqCst);
                if k >= gauntlet.len() {
                    break;
                }
                let theirs = &gauntlet[k].1;
                let b = Battle::new([ours.as_slice(), theirs.as_slice()]);
                let plan = preview_search(&b, 0, ms, 1, seed ^ k as u64, 3, human);
                let mut r = Xoshiro::new(seed.wrapping_mul(0x9E3779B97F4A7C15) ^ k as u64);
                let score: f32 = (0..games).map(|_| play(&player, ours, theirs, &plan, r.next_u64())).sum();
                let mut order: Vec<usize> = (0..plan.options.len()).collect();
                order.sort_by(|&a, &b| plan.policy[b].partial_cmp(&plan.policy[a]).unwrap());
                let opts: Vec<String> = order
                    .iter()
                    .take(3)
                    .filter(|&&i| plan.policy[i] >= 0.05)
                    .map(|&i| format!("{} ({:.0}%)", names(ours, &plan.options[i]), 100.0 * plan.policy[i]))
                    .collect();
                let opp: Vec<String> = theirs.iter().map(|s| dex().sp(s.species).name.clone()).collect();
                // "Player - 1st Event (record)" -> "1st Event (record)"
                let full = gauntlet[k].0.trim_start_matches("[gen9championsvgc2026regmd] ");
                let label = full.split_once(" - ").map_or(full, |x| x.1).replace("2027 Las Vegas Pokémon VGC Regional Championships", "Las Vegas Regional");
                rows.lock().unwrap().push((score / games as f32, label, opp.join(", "), opts.join("; ")));
            });
        }
    });
    let mut rows = rows.into_inner().unwrap();
    rows.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap());
    let total: f32 = rows.iter().map(|r| r.0).sum::<f32>() / rows.len().max(1) as f32;
    let names: Vec<String> = ours.iter().map(|s| dex().sp(s.species).name.clone()).collect();
    println!("# Game plan: {} ({})\n", names.join(" / "), tname);
    println!(
        "Against {} teams, {games} games each ({player} on both sides, our preview from {ms} ms of playouts): {:.1}% overall.\n",
        rows.len(),
        100.0 * total
    );
    println!("| Win % | Opponent | Their team | Bring: leads / back (share) |");
    println!("|---|---|---|---|");
    for (w, label, opp, opts) in rows {
        println!("| {:.0} | {} | {} | {} |", 100.0 * w, label, opp, opts);
    }
}
