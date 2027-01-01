//! Scores an engine against the panel, in the simulator (both sides' sets open):
//!
//!   panel ENGINE PANEL.txt PAIRS THREADS SEED TEAMS OUT_DIR [same]
//!
//! ENGINE is a player spec (`panel2::make`): `mg:NET:...`, `sal:NET:...`, `search:...` (Dragonite's search), ...
//! PANEL.txt: one member a line, `NAME GROUP SPEC` (# starts a comment). Each member plays PAIRS pairs (two games with
//! the teams swapped, each side making its own team preview unless `same`). Every finished pair is a line of
//! OUT_DIR/NAME.jsonl, so a stopped run carries on, and a later run with more PAIRS adds to it. Prints and writes
//! (OUT_DIR/summary.json, OUT_DIR/summary.md) the score against each member, each group and the whole panel (the mean
//! of the members' scores) with 95% intervals over pairs.
use std::io::Write;
fn main() {
    let a: Vec<String> = std::env::args().collect();
    if a.len() < 8 { eprintln!("panel ENGINE PANEL.txt PAIRS THREADS SEED TEAMS OUT_DIR [same]"); std::process::exit(2); }
    let (pairs, threads, seed): (usize, usize, u64) = (a[3].parse().unwrap(), a[4].parse().unwrap(), a[5].parse().unwrap());
    let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[6]).unwrap()).unwrap();
    let same = a.get(8).map_or(false, |x| x == "same");
    std::fs::create_dir_all(&a[7]).unwrap();
    let members: Vec<(String, String, String)> = std::fs::read_to_string(&a[2]).expect("the panel file").lines().map(|l| l.split('#').next().unwrap().trim()).filter(|l| !l.is_empty())
        .map(|l| { let mut w = l.split_whitespace(); (w.next().unwrap().to_string(), w.next().expect("a group").to_string(), w.next().expect("a spec").to_string()) }).collect();
    let mut rows = vec![];
    for (name, group, spec) in &members {
        let t0 = std::time::Instant::now();
        let s = exploit::duel(&panel2::make, &a[1], spec, pairs, threads, seed, &teams, same, Some(&format!("{}/{name}.jsonl", a[7])), true);
        eprintln!("{name}: {:.1}% ± {:.1} ({} games, {:.0} s)", 100.0 * s.mean, 100.0 * s.ci, 2 * s.pairs, t0.elapsed().as_secs_f64());
        rows.push((name.clone(), group.clone(), spec.clone(), s));
    }
    // a mean of members' scores: its interval from the members' own, which are independent matches
    let mean = |r: &[&(String, String, String, exploit::Score)]| { let n = r.len() as f64; (r.iter().map(|x| x.3.mean).sum::<f64>() / n, r.iter().map(|x| x.3.ci * x.3.ci).sum::<f64>().sqrt() / n) };
    let mut groups: Vec<String> = vec![];
    for r in &rows { if !groups.contains(&r.1) { groups.push(r.1.clone()) } }
    let mut md = format!("Engine `{}` against the panel `{}`: {} pairs a member, teams `{}`, seed {}{}.\n\n| Member | Group | Score | 95% interval | Games |\n|---|---|---|---|---|\n", a[1], a[2], pairs, a[6], seed, if same { ", the same random fours for both games of a pair" } else { "" });
    let mut js = vec![];
    for r in &rows {
        md += &format!("| {} | {} | {:.1}% | ± {:.1} | {} |\n", r.0, r.1, 100.0 * r.3.mean, 100.0 * r.3.ci, 2 * r.3.pairs);
        js.push(serde_json::json!({"member": r.0, "group": r.1, "spec": r.2, "score": r.3.mean, "ci": r.3.ci, "games": 2 * r.3.pairs, "turns": r.3.turns}));
    }
    let mut gs = vec![];
    for g in &groups { let (m, c) = mean(&rows.iter().filter(|r| r.1 == *g).collect::<Vec<_>>()); md += &format!("| **{g}** | | **{:.1}%** | ± {:.1} | |\n", 100.0 * m, 100.0 * c); gs.push(serde_json::json!({"group": g, "score": m, "ci": c})); }
    let (m, c) = mean(&rows.iter().collect::<Vec<_>>());
    md += &format!("| **Whole panel** | | **{:.1}%** | ± {:.1} | {} |\n", 100.0 * m, 100.0 * c, rows.iter().map(|r| 2 * r.3.pairs).sum::<usize>());
    print!("{md}");
    std::fs::write(format!("{}/summary.md", a[7]), &md).unwrap();
    let all = serde_json::json!({"engine": a[1], "panel": a[2], "pairs": pairs, "seed": seed, "teams": a[6], "same": same, "members": js, "groups": gs, "score": m, "ci": c});
    std::fs::File::create(format!("{}/summary.json", a[7])).unwrap().write_all(serde_json::to_string_pretty(&all).unwrap().as_bytes()).unwrap();
}
