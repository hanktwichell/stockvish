//! `dealt GAMES.jsonl THREADS MOST`: do our guesses allow for what real games deal? Every Pokemon of ladder replays, with all its game showed of it: has any dealt set all of that?
//! Where none has, a line says who and what its nearest sets lack. No names: games by number.
use pikapro::*;
use pikapro_protocol::channel::*;
use singles::{guess::*, world::*, *};
fn main() {
    let a: Vec<String> = std::env::args().collect(); let th: usize = a[2].parse().unwrap(); let most: usize = a[3].parse().unwrap(); let text = std::fs::read_to_string(&a[1]).unwrap(); let lines: Vec<&str> = text.lines().take(most).collect(); let p = pool();
    let next = std::sync::atomic::AtomicUsize::new(0); let out = std::sync::Mutex::new((0usize, 0usize, vec![])); std::panic::set_hook(Box::new(|_| {}));
    std::thread::scope(|sc| for _ in 0..th { sc.spawn(|| { let f = Format::gen9_random_battle(); let d = f.dex; loop {
        let g = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed); if g >= lines.len() { break; } let j: serde_json::Value = serde_json::from_str(lines[g]).unwrap(); let Some(log) = j["log"].as_str() else { continue };
        let x = std::panic::catch_unwind(|| {
            let mut c = ChannelParser::new(&f, None); c.set_exact_hp(true); let mut k = Known::watching(&f); for l in log.lines() { c.feed(l, &mut |e| k.event(&e)); }
            let mut n = 0; let mut o = vec![];
            for s in SideId::BOTH { let q = Guess::of(&k, s); for (i, m) in k.log.side(s).mons.iter().enumerate() { n += 1; let not = k.not[s.index()][i & 7];
                let x = q.rows[i][0]; let t = &p.teams[x.0 as usize][x.1 as usize]; if against(t, m, not) == 0 { continue }
                let mut w: Vec<String> = m.moves.iter().filter(|u| !q.rows[i].iter().any(|x| p.teams[x.0 as usize][x.1 as usize].moves.contains(&u.id))).map(|u| format!("move {}", d.move_(u.id).name)).collect();
                if let Some(a) = m.base_ability.known() && t.ability != a { w.push(format!("ability {}", d.ability(a).name)) }
                if let Some(y) = m.tera_type && t.tera_type != y { w.push(format!("tera {y:?}")) }
                if let Some(y) = m.own_item.of(m.item) && t.item != Some(y) { w.push(format!("item {}", d.item(y).name)) }
                if w.is_empty() { w.push(if not != 0 { format!("shown {} not {not}", m.moves.iter().count()) } else { format!("together: {}", m.moves.iter().map(|u| d.move_(u.id).name).collect::<Vec<_>>().join("+")) }) }
                o.push(format!("{}\t{}\tdealt as {}\t{g}", d.species(m.details_species).name, w.join(", "), d.species(t.species).name)) } }
            (n, o) });
        let mut o = out.lock().unwrap(); match x { Ok((n, v)) => { o.0 += n; o.2.extend(v) } Err(_) => o.1 += 1 }
    } }); });
    let (n, broke, v) = out.into_inner().unwrap(); println!("{n} Pokemon, {} that no dealt set fits, {broke} games broke off", v.len()); for x in v { println!("{x}") }
}
