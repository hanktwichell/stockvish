//! `picks GAMES.jsonl OUT side=people|ours [threads=4]`: what one side of our ladder games brought (tools/ladder_decisions.js), as input for
//! tools/picks.py. Per game: a number for it, how many plans, how many of them fit what was seen, which; the plans' numbers; six
//! Pokémon's; both teams' species and items.
use tyranitar::{battle::Mon, bring::plans, dex::*, picks::*, player::Mind, search::openings, team::*};
fn main() {
    let a: Vec<String> = std::env::args().collect(); let text = std::fs::read_to_string(&a[1]).unwrap(); let lines: Vec<&str> = text.lines().collect(); let ours = a.iter().any(|x| x == "side=ours"); let threads: usize = a.iter().find_map(|x| x.strip_prefix("threads=")).map_or(4, |x| x.parse().unwrap());
    let mind = Mind::standard(); let ps = plans(6); let next = std::sync::atomic::AtomicUsize::new(0);
    let mut out: Vec<(usize, Result<Vec<u8>, String>)> = std::thread::scope(|s| (0..threads).map(|_| s.spawn(|| { let mut out = vec![]; loop { let z = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed); let Some(l) = lines.get(z) else { return out };
        let one = || -> Result<Vec<u8>, String> { let v: serde_json::Value = serde_json::from_str(l).unwrap(); let log = v["log"].as_str().unwrap(); let me = v["reviewed"].as_u64().unwrap() as usize; let s = if ours { me } else { 1 - me };
            let team = |k: usize| -> Result<Vec<Mon>, String> { let h = format!("|showteam|p{}|", k + 1); let t = log.lines().find_map(|x| x.strip_prefix(&h)).ok_or("no sheet")?; let t = parse_packed(t).ok_or("a set the dex doesn't have")?; if t.len() != 6 { return Err("not six".into()); } Ok(t.iter().map(Mon::new).collect()) };
            let (t, o) = (team(s)?, team(1 - s)?); let first = |x: &str| to_id(x.split('-').next().unwrap()); let names: Vec<String> = t.iter().map(|m| first(&dex().species[m.sp as usize].name)).collect();
            let mut seen: Vec<u8> = vec![]; let h = [format!("|switch|p{}", s + 1), format!("|drag|p{}", s + 1)]; for x in log.lines() { if h.iter().any(|h| x.starts_with(h.as_str())) { let w = first(x.split('|').nth(3).unwrap().split(',').next().unwrap()); let i = names.iter().position(|n| *n == w).ok_or_else(|| format!("{w} isn't on the team"))? as u8; if !seen.contains(&i) { seen.push(i); } } }
            if seen.len() < 2 || seen.len() > 4 { return Err(format!("{} seen", seen.len())); }
            let fits: Vec<u32> = ps.iter().enumerate().filter(|(_, p)| p[..2].contains(&seen[0]) && p[..2].contains(&seen[1]) && seen[2..].iter().all(|x| p[2..].contains(x))).map(|x| x.0 as u32).collect();
            let q = sheet(&openings(&mind.judge, &o, &t, 1 - s), &ps, &t, &o); let id = v["id"].as_str().unwrap().bytes().fold(7u32, |h, b| h.wrapping_mul(31).wrapping_add(b as u32)) >> 1;
            let mut b: Vec<u8> = vec![]; for x in [id, ps.len() as u32, fits.len() as u32].iter().chain(&fits) { b.extend(x.to_le_bytes()); } for x in q.plans.iter().flatten().chain(q.mons.iter().flatten()) { b.extend(x.to_le_bytes()); }
            for t in &q.ids { for (s, i) in t { b.extend((*s as u32).to_le_bytes()); b.extend((i.wrapping_add(1) as u32).to_le_bytes()); } } Ok(b) };
        out.push((z, one())); } })).collect::<Vec<_>>().into_iter().flat_map(|h| h.join().unwrap()).collect());
    out.sort_by_key(|x| x.0); let mut why = std::collections::BTreeMap::new(); for (_, r) in &out { if let Err(e) = r { *why.entry(e.clone()).or_insert(0) += 1; } } println!("{} games, {} used; {:?}", out.len(), out.iter().filter(|x| x.1.is_ok()).count(), why);
    std::fs::write(&a[2], out.into_iter().filter_map(|x| x.1.ok()).flatten().collect::<Vec<u8>>()).unwrap();
}
