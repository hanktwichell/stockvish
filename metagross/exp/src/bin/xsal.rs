//! `xsal A B PAIRS THREADS SEED TEAMS [OUT.jsonl] [same]`: `exploit`'s arena (`exploit::duel`, the pairing of `panel`'s `gap`) with
//! Salamence's simulator player added: specs `br:...` (the exploiter thread's best responder), `mg:...`, `sal:...`.
//! For one question: does the responder that was tuned only against our own likeliest-move play also beat Salamence, which
//! plays its likeliest move too? Measuring only; nothing is tuned or trained on these games. With OUT a stopped run carries on.
fn make(spec: &str, seed: u64) -> Box<dyn vgc::search::player::Player> {
    if spec.starts_with("sal:") { Box::new(salamence::player::Sal::new(spec, seed)) } else { exploit::make(spec, seed) }
}
fn main() {
    let a: Vec<String> = std::env::args().collect();
    if a.len() < 7 { eprintln!("xsal A B PAIRS THREADS SEED TEAMS [OUT.jsonl] [same]"); std::process::exit(2); }
    let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[6]).unwrap()).unwrap();
    let same = a.iter().skip(7).any(|x| x == "same");
    let out = a.iter().skip(7).find(|x| *x != "same");
    let t0 = std::time::Instant::now();
    let s = exploit::duel(&make, &a[1], &a[2], a[3].parse().unwrap(), a[4].parse().unwrap(), a[5].parse().unwrap(), &teams, same, out.map(|x| x.as_str()), false);
    let p = *exploit::SEEN.lock().unwrap();
    println!("{} against {}: {:.1}% ± {:.1} ({} games, {:.1} turns, {:.0} s){}", a[1], a[2], 100.0 * s.mean, 100.0 * s.ci, s.pairs * 2, s.turns, t0.elapsed().as_secs_f64(),
        if p[0] > 0.0 { format!("; predicted {:.0}% of {} choices, mean chance on what came {:.2}", 100.0 * p[1] / p[0], p[0], p[2] / p[0]) } else { String::new() });
}
