//! Settings of team preview compared where they differ: each picks a plan against each opponent, and only the plans that differ are played by the real search,
//! all of them against the same picks and dice.
//!
//!   previewduel TEAMS.txt THEIRS.txt try=SETTING try=SETTING ... leads=FILE out=FILE.jsonl [player=SPEC] [opp=SPEC] [rh=FILE] [games=64] [race=32000]
//!               [from=0] [n=999] [threads=4] [seed=1]
//!
//! SETTING: `base` (Dragonite's race as it is), or parts joined by `+`: `rc=TURNS` (its games' length; 6), `lk=W/FILE` (the network's look), `pm=REPLY,PLAY,PREVIEW@FILE` (its policy in the race's
//! games), `book=BOOK.jsonl` (what `previewbook` found, where it knows the pair). The first is what the others are measured against. Each line of the output is one
//! team against one opponent: `{"team", "foe", "met", "w": settings, "pick", "plans", "res": each plan's games}`; pairs already there are skipped, and the
//! opponents met most come first. The end prints each setting's gain over the first, weighted as met and evenly, in points of win chance.
use std::collections::HashMap;
use std::io::Write;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use vgc::rng::Xoshiro;
use vgc::search::human::HumanModel;
use vgc::search::player::from_spec;
use vgc::search::preview::{own_plans, parse_look, parse_race, real_pick, seen, Look, PreviewHistory, Race, PREVIEW_LOOK, PREVIEW_RACE};
use vgc::search::salnet::{parse_mix, Mix, MIX};
use vgc::sim::choice::TeamChoice;
use vgc::sim::Ctx;
use vgc::state::*;
use vgc::team::{parse_team_file, PokemonSet};

#[derive(Default)]
struct Setting {
    race: Option<Race>,
    look: Option<Look>,
    mix: Option<Mix>,
    book: HashMap<(String, String), [u8; 4]>,
}

fn setting(s: &str) -> Setting {
    let mut r = Setting::default();
    for p in s.split('+') {
        match p.split_once('=') {
            Some(("rc", v)) => r.race = Some(parse_race(v).expect("rc=TURNS")),
            Some(("lk", v)) => r.look = Some(parse_look(v).expect("lk=W/FILE")),
            Some(("pm", v)) => r.mix = Some(parse_mix(v).expect("pm=REPLY,PLAY,PREVIEW@FILE")),
            Some(("book", f)) => {
                for l in std::fs::read_to_string(f).expect("book=FILE").lines() {
                    let v: serde_json::Value = serde_json::from_str(l).unwrap();
                    r.book.insert((v["team"].as_str().unwrap().into(), v["foe"].as_str().unwrap().into()), serde_json::from_value(v["plan"].clone()).unwrap());
                }
            }
            _ => assert!(p == "base", "try={s}: base, rc=, lk=, pm= or book="),
        }
    }
    r
}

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
    b.winner.map_or(0.5, |w| (w as usize == side) as u8 as f64)
}

fn pick(s: &Setting, names: &(String, String), b: &Battle, race: u64, seed: u64, hist: &PreviewHistory, human2: Option<&'static HumanModel>) -> [u8; 4] {
    if let Some(p) = s.book.get(names) {
        return *p;
    }
    PREVIEW_RACE.with(|c| c.set(s.race));
    PREVIEW_LOOK.with(|c| c.set(s.look));
    MIX.with(|c| c.set(s.mix));
    let p = own_plans(b, race, seed, Some(hist), human2);
    PREVIEW_RACE.with(|c| c.set(None));
    PREVIEW_LOOK.with(|c| c.set(None));
    MIX.with(|c| c.set(None));
    p.iter().max_by(|a, b| a.1.partial_cmp(&b.1).unwrap()).unwrap().0 .0
}

/// Setting `i` against the first over the output's lines: pairs where they differ, then gain and 95% range as met and evenly.
fn summary(lines: &[serde_json::Value], i: usize) -> (usize, [f64; 4]) {
    let total: f64 = lines.iter().map(|r| r["met"].as_f64().unwrap()).sum();
    let (mut differ, mut met, mut var, mut each) = (0, 0.0, 0.0, vec![]);
    for r in lines {
        let (a, b) = (&r["pick"][0], &r["pick"][i]);
        if a == b {
            each.push(0.0);
            continue;
        }
        differ += 1;
        let at = |p: &serde_json::Value| -> Vec<f64> {
            let k = r["plans"].as_array().unwrap().iter().position(|q| q == p).unwrap();
            serde_json::from_value(r["res"][k].clone()).unwrap()
        };
        // two games share their dice, one from each side of the field
        let d: Vec<f64> = at(b).iter().zip(at(a)).map(|(x, y)| x - y).collect::<Vec<_>>().chunks(2).map(|c| c.iter().sum::<f64>() / c.len() as f64).collect();
        let (n, m) = (d.len() as f64, d.iter().sum::<f64>() / d.len() as f64);
        let w = r["met"].as_f64().unwrap() / total.max(1e-9);
        met += w * m;
        var += w * w * d.iter().map(|x| (x - m).powi(2)).sum::<f64>() / (n - 1.0).max(1.0) / n;
        each.push(m);
    }
    let (n, m) = (each.len() as f64, each.iter().sum::<f64>() / each.len().max(1) as f64);
    let sd = (each.iter().map(|x| (x - m).powi(2)).sum::<f64>() / (n - 1.0).max(1.0) / n).sqrt();
    (differ, [100.0 * met, 196.0 * var.sqrt(), 100.0 * m, 196.0 * sd])
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let kv: HashMap<&str, &str> = args[3..].iter().filter_map(|a| a.split_once('=')).collect();
    let get = |k: &str, d: &str| kv.get(k).unwrap_or(&d).to_string();
    let num = |k: &str, d: &str| get(k, d).parse::<u64>().unwrap();
    let read = |f: &str| std::fs::read_to_string(f).unwrap_or_else(|e| panic!("{f}: {e}"));
    let teams = parse_team_file(&read(&args[1])).unwrap();
    let foes = parse_team_file(&read(&args[2])).unwrap();
    let leads: serde_json::Value = serde_json::from_str(&read(&get("leads", ""))).unwrap();
    let names: Vec<&str> = args[3..].iter().filter_map(|a| a.strip_prefix("try=")).collect();
    assert!(names.len() > 1, "at least two try=");
    let tries: Vec<Setting> = names.iter().map(|s| setting(s)).collect();
    let (us, them) = (get("player", "quick"), get("opp", "quick"));
    let (threads, seed, games, race) = (num("threads", "4") as usize, num("seed", "1"), num("games", "64") as usize, num("race", "32000"));
    let (from, n) = (num("from", "0") as usize, num("n", "999") as usize);
    let human2 = kv.get("rh").map(|f| vgc::search::human::load_model(f).expect("rh= file"));
    let out = get("out", "previewduel.jsonl");
    let lines = || -> Vec<serde_json::Value> { std::fs::read_to_string(&out).unwrap_or_default().lines().map(|l| serde_json::from_str(l).unwrap()).collect() };
    let had = lines();
    assert!(had.iter().all(|v| v["w"] == serde_json::json!(names)), "{out} was made with other settings");
    let mut jobs: Vec<(f64, usize, usize)> = vec![];
    for o in from..foes.len().min(from.saturating_add(n)) {
        for t in 0..teams.len() {
            if !had.iter().any(|v| v["team"] == teams[t].0.as_str() && v["foe"] == foes[o].0.as_str()) {
                jobs.push((leads[&foes[o].0]["games"].as_f64().unwrap_or(0.0), o, t));
            }
        }
    }
    jobs.sort_by(|a, b| b.partial_cmp(a).unwrap());
    let file = Mutex::new(std::fs::OpenOptions::new().create(true).append(true).open(&out).unwrap());
    let next = AtomicUsize::new(0);
    std::thread::scope(|s| {
        for _ in 0..threads {
            s.spawn(|| loop {
                let Some(&(met, o, t)) = jobs.get(next.fetch_add(1, Ordering::SeqCst)) else { return };
                let (team, foe) = (&teams[t].1, &foes[o].1);
                let hist = seen(&leads[&foes[o].0], &foes[o].0, foe).hist;
                let sd = Xoshiro::new(seed ^ ((t * 1000 + o) as u64).wrapping_mul(0x9E37_79B9_7F4A_7C15)).next_u64();
                let (b, pair) = (Battle::new([team, foe]), (teams[t].0.clone(), foes[o].0.clone()));
                let picks: Vec<[u8; 4]> = tries.iter().map(|x| pick(x, &pair, &b, race, sd, &hist, human2)).collect();
                let mut plans = picks.clone();
                plans.sort();
                plans.dedup();
                let res: Vec<Vec<f64>> = if plans.len() < 2 {
                    vec![vec![]]
                } else {
                    let one = |p: &[u8; 4], g: usize| game(team, foe, TeamChoice(*p), &hist, &us, &them, sd ^ (g as u64 / 2 + 1).wrapping_mul(0xD1B5_4A32_D192_ED03), g % 2);
                    plans.iter().map(|p| (0..games).map(|g| one(p, g)).collect()).collect()
                };
                writeln!(file.lock().unwrap(), "{}", serde_json::json!({"team": pair.0, "foe": pair.1, "met": met, "w": names, "pick": picks, "plans": plans, "res": res})).unwrap();
            });
        }
    });
    let all = lines();
    for (i, name) in names.iter().enumerate().skip(1) {
        let (d, [m, ms, e, es]) = summary(&all, i);
        println!("{name}: another plan in {d} of {}, as met {m:+.2} ±{ms:.2}, evenly {e:+.2} ±{es:.2} points of win chance over {}", all.len(), names[0]);
    }
}

#[cfg(test)]
mod tests {
    use super::summary;
    use serde_json::json;

    #[test]
    fn the_gain_counts_agreement_as_nothing_and_weighs_by_games_met() {
        let same = json!({"met": 30.0, "pick": [[0, 1, 2, 3], [0, 1, 2, 3]], "plans": [[0, 1, 2, 3]], "res": [[]]});
        let better = json!({"met": 10.0, "pick": [[0, 1, 2, 3], [4, 5, 2, 3]], "plans": [[0, 1, 2, 3], [4, 5, 2, 3]], "res": [[0.0, 1.0, 0.0, 0.0], [1.0, 1.0, 1.0, 0.0]]});
        let (d, [met, _, even, _]) = summary(&[same, better], 1);
        assert_eq!(d, 1);
        assert!((met - 12.5).abs() < 1e-9 && (even - 25.0).abs() < 1e-9);
    }
}
