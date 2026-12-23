//! Team preview settings scored against what opponents really brought: for each logged preview, each setting picks our
//! four, and the pick is played out against the opponent's real four and leads.
//!
//!   previeweval ROWS.jsonl SETTING... [--k 4] [--threads 4] [--max N] [--judge search:20:hp=0.9:max] [--seed 1]
//!                [--save FILE]
//!
//! ROWS: {"g", "state": a `teampreview` state (both sixes, ours side 0), "their": [lead, lead, back, back] (indexes
//! into the opponent's six), "hist": the opponent's earlier previews ({"n", "leads": [[i, j, count]...], "brought":
//! [6 counts]}, `preview::PreviewHistory`), "seen"}, and optionally "hist2", another account
//! of them. SETTING: colon-separated `ms=N` (default 2400), `h=0|1|2` (no history, `hist` (default) or `hist2`), `t1=W[/SHARE]` (`preview::PREVIEW_T1`), `rc=TURNS[/PLAYER[/LOOK]]` (`preview::PREVIEW_RACE`), `rh=FILE` (`preview::RACE_HUMAN2`), `hp=X` (the prior's weight, default 0.9). `cl=N`: the preview sees
//! the row's "closed" state (what the player knew), as N guesses at their sets (the matrix uses the likeliest). Or `our`: the
//! row's "our", the four we really brought, so the judge can be held against how those games ended; or `any`: a plan of ours at random in each game. The first
//! is the baseline; the others as their mean difference from it with a 95% interval, in all and by how often the
//! opponent's six had been seen. The judge: a player for both sides (`US|THEM`: one each), or `rc=TURNS[/PLAYER]`, the race's own games. With `--save`, each preview's scores (`v`) and picks (`p`) are appended to FILE as they finish, and a run
//! with the same arguments goes on from there after a stop.
use std::io::{BufRead, Write};
use vgc::position::{determinizations, from_json};
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::from_spec;
use vgc::search::preview::{parse_race, parse_t1, preview_options, preview_search_over, race_game, PreviewHistory, Race, OPP_PREVIEW_HISTORY, PREVIEW_RACE, PREVIEW_T1, RACE_HUMAN2};
use vgc::sim::choice::TeamChoice;
use vgc::sim::Ctx;
use vgc::state::*;

fn judge(spec: &str, b: &Battle, ours: TeamChoice, theirs: TeamChoice, k: u32, seed: u64) -> f32 {
    let mut won = 0.0;
    // `rc=TURNS[/PLAYER]`: a race's games, scored by the evaluation after TURNS turns
    if let Some(r) = spec.strip_prefix("rc=").map(|r| parse_race(r).expect("--judge rc=TURNS[/PLAYER]")) {
        return (0..k as u64).map(|g| race_game(b, 0, ours, theirs, seed ^ (g + 1).wrapping_mul(0x9E37_79B9_7F4A_7C15), r)).sum::<f32>() / k as f32;
    }
    for g in 0..k as u64 {
        // the same dice for every setting's pick
        let mut rng = Xoshiro::new(seed ^ (g + 1).wrapping_mul(0x9E37_79B9));
        let mut t = *b;
        let mut cx = Ctx::new(&mut rng);
        t.team_preview(&mut cx, [ours, theirs]);
        // `US|THEM`: a player for each side
        let (us, them) = spec.split_once('|').unwrap_or((spec, spec));
        let (mut p, mut q) = (from_spec(us, seed ^ (g * 2 + 1)), from_spec(them, seed ^ (g * 2 + 2) << 9));
        let mut steps = 0;
        while !t.ended && steps < 300 {
            steps += 1;
            let (c0, c1) = (p.choose(&t, 0), q.choose(&t, 1));
            p.observe(&t, 0, c1);
            q.observe(&t, 1, c0);
            t.choose(&mut cx, [c0, c1]);
        }
        won += match t.winner {
            Some(0) => 1.0,
            Some(_) => 0.0,
            None => 0.5,
        };
    }
    won / k as f32
}

fn main() {
    let mut a: Vec<String> = std::env::args().skip(1).collect();
    let mut opt = |k: &str, d: &str| match a.iter().position(|x| x == k) {
        Some(i) => {
            let v = a[i + 1].clone();
            a.drain(i..i + 2);
            v
        }
        None => d.to_string(),
    };
    let k: u32 = opt("--k", "4").parse().unwrap();
    let threads: usize = opt("--threads", "4").parse().unwrap();
    let max: usize = opt("--max", "1000000").parse().unwrap();
    let seed: u64 = opt("--seed", "1").parse().unwrap();
    let spec = opt("--judge", "search:20:hp=0.9:max");
    let save = opt("--save", "");
    let settings: Vec<String> = a[1..].to_vec();
    let mut rows = vec![];
    for l in std::io::BufReader::new(std::fs::File::open(&a[0]).unwrap()).lines() {
        let v: serde_json::Value = serde_json::from_str(&l.unwrap()).unwrap();
        let Ok(p) = from_json(&v["state"]) else { continue };
        if p.battle.sides[0].n != 6 || p.battle.sides[1].n != 6 {
            continue;
        }
        let nums = |x: &serde_json::Value| x.as_array().map(|a| a.iter().map(|y| y.as_f64().unwrap_or(0.0) as f32).collect::<Vec<f32>>()).unwrap_or_default();
        let t = nums(&v["their"]);
        let hist = ["hist", "hist2"].map(|key| {
            let h = &v[key];
            let mut hist = PreviewHistory { n: h["n"].as_f64().unwrap_or(0.0) as f32, ..Default::default() };
            for x in h["leads"].as_array().into_iter().flatten() {
                let x = nums(x);
                hist.leads.push(((x[0] as u8, x[1] as u8), x[2]));
            }
            for (i, x) in nums(&h["brought"]).into_iter().enumerate().take(6) {
                hist.brought[i] = x;
            }
            hist
        });
        let four = |t: &[f32]| (t.len() == 4).then(|| TeamChoice([t[0] as u8, t[1] as u8, t[2] as u8, t[3] as u8]));
        rows.push((p.battle, four(&t).unwrap(), hist, v["seen"].as_u64().unwrap_or(0), four(&nums(&v["our"])), v["closed"].clone()));
    }
    rows.truncate(max);
    eprintln!("{} previews, {} settings, {k} games a pick, judge {spec}", rows.len(), settings.len());
    // what an earlier run of the same settings saved: the header line names them, then one line a preview
    let head = serde_json::json!({"rows": a[0], "settings": settings, "k": k, "judge": spec, "seed": seed}).to_string();
    let mut old: std::collections::HashMap<usize, Vec<(TeamChoice, f32)>> = Default::default();
    let file = (!save.is_empty()).then(|| {
        let text = std::fs::read_to_string(&save).unwrap_or_default();
        let mut lines = text.lines();
        if let Some(h) = lines.next() {
            assert_eq!(h, head, "{save} is another run's");
        }
        for v in lines.filter_map(|l| serde_json::from_str::<serde_json::Value>(l).ok()) {
            let vals = v["v"].as_array().unwrap().iter().map(|x| (TeamChoice([0; 4]), x.as_f64().unwrap() as f32)).collect();
            old.insert(v["i"].as_u64().unwrap() as usize, vals);
        }
        let mut f = std::fs::OpenOptions::new().create(true).append(true).open(&save).unwrap();
        if text.is_empty() {
            writeln!(f, "{head}").unwrap();
        } else if !text.ends_with('\n') {
            writeln!(f).unwrap();
        }
        std::sync::Mutex::new(f)
    });
    old.retain(|&i, _| i < rows.len());
    if !old.is_empty() {
        eprintln!("{} already done", old.len());
    }
    let next = std::sync::atomic::AtomicUsize::new(0);
    let mut res: Vec<(usize, Vec<(TeamChoice, f32)>)> = std::thread::scope(|s| {
        let hs: Vec<_> = (0..threads)
            .map(|_| {
                let (rows, settings, spec, next, old, file) = (&rows, &settings, &spec, &next, &old, &file);
                s.spawn(move || {
                    let mut out = vec![];
                    loop {
                        let i = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed);
                        let Some((b, theirs, hist, _, our, closed)) = rows.get(i) else { return out };
                        if old.contains_key(&i) {
                            continue;
                        }
                        let sd = seed.wrapping_mul(1_000_003) ^ (i as u64 + 1).wrapping_mul(0x9E37_79B9_7F4A_7C15);
                        let mut done: Vec<(TeamChoice, f32)> = vec![];
                        let r: Vec<(TeamChoice, f32)> = settings
                            .iter()
                            .map(|st| {
                                let get = |k: &str| st.split(':').find_map(|p| p.strip_prefix(k));
                                let ms = get("ms=").map_or(2400, |x| x.parse().unwrap());
                                let hp = get("hp=").map_or(0.9, |x| x.parse().unwrap());
                                PREVIEW_T1.with(|c| c.set(Some(get("t1=").and_then(parse_t1).unwrap_or((0.0, 0.6)))));
                                PREVIEW_RACE.with(|c| c.set(Some(get("rc=").and_then(parse_race).unwrap_or(Race { turns: 0, human: true, look: 0.0 }))));
                                RACE_HUMAN2.with(|c| c.set(get("rh=").map(|f| vgc::search::human::load_model(f).expect("rh= file"))));
                                let h = match get("h=") {
                                    Some("0") => None,
                                    Some("2") => Some(hist[1].clone()),
                                    _ => Some(hist[0].clone()),
                                };
                                OPP_PREVIEW_HISTORY.with(|c| *c.borrow_mut() = h);
                                if *st == "any" {
                                    // the average of our plans: a plan drawn anew for each game
                                    let all = preview_options(b.sides[0].n as usize);
                                    let mut r = Xoshiro::new(sd ^ 0xA11);
                                    let v = (0..k as u64).map(|g| judge(spec, b, all[r.random(all.len() as u32) as usize], *theirs, 1, sd ^ g << 20)).sum::<f32>() / k as f32;
                                    return (TeamChoice([0; 4]), v);
                                }
                                let mine = if *st == "our" {
                                    our.expect("rows with \"our\"")
                                } else {
                                    let boards: Vec<Battle> = match get("cl=").map(|n| n.parse().unwrap()) {
                                        Some(n) => determinizations(closed, n, sd ^ 0xC1).expect("rows with \"closed\"").into_iter().map(|q| q.battle).collect(),
                                        None => vec![*b],
                                    };
                                    preview_search_over(&boards, 0, ms, 1, sd, 3, hp).pick(&mut Xoshiro::new(sd ^ 0x99))
                                };
                                // the order within the leads and the back doesn't matter
                                let same = |x: &TeamChoice| {
                                    let f = |t: &TeamChoice| (t.0[0].min(t.0[1]), t.0[0].max(t.0[1]), t.0[2].min(t.0[3]), t.0[2].max(t.0[3]));
                                    f(x) == f(&mine)
                                };
                                if let Some(x) = done.iter().find(|x| same(&x.0)) {
                                    return *x;
                                }
                                let v = judge(spec, b, mine, *theirs, k, sd);
                                done.push((mine, v));
                                (mine, v)
                            })
                            .collect();
                        if let Some(f) = file {
                            let v: Vec<f32> = r.iter().map(|x| x.1).collect();
                            let p: Vec<[u8; 4]> = r.iter().map(|x| x.0 .0).collect();
                            writeln!(f.lock().unwrap(), "{}", serde_json::json!({"i": i, "v": v, "p": p})).unwrap();
                        }
                        out.push((i, r));
                        if (i + 1) % 50 == 0 {
                            eprintln!("{} done", i + 1);
                        }
                    }
                })
            })
            .collect();
        hs.into_iter().flat_map(|h| h.join().unwrap()).collect()
    });
    res.extend(old);
    let groups: [(&str, u64, u64); 4] = [("all", 0, u64::MAX), ("six seen 0-2", 0, 2), ("six seen 3-9", 3, 9), ("six seen 10+", 10, u64::MAX)];
    for (nm, lo, hi) in groups {
        let g: Vec<&Vec<(TeamChoice, f32)>> = res.iter().filter(|(i, _)| (lo..=hi).contains(&rows[*i].3)).map(|x| &x.1).collect();
        let n = g.len() as f64;
        if n < 2.0 {
            continue;
        }
        println!("{nm}: {n} previews");
        for (j, st) in settings.iter().enumerate() {
            let m = g.iter().map(|r| r[j].1 as f64).sum::<f64>() / n;
            let d: Vec<f64> = g.iter().map(|r| (r[j].1 - r[0].1) as f64).collect();
            let md = d.iter().sum::<f64>() / n;
            let se = (d.iter().map(|x| (x - md) * (x - md)).sum::<f64>() / (n - 1.0)).sqrt() / n.sqrt();
            println!("  {st:<28} {m:.4}  vs first {md:+.4} [{:+.4}, {:+.4}]", md - 1.96 * se, md + 1.96 * se);
        }
    }
}
