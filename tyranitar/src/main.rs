use std::collections::HashMap;
use tyranitar::{dex::dex, meta::{self, *}, opt::{self, Budget}, rng::Rng, team::*};

fn backtest(m: &Meta) {
    // every event with enough teams, predicted from the ones before it
    let tests: Vec<&Event> = m.events.iter().filter(|e| e.teams.len() >= 60 && day(&e.date) >= day("2026-10-01")).collect();
    let score = |p: Params, reg: Option<&str>| { let (mut s, mut n) = (0.0, 0.0); for e in &tests { if reg.map_or(false, |r| e.regulation != r) { continue; } s += loss(&usage(&m.events, day(&e.date), &e.regulation, p), e) - meta::floor(e); n += 1.0; } s / n };
    let mut ps = vec![];
    for hl in [2.0, 4.0, 7.0, 10.0, 14.0, 21.0, 35.0, 60.0, 1e6] { for other in [1.0, 0.3, 0.1, 0.03, 0.01, 0.003] { for trend in [0.0, 0.25, 0.5, 1.0] {
        let p = Params { half_life: hl, other, trend }; ps.push(p); } } }
    let mut rows: Vec<_> = std::thread::scope(|s| ps.chunks(ps.len().div_ceil(4)).map(|c| { let score = &score; s.spawn(move || c.iter().map(|&p| (score(p, None), score(p, Some("M-C")), score(p, Some("M-D")), p)).collect::<Vec<_>>()) }).collect::<Vec<_>>().into_iter().flat_map(|h| h.join().unwrap()).collect());
    rows.sort_by(|a, b| a.0.total_cmp(&b.0));
    println!("{} events predicted; excess log loss per team (lower is better)\n   all    M-C    M-D   half-life  other regulation  trend", tests.len());
    let show = |r: &(f64, f64, f64, Params)| println!("{:6.3} {:6.3} {:6.3}   {:>9}  {:>16}  {:>5}", r.0, r.1, r.2, if r.3.half_life > 1e5 { "none".into() } else { format!("{} d", r.3.half_life) }, r.3.other, r.3.trend);
    rows.iter().take(10).for_each(show);
    println!("in use:"); let p = PARAMS; show(&(score(p, None), score(p, Some("M-C")), score(p, Some("M-D")), p));
    println!("all past events alike:"); let p = Params { half_life: 1e6, other: 1.0, trend: 0.0 }; show(&(score(p, None), score(p, Some("M-C")), score(p, Some("M-D")), p));
    let (mut s, mut n) = (0.0, 0.0); for e in &tests { if let Some(l) = m.events.iter().filter(|x| day(&x.date) < day(&e.date) && x.teams.len() >= 60).max_by_key(|x| day(&x.date)) { s += loss(&l.usage, e) - meta::floor(e); n += 1.0; } }
    println!("the last event before it alone: {:.3}", s / n);
}
fn num<T: std::str::FromStr>(o: &HashMap<String, String>, k: &str, d: T) -> T { o.get(k).and_then(|x| x.parse().ok()).unwrap_or(d) }
fn read_teams(f: &str) -> Vec<Team> {
    let text = std::fs::read_to_string(f).unwrap_or_else(|e| { eprintln!("{f}: {e}"); std::process::exit(1) });
    let (t, err) = parse_teams(&text, f); for e in err { eprintln!("skipped {e}"); } t
}
/// The same six species: the team itself, or one so close that tuning against it would be tuning against oneself
fn same(a: &Team, b: &Team) -> bool { let k = |t: &Team| { let mut v: Vec<u16> = t.sets.iter().map(|s| s.species).collect(); v.sort(); v }; k(a) == k(b) }

fn optimize(m: &Meta, a: &[String], o: &HashMap<String, String>) {
    let teams = read_teams(&a[1]);
    let asof = o.get("asof").map_or(day(&m.latest().date) + 1, |d| day(d)); let reg = o.get("reg").cloned().unwrap_or_else(|| m.latest().regulation.clone());
    let u = usage(&m.events, asof, &reg, PARAMS); let n: usize = num(o, "field", 160); let seed: u64 = num(o, "seed", 1);
    let ex = o.get("exclude").map(|f| read_teams(f)).unwrap_or_default();
    let b = Budget::seconds(num(o, "seconds", 60.0), num(o, "threads", 4)); let lock: Vec<String> = o.get("lock").map_or(vec![], |s| s.split(',').map(tyranitar::dex::to_id).collect());
    let mut out = String::new(); let quiet = o.contains_key("out");
    for team in &teams {
        if team.sets.len() != 6 { eprintln!("{}: {} Pokémon, 6 needed", team.name, team.sets.len()); continue; }
        let mut team = team.clone(); let mut r = Rng::new(seed); for s in &mut team.sets { if !s.has_sp { s.spread = m.fill(s, &mut r); } }
        let keep = |t: &Team| !same(t, &team) && !ex.iter().any(|e| same(e, t));
        let (f, h) = (m.field(&u, n, seed * 2 + 11, &keep), m.field(&u, n, seed * 2 + 12, &keep));
        let t0 = std::time::Instant::now();
        let rep = opt::optimize(&team, &f, &h, &|s| m.seen(s).into_iter().map(|x| x.0).collect(), &|s| lock.contains(&dex().species[s.species as usize].id), b, seed, &mut |l| if !quiet { eprintln!("  {l}") });
        println!("{} ({} games, {:.0} s; wins {:.0}% of its games)", team.name, rep.games, t0.elapsed().as_secs_f64(), 100.0 * rep.base);
        let mut new = team.clone();
        for (v, s) in rep.members.iter().zip(&mut new.sets) {
            if v.new == v.set.spread { println!("  {:<18} {}   (best of {})", v.set.name(), v.set.spread.text(), v.tried); continue; }
            println!("  {:<18} {}  ->  {}   {:+.1}% ± {:.1}  {}", v.set.name(), v.set.spread.text(), v.new.text(), 100.0 * v.gain, 100.0 * v.se, if v.kept { "TAKEN" } else { "not confirmed, kept as it was" });
            if v.kept { s.spread = v.new; }
        }
        out += &new.paste(); out += "\n";
    }
    if let Some(f) = o.get("out") { std::fs::write(f, out).unwrap(); }
}
fn main() {
    let a: Vec<String> = std::env::args().skip(1).collect();
    let o: HashMap<String, String> = a.iter().filter_map(|x| x.split_once('=')).map(|(a, b)| (a.trim_start_matches('-').to_string(), b.to_string())).collect();
    let m = Meta::load().unwrap_or_else(|e| { eprintln!("{e}"); std::process::exit(1) });
    match a.first().map(|s| s.as_str()) { Some("backtest") => backtest(&m), Some("optimize") => optimize(&m, &a, &o), _ => {} }
}
