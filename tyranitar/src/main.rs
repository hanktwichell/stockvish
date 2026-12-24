use std::collections::HashMap;
use tyranitar::{dex::{dex, to_id}, explain, meta::{self, *}, opt::{self, Budget}, pilot::*, rng::Rng, team::*};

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
    let u = usage(&m.events, asof, &reg, PARAMS); let n: usize = num(o, "field", 400); let seed: u64 = num(o, "seed", 1);
    let ex = o.get("exclude").map(|f| read_teams(f)).unwrap_or_default();
    let mut pool = o.get("opponents").map(|f| read_teams(f)).unwrap_or_default(); Rng::new(seed).shuffle(&mut pool);
    // strict: only opponents made of Pokémon already seen in this regulation by then, as someone tuning that day would meet
    let known: Option<std::collections::HashSet<String>> = o.get("strict").map(|_| m.events.iter().filter(|e| e.regulation == reg && day(&e.date) < asof).flat_map(|e| e.teams.iter().flat_map(|t| t.0.iter().cloned())).collect());
    let mut b = Budget::seconds(num(o, "seconds", 90.0), num(o, "threads", 4)); if let Some(w) = o.get("width") { let v: Vec<usize> = w.split(':').map(|x| x.parse().unwrap()).collect(); b.width = Width { one: v[0], joint: v[1], deep: false, rounds: v[2] }; }
    if let Some(g) = o.get("games").and_then(|x| x.parse::<usize>().ok()) { b.games = g / b.rounds; } if let Some(c) = o.get("confirm").and_then(|x| x.parse().ok()) { b.confirm = c; }
    // what a point is worth: from other teams' tunings (data/rates.json or a file), or with prior=SD nothing but a scale
    let prior = match o.get("prior") { Some(p) => match p.parse::<f64>() { Ok(sd) => opt::Prior::flat(sd), Err(_) => opt::Prior::load(&std::fs::read_to_string(p).unwrap()) }, None => opt::Prior::learned() };
    let list = |k: &str| -> Vec<String> { o.get(k).map_or(vec![], |s| s.split(',').map(tyranitar::dex::to_id).collect()) }; let (lock, only) = (list("lock"), list("only"));
    let (mut out, mut raw, mut rates) = (String::new(), String::new(), String::new()); let quiet = o.contains_key("out");
    for team in &teams {
        if team.sets.len() != 6 { eprintln!("{}: {} Pokémon, 6 needed", team.name, team.sets.len()); continue; }
        let mut team = team.clone(); let mut r = Rng::new(seed); let mut guessed = vec![]; for s in &mut team.sets { if !s.has_sp { s.spread = m.fill(s, &mut r); guessed.push(s.name().to_string()); } }
        let keep = |t: &Team| !same(t, &team) && !ex.iter().any(|e| same(e, t)) && known.as_ref().map_or(true, |k| t.sets.iter().all(|s| k.contains(&dex().species[s.species as usize].id)));
        // a file's teams as they are, each as often as it is listed, or a draw from the expected metagame
        let given = |sd: u64| -> Vec<Team> { let mut r = Rng::new(sd); pool.iter().filter(|t| keep(t)).cloned().map(|mut t| { for s in &mut t.sets { if !s.has_sp { s.spread = m.fill(s, &mut r); s.has_sp = true; } } t }).collect() };
        let (f, h) = if pool.is_empty() { (m.field(&u, n, seed * 2 + 11, &keep), m.field(&u, n, seed * 2 + 12, &keep)) } else { (given(seed * 2 + 11), given(seed * 2 + 12)) };
        let t0 = std::time::Instant::now();
        let rep = opt::optimize(&team, &f, &h, &|s| m.seen(s).into_iter().map(|x| x.0).collect(), &|s| { let id = &dex().species[s.species as usize].id; lock.contains(id) || (!only.is_empty() && !only.contains(id)) }, &prior, b, seed, &mut |l| if !quiet { eprintln!("  {l}") });
        println!("{} ({} games, {:.0} s; wins {:.0}% of its games)", team.name, rep.games, t0.elapsed().as_secs_f64(), 100.0 * rep.base);
        if !guessed.is_empty() { println!("  no spread in the paste for {}: a typical one was assumed", guessed.join(", ")); }
        for v in &rep.members { rates += &serde_json::json!({"team": team.name, "species": v.set.name(), "mean": v.rates.0, "cov": v.rates.1}).to_string(); rates += "\n"; }
        let mut bold = team.clone(); for (v, s) in rep.members.iter().zip(&mut bold.sets) { s.spread = v.new; } raw += &bold.paste(); raw += "\n";
        let mut new = team.clone(); let foes = opt::Foes::new(&f);
        for (v, s) in rep.members.iter().zip(&mut new.sets) {
            if v.new == v.set.spread { println!("  {:<18} {}   (best of {})", v.set.name(), v.set.spread.text(), v.tried); continue; }
            println!("  {:<18} {}  ->  {}   {:+.1}% ± {:.1}  {}", v.set.name(), v.set.spread.text(), v.new.text(), 100.0 * v.gain, 100.0 * v.se, if v.kept { "" } else { "not taken" });
            if v.kept {
                s.spread = v.new; let l = explain::lines(&v.set, v.new, &foes);
                for (good, mark) in [(true, "+"), (false, "-")] { let t: Vec<String> = l.iter().filter(|x| x.good == good).take(4).map(|x| format!("{} ({:.0}%)", x.text, 100.0 * x.share)).collect(); if !t.is_empty() { println!("       {mark} {}", t.join("; ")); } }
            }
        }
        if rep.team.1 > 0.0 { println!("  all of it together, in new games: {:+.1}% ± {:.1}; with what the search saw: {:+.1}% ± {:.1}{}", 100.0 * rep.team.0, 100.0 * rep.team.1, 100.0 * rep.belief.0, 100.0 * rep.belief.1, if rep.belief.0 > 0.0 { "" } else { ". Nothing changed" }); }
        out += &new.paste(); out += "\n";
    }
    if let Some(f) = o.get("out") { std::fs::write(f, out).unwrap(); }
    if let Some(f) = o.get("rates") { std::fs::write(f, rates).unwrap(); }
    // every proposal, confirmed or not (to measure what confirming is worth)
    if let Some(f) = o.get("raw") { std::fs::write(f, raw).unwrap(); }
}
/// Likely spreads for sets that show none
fn fill(m: &Meta, a: &[String], o: &HashMap<String, String>) {
    let mut r = Rng::new(num(o, "seed", 1)); let mut text = String::new();
    for mut t in read_teams(&a[1]) { for s in &mut t.sets { if !s.has_sp { s.spread = m.fill(s, &mut r); } } text += &t.paste(); text += "\n"; }
    match o.get("out") { Some(p) => std::fs::write(p, text).unwrap(), None => print!("{text}") }
}
/// Opponents drawn from the expected metagame, as a file for any other tool
fn write_field(m: &Meta, o: &HashMap<String, String>) {
    let asof = o.get("asof").map_or(day(&m.latest().date) + 1, |d| day(d)); let reg = o.get("reg").cloned().unwrap_or_else(|| m.latest().regulation.clone()); let ex = o.get("exclude").map(|f| read_teams(f)).unwrap_or_default();
    let f = m.field(&usage(&m.events, asof, &reg, PARAMS), num(o, "field", 240), num(o, "seed", 1), &|t| !ex.iter().any(|e| same(e, t)));
    let text: String = f.iter().map(|t| t.paste() + "\n").collect(); match o.get("out") { Some(p) => std::fs::write(p, text).unwrap(), None => print!("{text}") }
}
fn show_meta(m: &Meta, o: &HashMap<String, String>) {
    let asof = o.get("asof").map_or(day(&m.latest().date) + 1, |d| day(d)); let reg = o.get("reg").cloned().unwrap_or_else(|| m.latest().regulation.clone()); let back: i64 = num(o, "back", 14);
    let (now, was) = (usage(&m.events, asof, &reg, PARAMS), usage(&m.events, asof - back, &reg, PARAMS)); let d = dex(); let old = |k: &str| was.get(k).copied().unwrap_or(0.0);
    let name = |k: &str| d.species(k).map_or(k.to_string(), |i| d.species[i as usize].name.clone());
    let used: Vec<&Event> = m.events.iter().filter(|e| day(&e.date) < asof).collect(); let last = used.iter().max_by_key(|e| day(&e.date)).unwrap();
    println!("Reg {reg}, from {} events up to {} ({})\n\n  expected on teams, and {back} days before", used.len(), last.date, last.name);
    let mut v: Vec<(&String, f64)> = now.iter().map(|(k, x)| (k, *x)).collect(); v.sort_by(|a, b| b.1.total_cmp(&a.1).then(a.0.cmp(b.0))); let top: usize = num(o, "top", 24);
    for (k, x) in v.iter().take(top) { println!("  {:<22} {:5.1}%  {:+5.1}", name(k), 100.0 * x, 100.0 * (x - old(k))); }
    v.sort_by(|a, b| (b.1 - old(b.0)).total_cmp(&(a.1 - old(a.0)))); let f = |x: &(&String, f64)| format!("{} {:+.1}", name(x.0), 100.0 * (x.1 - old(x.0)));
    println!("\n  rising:  {}\n  falling: {}", v.iter().take(8).map(f).collect::<Vec<_>>().join(", "), v.iter().rev().take(8).map(f).collect::<Vec<_>>().join(", "));
}
/// What differs between two files besides stat points and natures: `duel` compares nothing else
fn unlike(x: &[Team], y: &[Team]) -> Vec<String> {
    let mut out = vec![]; if x.len() != y.len() { out.push(format!("{} teams against {}", x.len(), y.len())); }
    for (p, q) in x.iter().zip(y) {
        if p.sets.len() != q.sets.len() { out.push(format!("{}: {} sets against {}", p.name, p.sets.len(), q.sets.len())); continue; }
        for (a, b) in p.sets.iter().zip(&q.sets) {
            if a.species != b.species { out.push(format!("{}: {} where the other has {}", p.name, a.name(), b.name())); continue; }
            let moves = |s: &Set| { let mut m = s.moves.clone(); m.sort(); m };
            for (what, differs) in [("item", a.item != b.item), ("ability", to_id(&a.ability) != to_id(&b.ability)), ("moves", moves(a) != moves(b))] { if differs { out.push(format!("{}: {}'s {what}", p.name, a.name())); } }
        }
    }
    out
}
/// Two files of the same teams with different spreads, in paired games against a third file's teams
fn duel(a: &[String], o: &HashMap<String, String>) {
    let (x, y, f) = (read_teams(&a[1]), read_teams(&a[2]), read_teams(&a[3])); let odd = unlike(&x, &y); if !odd.is_empty() { eprintln!("duel compares stat points and natures only, so OLD and NEW must hold the same sets in the same order. These differ:\n  {}", odd.join("\n  ")); std::process::exit(1); } let b = Budget::seconds(1.0, num(o, "threads", 4)); let (mut s, mut v) = (0.0, vec![]);
    for (p, q) in x.iter().zip(&y) { let (base, d, se) = opt::duel(p, q, &f, num(o, "games", 4000), Budget { scout: num(o, "scout", 128), width: match o.get("pilot").map(|x| x.as_str()) { Some("full") => FULL, Some("best") => BEST, _ => WIDE }, ..b }, num(o, "seed", 1)); println!("{:.3} {:+.1}% ± {:.1}  {}", base, 100.0 * d, 100.0 * se, p.name); s += d; v.push(d); }
    let n = v.len() as f64; let m = s / n; println!("mean {:+.1}% ± {:.1}", 100.0 * m, 100.0 * (v.iter().map(|x| (x - m).powi(2)).sum::<f64>() / (n - 1.0).max(1.0) / n).sqrt());
}
/// Moves, items and Pokémon that would do better on a team, against a file's teams; the best are checked against `fresh` ones
fn change(a: &[String], o: &HashMap<String, String>) {
    use tyranitar::change::*;
    let teams = read_teams(&a[1]); let need = |k: &str| o.get(k).map(|f| read_teams(f)).unwrap_or_else(|| { eprintln!("change needs {k}=FILE"); std::process::exit(2) });
    let (mut foes, mut fresh) = (need("opponents"), need("fresh")); let known = o.get("known").map_or_else(|| parse_teams(include_str!("../data/teams.txt"), "teams").0, |f| read_teams(f)); let pool = Pool::new(&[(&known, 1.0)]);
    let seed: u64 = num(o, "seed", 1); Rng::new(seed).shuffle(&mut foes); Rng::new(seed + 1).shuffle(&mut fresh); let only: Vec<String> = o.get("only").map_or(vec![], |s| s.split(',').map(to_id).collect());
    let w = Wide { moves: num(o, "moves", 0.03), items: num(o, "items", 0.03), sets: num(o, "sets", 8), species: num(o, "species", 50), each: num(o, "each", 2), megas: num(o, "megas", 2) };
    let p = Plan { foes: num(o, "foes", 48), rounds: num(o, "rounds", 5), keep: num(o, "keep", 24), scout: num(o, "scout", 96), games: num(o, "games", 8), threads: num(o, "threads", 4) }; let mut text = String::new();
    for t in &teams {
        let cs: Vec<Change> = match o.get("tries") { Some(f) => read_teams(f).into_iter().filter(|x| x.sets.len() == t.sets.len()).map(|x| Change { what: x.name.clone(), slot: 0, team: x }).collect(), None => changes(t, &pool, &w, &|s| only.is_empty() || only.contains(&dex().species[s.species as usize].id)) }; println!("{}: {} changes", t.name, cs.len()); if o.contains_key("list") { for c in &cs { println!("  {}", c.what); } continue; }
        let r = race(t, &cs, &foes, &p, seed, &mut |l| eprintln!("  {l}")); let r: Vec<_> = r.into_iter().take(p.keep).collect();
        let fm: Vec<Vec<_>> = fresh.iter().map(|t| t.sets.iter().map(tyranitar::battle::Mon::new).collect()).collect(); let all: Vec<&Team> = std::iter::once(t).chain(r.iter().map(|x| &cs[x.0].team)).collect(); let n = num(o, "confirm", 600); let y = compare(&all, &fm, 0..n, p.scout, p.games, p.threads, seed ^ 0xC0F, false);
        let mut s: Vec<(usize, Score, Score)> = r.iter().enumerate().map(|(k, x)| (x.0, x.1, score(&y[0], &y[k + 1], p.games))).collect(); s.sort_by(|a, b| b.2.gain.total_cmp(&a.2.gain)); println!("  the team as it is wins {:.1}% of {} new games\n  in new games     in the race", 100.0 * s[0].2.base, s[0].2.games);
        for (i, x, z) in &s { println!("  {:+5.1}% ± {:.1}   {:+5.1}% ± {:.1}   {}", 100.0 * z.gain, 196.0 * z.se, 100.0 * x.gain, 196.0 * x.se, cs[*i].what); text += &cs[*i].team.paste(); text += "\n"; }
    }
    if let Some(f) = o.get("out") { std::fs::write(f, text).unwrap(); }
}
/// Win chances of whole teams against a file's teams, by the quick players
fn rate(a: &[String], o: &HashMap<String, String>) {
    let (t, f) = (read_teams(&a[1]), read_teams(&a[2])); let fm: Vec<Vec<_>> = f.iter().map(|t| t.sets.iter().map(tyranitar::battle::Mon::new).collect()).collect(); let g = num(o, "games", 8); let all: Vec<&Team> = t.iter().collect(); let t0 = std::time::Instant::now();
    let y = tyranitar::change::compare(&all, &fm, 0..num(o, "foes", f.len()), num(o, "scout", 96), g, num(o, "threads", 4), num(o, "seed", 1), false);
    for (t, y1) in t.iter().zip(&y) { let s = tyranitar::change::score(&y[0], y1, g); println!("  {:.1}%   {:+.1} ± {:.1}   {}", 100.0 * (s.base + s.gain), 100.0 * s.gain, 196.0 * s.se, t.name); } eprintln!("{:.0} s", t0.elapsed().as_secs_f64());
}
const HELP: &str = "Tyranitar: stat point spreads for the current metagame

  tyranitar optimize TEAMS [seconds=90] [out=FILE] [lock=A,B] [only=A,B] [asof=DATE] [reg=M-D] [exclude=TEAMS]
                           [field=400] [seed=1] [threads=4] [strict=1] [raw=FILE] [confirm=GAMES]
      tunes each team of a Showdown paste file and checks the result in new games; if it doesn't hold, nothing changes
  tyranitar meta [asof=DATE] [back=14] [reg=M-D] [top=24]
      what to expect on teams, and what is rising and falling
  tyranitar field [out=FILE] [field=240] [asof=DATE] [reg=M-D] [exclude=TEAMS]
      opponents drawn from the expected metagame, as pastes
  tyranitar fill TEAMS [out=FILE]
      likely spreads for sets that show none (open team sheets)
  tyranitar change TEAMS opponents=FILE fresh=FILE [only=A,B] [out=FILE] [megas=2] [species=50] [each=2] [sets=8]
                          [tries=FILE]
      which single change of a move, item, set or Pokémon would help each team most, checked against fresh opponents;
      with tries=FILE, which of that file's versions of the team
  tyranitar rate TEAMS OPPONENTS
      how often each team wins in quick games
  tyranitar duel OLD NEW OPPONENTS [games=4000]
      two versions of the same teams in paired games; only stat points and natures may differ
  tyranitar backtest
      how well past events predicted the next, by setting

  After new events or teams are added to the repository: python3 -I tools/meta.py
";
fn main() {
    let a: Vec<String> = std::env::args().skip(1).collect();
    let o: HashMap<String, String> = a.iter().filter_map(|x| x.split_once('=')).map(|(a, b)| (a.trim_start_matches('-').to_string(), b.to_string())).collect();
    let m = Meta::load().unwrap_or_else(|e| { eprintln!("{e}"); std::process::exit(1) });
    match a.first().map(|s| s.as_str()) { Some("backtest") => backtest(&m), Some("meta") => show_meta(&m, &o), Some("field") => write_field(&m, &o), Some("fill") if a.len() > 1 => fill(&m, &a, &o), Some("change") if a.len() > 1 => change(&a, &o), Some("rate") if a.len() > 2 => rate(&a, &o), Some("duel") if a.len() > 3 => duel(&a, &o), Some("optimize") if a.len() > 1 => optimize(&m, &a, &o),
        _ => { eprint!("{HELP}"); std::process::exit(2) } }
}
