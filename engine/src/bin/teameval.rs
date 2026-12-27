//! Scores each team of a file against a gauntlet: `teameval TEAMS GAUNTLET [games=200] [threads=4] [player=quick] [matrix=FILE]
//! [seed=1] [opp=SPEC] [leads=FILE] [field=1]`. `opp` plays the gauntlet's side (default: `player`), e.g. `human` for opponents who play
//! like the human games. Every team meets the same opponents with the same seeds, on both sides in turn; prints the score with
//! a 95% interval, best first.
//!
//! `leads=FILE`: the gauntlet's side brings and leads as those lists really did. FILE is JSON by the gauntlet team's
//! name in the team file: `{"NAME": {"games": N, "leads": {"A+B": times}, "seen": {"A": times}}}` (species names;
//! teambuilder/meta/ladder-field/previews.json). Its four are drawn from what `PreviewHistory` makes of that, mixed
//! with the human model's preview by n / (n + 3), as in the engine's memory of an opponent. A team not in FILE
//! previews as `opp` does. `field=1`: gauntlet teams are met as often as FILE's `games` say instead of evenly.
//!
//! `own=MS [rh=FILE]`: the teams' side previews as Dragonite does, its race for MS milliseconds once per team and gauntlet team, every game between
//! them drawing from that, whatever `player` would do; `rh`: the race's second human model. `foes=N`: only N draws of a gauntlet team, met in
//! turn, so that each team needs no more than N of those previews.
//!
//! `book=BOOK.jsonl`: the teams' side brings what `previewbook` found best against the gauntlet team, if it's in there; else as above.
//!
//! `out=FILE`: a line per game, `team<TAB>game<TAB>gauntlet team<TAB>score`, so two players' runs with one seed can be
//! compared game by game.
use std::collections::HashMap;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::{from_spec, Player};
use vgc::search::preview::{draw_plan, own_plans, real_pick, seen, PreviewHistory, Seen};
use vgc::sim::choice::TeamChoice;
use vgc::sim::Ctx;
use vgc::state::*;
use vgc::team::{parse_team_file, PokemonSet};

/// `real`: the side that previews as real players did with its team, and those previews. `own`: the four of the side that isn't the gauntlet's.
fn play(a: &mut dyn Player, b: &mut dyn Player, t0: &[PokemonSet], t1: &[PokemonSet], seed: u64, real: Option<(usize, &PreviewHistory)>, own: Option<(usize, TeamChoice)>) -> f32 {
    let mut battle = Battle::new([t0, t1]);
    let mut rng = Xoshiro::new(seed);
    let mut cx = Ctx::new(&mut rng);
    let mut pick = |side: usize| match real {
        _ if own.is_some_and(|o| o.0 == side) => own.unwrap().1,
        Some((s, h)) if s == side => real_pick(&battle, side, h, &mut Xoshiro::new(seed ^ 0x1EAD)),
        _ if side == 0 => a.team_preview(&battle, 0),
        _ => b.team_preview(&battle, 1),
    };
    let picks = [pick(0), pick(1)];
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
    let leads: Option<serde_json::Value> = kv.get("leads").map(|f| serde_json::from_str(&std::fs::read_to_string(f).unwrap()).unwrap());
    let real: Vec<Option<Seen>> = gauntlet
        .iter()
        .map(|(n, t)| leads.as_ref().and_then(|v| v.get(n)).map(|v| seen(v, n, t)))
        .collect();
    if leads.is_some() {
        eprintln!("{} of {} gauntlet teams with real previews", real.iter().flatten().count(), gauntlet.len());
    }
    let field = get("field", "0") == "1";
    let weights: Vec<f64> = real.iter().map(|r| if field { r.as_ref().map_or(0.0, |r| r.games) } else { 1.0 }).collect();
    let total: f64 = weights.iter().sum();
    assert!(total > 0.0, "field=1 needs leads=FILE with the gauntlet's teams");
    let own: u64 = get("own", "0").parse().unwrap();
    let foes: u64 = get("foes", "0").parse().unwrap();
    let human2 = kv.get("rh").map(|f| vgc::search::human::load_model(f).expect("rh= file"));
    let book: HashMap<(String, String), [u8; 4]> = kv.get("book").map_or(HashMap::new(), |f| {
        let text = std::fs::read_to_string(f).unwrap();
        let row = |l| serde_json::from_str::<serde_json::Value>(l).unwrap();
        text.lines().map(row).map(|v| ((v["team"].as_str().unwrap().into(), v["foe"].as_str().unwrap().into()), serde_json::from_value(v["plan"].clone()).unwrap())).collect()
    });
    type Plans = std::sync::Arc<Vec<(TeamChoice, f32)>>;
    let plans: Mutex<HashMap<(usize, usize), Plans>> = Mutex::default();
    let jobs: Vec<(usize, usize)> = (0..teams.len()).flat_map(|t| (0..games).map(move |g| (t, g))).collect();
    let next = AtomicUsize::new(0);
    let scores = Mutex::new(vec![0f64; teams.len()]);
    // per (team, gauntlet team): score and games, for `matrix=FILE`
    let lines = Mutex::new(String::new());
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
                // who it meets: a draw of its own with `foes`
                let mut turn = Xoshiro::new(seed ^ (g as u64 / 2 % foes.max(1) + 1).wrapping_mul(0xD1B5_4A32_D192_ED03));
                let r2 = if foes > 0 { &mut turn } else { &mut r };
                let o = if field {
                    let mut x = r2.random(1 << 24) as f64 / (1 << 24) as f64 * total;
                    weights.iter().position(|w| { x -= w; x < 0.0 }).unwrap_or(gauntlet.len() - 1)
                } else {
                    r2.random(gauntlet.len() as u32) as usize
                };
                let h = real[o].as_ref().map(|r| &r.hist);
                let sd = r.next_u64();
                let known = book.get(&(teams[t].0.clone(), gauntlet[o].0.clone())).map(|p| TeamChoice(*p));
                let four = known.or_else(|| (own > 0).then(|| {
                    let known = plans.lock().unwrap().get(&(t, o)).cloned();
                    let p = known.unwrap_or_else(|| {
                        let p: Plans = std::sync::Arc::new(own_plans(&Battle::new([&teams[t].1, &gauntlet[o].1]), own, seed ^ o as u64, h, human2));
                        plans.lock().unwrap().entry((t, o)).or_insert(p).clone()
                    });
                    draw_plan(&p, &mut Xoshiro::new(sd ^ 0x0417))
                }));
                let mut pa = from_spec(&player, sd ^ 0x55);
                let mut pb = from_spec(&opp, sd ^ 0xAA);
                let v = if g % 2 == 0 {
                    play(pa.as_mut(), pb.as_mut(), &teams[t].1, &gauntlet[o].1, sd, h.map(|h| (1, h)), four.map(|x| (0, x)))
                } else {
                    1.0 - play(pb.as_mut(), pa.as_mut(), &gauntlet[o].1, &teams[t].1, sd, h.map(|h| (0, h)), four.map(|x| (1, x)))
                };
                scores.lock().unwrap()[t] += v as f64;
                *lines.lock().unwrap() += &format!("{}\t{g}\t{}\t{v}\n", teams[t].0, gauntlet[o].0);
                let mut c = cells.lock().unwrap();
                c[t * gauntlet.len() + o].0 += v as f64;
                c[t * gauntlet.len() + o].1 += 1;
            });
        }
    });
    let scores = scores.into_inner().unwrap();
    if let Some(f) = kv.get("out") {
        std::fs::write(f, lines.into_inner().unwrap()).unwrap();
    }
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
