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
//! `out=FILE`: a line per game, `team<TAB>game<TAB>gauntlet team<TAB>score`, so two players' runs with one seed can be
//! compared game by game.
use std::collections::HashMap;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::{from_spec, Player};
use vgc::search::preview::{preview_options, PreviewHistory};
use vgc::sim::choice::TeamChoice;
use vgc::sim::Ctx;
use vgc::state::*;
use vgc::team::{parse_team_file, PokemonSet};

/// One gauntlet team's previews as FILE has them.
struct Seen {
    games: f64,
    hist: PreviewHistory,
}

fn seen(v: &serde_json::Value, name: &str, team: &[PokemonSet]) -> Seen {
    let id = |s: &str| s.chars().filter(|c| c.is_alphanumeric()).collect::<String>().to_lowercase();
    let ids: Vec<String> = team.iter().map(|s| id(&vgc::dex::dex().sp(s.species).name)).collect();
    let at = |s: &str| {
        let x = id(s);
        let hit = ids.iter().position(|y| *y == x).or_else(|| ids.iter().position(|y| y.starts_with(&x) || x.starts_with(y.as_str())));
        hit.unwrap_or_else(|| panic!("{name}: {s} isn't in the team")) as u8
    };
    let mut h = PreviewHistory::default();
    for (k, n) in v["leads"].as_object().into_iter().flatten() {
        let (a, b) = k.split_once('+').unwrap_or_else(|| panic!("{name}: lead pair {k}"));
        let n = n.as_f64().unwrap_or(0.0) as f32;
        h.leads.push(((at(a), at(b)), n));
        h.n += n;
    }
    for (k, n) in v["seen"].as_object().into_iter().flatten() {
        h.brought[at(k) as usize] = n.as_f64().unwrap_or(0.0) as f32;
    }
    Seen { games: v["games"].as_f64().unwrap_or(h.n as f64), hist: h }
}

/// A pick drawn from those previews and the human model's.
fn real_pick(b: &Battle, side: usize, h: &PreviewHistory, rng: &mut Xoshiro) -> TeamChoice {
    let opts = preview_options(b.sides[side].n as usize);
    let mut q = h.probs(&opts);
    if let Some(hm) = vgc::search::human::model() {
        let m = hm.preview_probs(b, side, &opts);
        let w = h.n / (h.n + 3.0);
        if m.len() == q.len() {
            q.iter_mut().zip(&m).for_each(|(a, b)| *a = w * *a + (1.0 - w) * b);
        }
    }
    let mut r = rng.random(1 << 24) as f32 / (1 << 24) as f32 * q.iter().sum::<f32>();
    for (o, p) in opts.iter().zip(&q) {
        if r < *p {
            return *o;
        }
        r -= p;
    }
    opts[opts.len() - 1]
}

/// `real`: the side that previews as real players did with its team, and those previews.
fn play(a: &mut dyn Player, b: &mut dyn Player, t0: &[PokemonSet], t1: &[PokemonSet], seed: u64, real: Option<(usize, &PreviewHistory)>) -> f32 {
    let mut battle = Battle::new([t0, t1]);
    let mut rng = Xoshiro::new(seed);
    let mut cx = Ctx::new(&mut rng);
    let mut pick = |side: usize| match real {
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
                let o = if field {
                    let mut x = r.random(1 << 24) as f64 / (1 << 24) as f64 * total;
                    weights.iter().position(|w| { x -= w; x < 0.0 }).unwrap_or(gauntlet.len() - 1)
                } else {
                    r.random(gauntlet.len() as u32) as usize
                };
                let h = real[o].as_ref().map(|r| &r.hist);
                let sd = r.next_u64();
                let mut pa = from_spec(&player, sd ^ 0x55);
                let mut pb = from_spec(&opp, sd ^ 0xAA);
                let v = if g % 2 == 0 {
                    play(pa.as_mut(), pb.as_mut(), &teams[t].1, &gauntlet[o].1, sd, h.map(|h| (1, h)))
                } else {
                    1.0 - play(pb.as_mut(), pa.as_mut(), &gauntlet[o].1, &teams[t].1, sd, h.map(|h| (0, h)))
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
