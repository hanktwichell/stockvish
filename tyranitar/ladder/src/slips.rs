//! `slips FULL.pos... [games=16] [threads=4] [out=FILE]`: how likely each side is to win every position of real games if two equal quick players finish it. From one turn
//! to the next the change is what the turn gave away or won: added up over a game, it is the result. FULL.pos is what `tools/logs/ingest.js` makes, with both fours
//! filled in (hidden Pokémon, stat points). Prints a line per position: file, game, turn, whose side Tyranitar was, its chance, `value.net`'s for it, the winner's side
#[allow(dead_code)]
mod convert;
use serde_json::Value;
use tyranitar::{battle::*, pilot::*, rng::Rng, search::Judge};
/// Side 0's share of `n` games played on from here by equal quick players
pub fn finish(b: &Battle, c: &Chart, n: usize, r: &mut Rng) -> f64 {
    (0..n).map(|_| { let mut g = *b; g.dice = Dice::Keyed(r.next()); let mut s = Bench(c); while !g.over() && g.turn < MAX_TURNS { let a = choose(&g, c, [&WEIGHTS; 2], [WIDE; 2]); g.play_turn(a, &mut s); } if !g.over() { 0.5 } else { (g.winner == 0) as u8 as f64 } }).sum::<f64>() / n as f64
}
fn main() {
    let a: Vec<String> = std::env::args().skip(1).collect(); let num = |k: &str, d: usize| a.iter().find_map(|x| x.strip_prefix(k)?.strip_prefix('=')?.parse().ok()).unwrap_or(d); let (games, threads) = (num("games", 16), num("threads", 4)); let net = tyranitar::value::judge_of(include_bytes!("../../data/value.net"));
    let mut out = String::new();
    for f in a.iter().filter(|x| !x.contains('=')) { let text = std::fs::read_to_string(f).unwrap(); let lines: Vec<&str> = text.lines().collect(); let next = std::sync::atomic::AtomicUsize::new(0);
        let mut rows: Vec<(usize, String)> = std::thread::scope(|s| (0..threads).map(|_| s.spawn(|| { let mut o = vec![]; loop { let k = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed); let Some(l) = lines.get(k) else { return o }; let v: Value = serde_json::from_str(l).unwrap(); let Ok(p) = vgc::position::from_json(&v["state"]) else { continue }; let (b, c) = convert::read(&p, 1); if b.over() { continue; }
            let me = v["me"].as_u64().unwrap(); let q = finish(&b, &c, games, &mut Rng::new(k as u64 + 77)); let j = net.value(&b, &c) as f64; let t = |q: f64| if me == 0 { q } else { 1.0 - q }; o.push((k, format!("{} {} {} {me} {:.4} {:.4} {}\n", v["src"].as_str().unwrap(), v["k"], v["turn"], t(q), t(j), v["winner"]))); } })).collect::<Vec<_>>().into_iter().flat_map(|h| h.join().unwrap()).collect());
        rows.sort_by_key(|x| x.0); eprintln!("{f}: {} of {} positions", rows.len(), lines.len()); out.extend(rows.into_iter().map(|x| x.1)); }
    match a.iter().find_map(|x| x.strip_prefix("out=")) { Some(f) => std::fs::write(f, out).unwrap(), None => print!("{out}") }
}
