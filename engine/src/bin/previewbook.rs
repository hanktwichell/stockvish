//! An opening book for team preview: which four, and which two in front, does best against each team of a file when the real search plays the games.
//!
//!   previewbook TEAM.txt THEIRS.txt out=BOOK.jsonl [leads=FILE] [player=SPEC] [opp=SPEC] [quick=SPEC] [quickn=64] [race=8000] [rh=FILE]
//!               [stages=12x16,6x32,3x64] [from=0] [n=999] [threads=4] [seed=1]
//!
//! For each of THEIRS: all our plans meet it in `quickn` games of the `quick` player; the best of them, and every plan Dragonite's own race (`race` ms) would
//! play, go through `stages` (plans x games each, the games adding up) with `player` on our side and `opp` on theirs, whose previews are drawn as `teameval`'s
//! `leads=` does. All plans of a stage meet the same picks and dice. A line per opponent: `{"team", "foe", "us": our sets, "them": their six, "plan", "score", "games", "race": the race's plans and
//! shares, "tried": [[plan, score, games]...], "brought": the share of games `leads=` has each of theirs in}`. Opponents already in BOOK are skipped. `teameval book=BOOK` plays by it.
use std::collections::HashMap;
use std::io::Write;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use vgc::rng::Xoshiro;
use vgc::search::player::from_spec;
use vgc::search::preview::{own_plans, preview_options, real_pick, seen, PreviewHistory};
use vgc::sim::choice::TeamChoice;
use vgc::sim::Ctx;
use vgc::state::*;
use vgc::team::{parse_team_file, PokemonSet};

fn game(ours: &[PokemonSet], theirs: &[PokemonSet], plan: TeamChoice, hist: &PreviewHistory, us: &str, them: &str, seed: u64, side: usize) -> f64 {
    let (t0, t1) = if side == 0 { (ours, theirs) } else { (theirs, ours) };
    let mut b = Battle::new([t0, t1]);
    let reply = real_pick(&b, 1 - side, hist, &mut Xoshiro::new(seed ^ 0x1EAD));
    let mut rng = Xoshiro::new(seed);
    let mut cx = Ctx::new(&mut rng);
    b.team_preview(&mut cx, if side == 0 { [plan, reply] } else { [reply, plan] });
    let (mut p, mut q) = (from_spec(us, seed ^ 0x55), from_spec(them, seed ^ 0xAA));
    let mut steps = 0;
    while !b.ended && steps < 300 {
        steps += 1;
        let (x, y) = (p.choose(&b, side), q.choose(&b, 1 - side));
        b.choose(&mut cx, if side == 0 { [x, y] } else { [y, x] });
    }
    match b.winner {
        Some(w) => (w as usize == side) as u8 as f64,
        None => 0.5,
    }
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let kv: HashMap<&str, &str> = args[3..].iter().filter_map(|a| a.split_once('=')).collect();
    let get = |k: &str, d: &str| kv.get(k).unwrap_or(&d).to_string();
    let num = |k: &str, d: &str| get(k, d).parse::<u64>().unwrap();
    let read = |f: &str| std::fs::read_to_string(f).unwrap();
    let (name, team) = parse_team_file(&read(&args[1])).unwrap().remove(0);
    let foes = parse_team_file(&read(&args[2])).unwrap();
    let leads: serde_json::Value = kv.get("leads").map_or(serde_json::Value::Null, |f| serde_json::from_str(&read(f)).unwrap());
    let (us, them, quick) = (get("player", "quick"), get("opp", "quick"), get("quick", "lite"));
    let (threads, seed, quickn) = (num("threads", "4") as usize, num("seed", "1"), num("quickn", "64") as usize);
    let stages: Vec<(usize, usize)> = get("stages", "12x16,6x32,3x64").split(',').map(|s| s.split_once('x').map(|(a, b)| (a.parse().unwrap(), b.parse().unwrap())).unwrap()).collect();
    let human2 = kv.get("rh").map(|f| vgc::search::human::load_model(f).expect("rh= file"));
    let out = get("out", "book.jsonl");
    let done: Vec<String> = std::fs::read_to_string(&out).unwrap_or_default().lines().map(|l| serde_json::from_str::<serde_json::Value>(l).unwrap()["foe"].as_str().unwrap().to_string()).collect();
    let mut file = std::fs::OpenOptions::new().create(true).append(true).open(&out).unwrap();
    for (o, (foe, theirs)) in foes.iter().enumerate().skip(num("from", "0") as usize).take(num("n", "999") as usize) {
        if done.contains(foe) {
            continue;
        }
        let t0 = std::time::Instant::now();
        let hist = leads.get(foe).map_or(PreviewHistory::default(), |v| seen(v, foe, theirs).hist);
        let sd = seed.wrapping_mul(0x9E37_79B9_7F4A_7C15) ^ (o as u64 + 1).wrapping_mul(0xD1B5_4A32_D192_ED03);
        // every plan of `plans` in games `from..to`
        let run = |plans: &[TeamChoice], from: usize, to: usize, p: &str, q: &str| -> Vec<f64> {
            let (next, won) = (AtomicUsize::new(0), Mutex::new(vec![0f64; plans.len()]));
            std::thread::scope(|s| {
                for _ in 0..threads {
                    s.spawn(|| loop {
                        let k = next.fetch_add(1, Ordering::SeqCst);
                        if k >= plans.len() * (to - from) {
                            break;
                        }
                        let (i, g) = (k % plans.len(), from + k / plans.len());
                        let v = game(&team, theirs, plans[i], &hist, p, q, sd ^ (g as u64 / 2 + 1).wrapping_mul(0xA24B_AED4_963E_E407), g % 2);
                        won.lock().unwrap()[i] += v;
                    });
                }
            });
            won.into_inner().unwrap()
        };
        let race = own_plans(&Battle::new([&team, theirs]), num("race", "8000"), sd, Some(&hist), human2);
        let all = preview_options(team.len());
        let fast = run(&all, 1 << 20, (1 << 20) + quickn, &quick, &quick);
        let mut order: Vec<usize> = (0..all.len()).collect();
        order.sort_by(|&a, &b| fast[b].total_cmp(&fast[a]));
        let mut left: Vec<TeamChoice> = race.iter().map(|p| p.0).collect();
        let screened = left.len();
        for i in order {
            if left.len() < stages[0].0.max(screened) && !left.iter().any(|p| p.0 == all[i].0) {
                left.push(all[i]);
            }
        }
        let quick_s = t0.elapsed().as_secs_f64();
        let mut won: HashMap<[u8; 4], (f64, usize)> = HashMap::new();
        let mut g = 0;
        for (i, &(keep, n)) in stages.iter().enumerate() {
            if i > 0 {
                left.truncate(keep);
            }
            for (p, v) in left.iter().zip(run(&left, g, g + n, &us, &them)) {
                let w = won.entry(p.0).or_default();
                *w = (w.0 + v, w.1 + n);
            }
            g += n;
            left.sort_by(|a, b| (won[&b.0].0 / won[&b.0].1 as f64).total_cmp(&(won[&a.0].0 / won[&a.0].1 as f64)));
        }
        let mut tried: Vec<_> = won.iter().map(|(p, w)| (p, w.0 / w.1 as f64, w.1)).collect();
        tried.sort_by(|a, b| b.2.cmp(&a.2).then(b.1.total_cmp(&a.1)));
        let best = tried[0];
        let race: Vec<_> = race.iter().map(|p| (p.0 .0, p.1)).collect();
        // whose page it is, for the player's `book=`: our sets, and their six
        let d = vgc::dex::dex();
        let us_six: Vec<_> = team
            .iter()
            .map(|p| serde_json::json!({"species": d.sp(p.species).name, "item": d.item(p.item).name, "moves": p.moves.iter().map(|&m| &d.mv(m).name).collect::<Vec<_>>()}))
            .collect();
        let them_six: Vec<_> = theirs.iter().map(|p| &d.sp(p.species).name).collect();
        let mut page = serde_json::json!({"team": name, "foe": foe, "us": us_six, "them": them_six, "plan": best.0, "score": best.1, "games": best.2, "race": race, "tried": tried});
        let shown: f32 = hist.brought.iter().sum();
        if shown > 0.0 {
            // a game that ended early showed fewer than four
            page["brought"] = hist.brought.iter().map(|c| ((4.0 * c / shown) as f64 * 1000.0).round() / 1000.0).collect();
        }
        writeln!(file, "{page}").unwrap();
        println!("{foe}: {:?} {:.1}% of {} | race {:?} | {:.0} s, {quick_s:.0} of them before the search", best.0, 100.0 * best.1, best.2, race, t0.elapsed().as_secs_f64());
    }
}
