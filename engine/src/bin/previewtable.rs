//! The preview book as a table: how each of our plans does against each way an opponent's team is usually brought, so that the plan can be chosen by what
//! this opponent brings now (a page of `previewbook` is only right for the picks it was made from).
//!
//!   previewtable TEAM.txt THEIRS.txt picks=PICKS.json out=TABLE.jsonl [player=SPEC] [opp=SPEC] [quick=SPEC] [quickn=16] [plans=14] [games=24]
//!                [from=0] [n=999] [threads=4] [seed=1]
//!
//! PICKS.json (tools/swarm/their_picks.py): `{foe: [[[lead, lead, back, back] as species, weight], ...]}`, the commonest first. First every one of our plans
//! meets every pick in `quickn` games of the `quick` player. Kept are the best on the picks' weights, then the best answer to each pick in turn, up to
//! `plans`; those play `games` games a pick with `player` and `opp`. Every plan meets a pick with the same dice, half of the games from each side. A line per
//! opponent: `{"team", "foe", "us": our sets, "them": their six, "picks": [[four], weight]..., "plans": [four]..., "won": [[share a pick]... a plan],
//! "games", "quick": the same from the quick player}`. Opponents already in TABLE are skipped.
use std::collections::HashMap;
use std::io::Write;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use vgc::rng::Xoshiro;
use vgc::search::player::from_spec;
use vgc::search::preview::preview_options;
use vgc::sim::choice::TeamChoice;
use vgc::sim::Ctx;
use vgc::state::*;
use vgc::team::{parse_team_file, PokemonSet};

fn game(ours: &[PokemonSet], theirs: &[PokemonSet], plan: TeamChoice, pick: TeamChoice, us: &str, them: &str, seed: u64, side: usize) -> f64 {
    let (t0, t1) = if side == 0 { (ours, theirs) } else { (theirs, ours) };
    let mut b = Battle::new([t0, t1]);
    let mut rng = Xoshiro::new(seed);
    let mut cx = Ctx::new(&mut rng);
    b.team_preview(&mut cx, if side == 0 { [plan, pick] } else { [pick, plan] });
    let (mut p, mut q) = (from_spec(us, seed ^ 0x55), from_spec(them, seed ^ 0xAA));
    let mut steps = 0;
    while !b.ended && steps < 300 {
        steps += 1;
        let (x, y) = (p.choose(&b, side), q.choose(&b, 1 - side));
        b.choose(&mut cx, if side == 0 { [x, y] } else { [y, x] });
    }
    b.winner.map_or(0.5, |w| (w as usize == side) as u8 as f64)
}

/// Which plans to keep: the best on average over the picks' weights, then the best answer to each pick, likeliest pick first, round after round.
fn keep(won: &[Vec<f64>], weight: &[f64], n: usize) -> Vec<usize> {
    let mean = |i: usize| won[i].iter().zip(weight).map(|(a, w)| a * w).sum::<f64>();
    let mut all: Vec<usize> = (0..won.len()).collect();
    all.sort_by(|&a, &b| mean(b).total_cmp(&mean(a)));
    let mut out: Vec<usize> = all.iter().copied().take(n.div_ceil(2)).collect();
    while out.len() < n.min(won.len()) {
        let had = out.len();
        for k in 0..weight.len() {
            if out.len() >= n {
                break;
            }
            // an answer to one pick only counts with some of its worth against the rest
            let worth = |i: usize| won[i][k] + mean(i);
            if let Some(best) = all.iter().copied().filter(|i| !out.contains(i)).max_by(|&a, &b| worth(a).total_cmp(&worth(b))) {
                out.push(best);
            }
        }
        if out.len() == had {
            break;
        }
    }
    out
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let kv: HashMap<&str, &str> = args[3..].iter().filter_map(|a| a.split_once('=')).collect();
    let get = |k: &str, d: &str| kv.get(k).unwrap_or(&d).to_string();
    let num = |k: &str, d: &str| get(k, d).parse::<u64>().unwrap();
    let read = |f: &str| std::fs::read_to_string(f).unwrap_or_else(|e| panic!("{f}: {e}"));
    let (name, team) = parse_team_file(&read(&args[1])).unwrap().remove(0);
    let foes = parse_team_file(&read(&args[2])).unwrap();
    let picks: serde_json::Value = serde_json::from_str(&read(&get("picks", ""))).unwrap();
    let (us, them, quick) = (get("player", "quick"), get("opp", "quick"), get("quick", "lite"));
    let (threads, seed) = (num("threads", "4") as usize, num("seed", "1"));
    let (quickn, plans, games) = (num("quickn", "16") as usize, num("plans", "14") as usize, num("games", "24") as usize);
    let out = get("out", "table.jsonl");
    let done: Vec<String> = std::fs::read_to_string(&out).unwrap_or_default().lines().map(|l| serde_json::from_str::<serde_json::Value>(l).unwrap()["foe"].as_str().unwrap().to_string()).collect();
    let mut file = std::fs::OpenOptions::new().create(true).append(true).open(&out).unwrap();
    let d = vgc::dex::dex();
    let id = |s: &str| s.chars().filter(|c| c.is_alphanumeric()).collect::<String>().to_lowercase();
    for (o, (foe, theirs)) in foes.iter().enumerate().skip(num("from", "0") as usize).take(num("n", "999") as usize) {
        let Some(rows) = picks[foe].as_array().filter(|r| !r.is_empty()) else { continue };
        if done.contains(foe) {
            continue;
        }
        let t0 = std::time::Instant::now();
        let ids: Vec<String> = theirs.iter().map(|s| id(&d.sp(s.species).name)).collect();
        let at = |s: &str| {
            let x = id(s);
            let hit = ids.iter().position(|y| *y == x).or_else(|| ids.iter().position(|y| y.starts_with(&x) || x.starts_with(y.as_str())));
            hit.unwrap_or_else(|| panic!("{foe}: {s} isn't in the team")) as u8
        };
        let their: Vec<(TeamChoice, f64)> = rows
            .iter()
            .map(|r| {
                let four: Vec<u8> = r[0].as_array().unwrap().iter().map(|s| at(s.as_str().unwrap())).collect();
                (TeamChoice(four.try_into().expect("a pick is four")), r[1].as_f64().unwrap())
            })
            .collect();
        let sum: f64 = their.iter().map(|p| p.1).sum();
        let weight: Vec<f64> = their.iter().map(|p| p.1 / sum).collect();
        let sd = seed.wrapping_mul(0x9E37_79B9_7F4A_7C15) ^ (o as u64 + 1).wrapping_mul(0xD1B5_4A32_D192_ED03);
        // each of `ours` against each pick, `n` games
        let run = |ours: &[TeamChoice], n: usize, p: &str, q: &str, salt: u64| -> Vec<Vec<f64>> {
            let (next, won) = (AtomicUsize::new(0), Mutex::new(vec![vec![0f64; their.len()]; ours.len()]));
            let cells = ours.len() * their.len();
            std::thread::scope(|s| {
                for _ in 0..threads {
                    s.spawn(|| loop {
                        let k = next.fetch_add(1, Ordering::SeqCst);
                        if k >= cells * n {
                            break;
                        }
                        let (c, g) = (k % cells, k / cells);
                        let (i, j) = (c / their.len(), c % their.len());
                        let dice = sd ^ salt ^ ((g / 2 + 1) as u64).wrapping_mul(0xA24B_AED4_963E_E407) ^ ((j + 1) as u64).wrapping_mul(0x8CB9_2BA7_2F3D_8DD7);
                        let v = game(&team, theirs, ours[i], their[j].0, p, q, dice, g % 2);
                        won.lock().unwrap()[i][j] += v / n as f64;
                    });
                }
            });
            won.into_inner().unwrap()
        };
        let all = preview_options(team.len());
        let fast = run(&all, quickn, &quick, &quick, 0x5151);
        let kept = keep(&fast, &weight, plans);
        let ours: Vec<TeamChoice> = kept.iter().map(|&i| all[i]).collect();
        let quick_s = t0.elapsed().as_secs_f64();
        let won = run(&ours, games, &us, &them, 0);
        let round = |v: &[Vec<f64>]| -> Vec<Vec<f64>> { v.iter().map(|r| r.iter().map(|x| (x * 1e4).round() / 1e4).collect()).collect() };
        let us_six: Vec<_> = team
            .iter()
            .map(|p| serde_json::json!({"species": d.sp(p.species).name, "item": d.item(p.item).name, "moves": p.moves.iter().map(|&m| &d.mv(m).name).collect::<Vec<_>>()}))
            .collect();
        let page = serde_json::json!({"team": name, "foe": foe, "us": us_six, "them": theirs.iter().map(|p| &d.sp(p.species).name).collect::<Vec<_>>(),
            "picks": their.iter().map(|p| (p.0 .0, p.1)).collect::<Vec<_>>(), "plans": ours.iter().map(|p| p.0).collect::<Vec<_>>(),
            "won": round(&won), "games": games, "quick": round(&kept.iter().map(|&i| fast[i].clone()).collect::<Vec<_>>())});
        writeln!(file, "{page}").unwrap();
        let mean = |i: usize| won[i].iter().zip(&weight).map(|(a, w)| a * w).sum::<f64>();
        let best = (0..ours.len()).max_by(|&a, &b| mean(a).total_cmp(&mean(b))).unwrap();
        println!("{foe}: {} plans x {} picks, best on average {:?} {:.1}% | {:.0} s, {quick_s:.0} of them before the search", ours.len(), their.len(), ours[best].0, 100.0 * mean(best), t0.elapsed().as_secs_f64());
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_the_best_on_average_and_an_answer_to_each_pick() {
        // plan 0 is best on average, 3 the only answer to the rare pick
        let won = vec![vec![0.7, 0.2], vec![0.65, 0.2], vec![0.6, 0.1], vec![0.3, 0.9], vec![0.1, 0.1]];
        let k = keep(&won, &[0.8, 0.2], 4);
        assert_eq!(k.len(), 4);
        assert_eq!(k[0], 0);
        assert!(k.contains(&3) && !k.contains(&4));
        assert_eq!(keep(&won, &[0.8, 0.2], 9).len(), 5);
    }
}
