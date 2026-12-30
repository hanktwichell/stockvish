//! audit TURNS.jsonl SEEDS MORE: rebuild each turn (`position::from_json_sampled`), play the real choices over SEEDS seeds (MORE for what stays outside), and list what Showdown did that no seed did.
use serde_json::{json, Value};
use std::collections::{BTreeMap, BTreeSet};
use std::io::{BufRead, Write};
use vgc::dex::{dex, Status};
use vgc::position::from_json_sampled;
use vgc::rng::Xoshiro;
use vgc::sim::choice::{Choice, SlotChoice};
use vgc::sim::Ctx;
use vgc::state::*;

fn id(s: &str) -> String { s.chars().filter(|c| c.is_ascii_alphanumeric()).collect::<String>().to_ascii_lowercase() }
fn key(m: &Mon) -> String { id(&dex().sp(m.species).base_species) }

/// The rebuild's choice for one side from the real acts; None with what didn't fit.
fn choice(b: &Battle, s: usize, acts: &Value) -> Result<Choice, String> {
    let d = dex();
    let mut c = Choice::PASS;
    for k in 0..2 {
        if b.request == RequestKind::Switch && b.switch_mask[s] & (1 << k) == 0 { continue; }
        let opts = if b.request == RequestKind::Move { b.slot_options(s, k, false) } else {
            let side = &b.sides[s];
            (0..side.n).filter(|&i| !side.mons[i as usize].fainted && !side.active.contains(&i)).map(SlotChoice::Switch).collect()
        };
        let a = &acts[k];
        if opts.is_empty() || opts == [SlotChoice::Pass] { continue; }
        let pick = if let Some(to) = a["switchTo"].as_str() {
            opts.iter().find(|o| matches!(o, SlotChoice::Switch(i) if key(&b.sides[s].mons[*i as usize]) == to)).copied()
        } else if let Some(mv) = a["move"].as_str() {
            let m = b.m(Pos::new(s, k));
            let (loc, mega) = (a["loc"].as_i64().unwrap_or(0) as i8, a["mega"].as_bool().unwrap_or(false));
            let named = |slot: u8| if slot >= 4 { mv == "struggle" } else { id(&d.mv(m.moves[slot as usize]).name) == mv };
            let same: Vec<SlotChoice> = opts.iter().filter(|o| matches!(o, SlotChoice::Move { slot, mega: g, .. } if named(*slot) && *g == mega)).copied().collect();
            same.iter().find(|o| matches!(o, SlotChoice::Move { target, .. } if *target == loc)).or(same.first()).copied()
                .or_else(|| if mv == "recharge" && opts.len() == 1 { Some(opts[0]) } else { None })
        } else { None };
        match pick { Some(p) => c.slots[k] = p, None => return Err(format!("choice {}:{}", a["move"].as_str().map_or("switch", |x| x), d.sp(b.sides[s].mons[b.sides[s].active[k].min(5) as usize % 6].species).name)) }
    }
    Ok(c)
}

/// Everything compared at a turn's end, feature -> value.
fn features(b: &Battle) -> (BTreeMap<String, String>, BTreeMap<String, (i64, i64)>) {
    let d = dex();
    let (mut f, mut hp) = (BTreeMap::new(), BTreeMap::new());
    f.insert("field weather".into(), b.field.weather.id().to_string());
    f.insert("field terrain".into(), b.field.terrain.id().to_string());
    f.insert("field trickroom".into(), (b.field.trick_room > 0).to_string());
    for s in 0..2 {
        let side = &b.sides[s];
        let c = &side.cond;
        for (n, v) in [("tailwind", c.tailwind > 0), ("reflect", c.reflect > 0), ("lightscreen", c.light_screen > 0), ("auroraveil", c.aurora_veil > 0), ("safeguard", c.safeguard > 0), ("stealthrock", c.stealth_rock), ("stickyweb", c.sticky_web)] {
            f.insert(format!("side {s} {n}"), v.to_string());
        }
        for i in 0..side.n as usize {
            let m = &side.mons[i];
            let k = format!("mon {s} {}", key(m));
            let gone = m.fainted || m.hp == 0;
            f.insert(format!("{k} fainted"), gone.to_string());
            f.insert(format!("{k} active"), (side.active.contains(&(i as u8)) && !gone).to_string());
            if !gone {
                f.insert(format!("{k} species"), id(&d.sp(m.species).name));
                f.insert(format!("{k} status"), if m.status == Status::None { String::new() } else { m.status.id().to_string() });
                f.insert(format!("{k} item"), if m.item == 0 { String::new() } else { id(&d.item(m.item).name) });
                if side.active.contains(&(i as u8)) { f.insert(format!("{k} boosts"), format!("{:?}", &m.boosts[..7])); }
                hp.insert(format!("{k} hp"), (m.hp as i64, m.maxhp as i64));
            }
        }
    }
    (f, hp)
}
fn truth(v: &Value) -> (BTreeMap<String, String>, BTreeMap<String, i64>) {
    let (mut f, mut hp) = (BTreeMap::new(), BTreeMap::new());
    f.insert("field weather".into(), v["weather"].as_str().unwrap().to_string());
    f.insert("field terrain".into(), v["terrain"].as_str().unwrap().to_string());
    f.insert("field trickroom".into(), v["pseudo"].as_array().unwrap().iter().any(|x| x == "trickroom").to_string());
    for s in 0..2 {
        let side = &v["sides"][s];
        for n in ["tailwind", "reflect", "lightscreen", "auroraveil", "safeguard", "stealthrock", "stickyweb"] { f.insert(format!("side {s} {n}"), side["cond"].get(n).is_some().to_string()); }
        for (name, m) in side["mons"].as_object().unwrap() {
            let k = format!("mon {s} {name}");
            let gone = m["fainted"].as_bool().unwrap();
            f.insert(format!("{k} fainted"), gone.to_string());
            f.insert(format!("{k} active"), m["active"].as_bool().unwrap().to_string());
            if !gone {
                for x in ["species", "status", "item"] { f.insert(format!("{k} {x}"), m[x].as_str().unwrap().to_string()); }
                if m["active"].as_bool().unwrap() { f.insert(format!("{k} boosts"), format!("{:?}", m["boosts"].as_array().unwrap().iter().map(|x| x.as_i64().unwrap()).collect::<Vec<_>>())); }
                hp.insert(format!("{k} hp"), m["hp"].as_i64().unwrap());
            }
        }
    }
    (f, hp)
}

/// Volatile effects the rebuilt Pokémon has, by Showdown's names (those Showdown can name).
fn volatiles(m: &Mon) -> Vec<&'static str> {
    let v = &m.vol;
    [("leechseed", v.leech_seed.is_some()), ("substitute", v.substitute > 0), ("taunt", v.taunt_turns > 0), ("encore", v.encore_turns > 0), ("disable", v.disable_turns > 0), ("confusion", v.confusion > 0),
     ("yawn", v.yawn > 0), ("perishsong", v.perish > 0), ("saltcure", v.salt_cure), ("healblock", v.heal_block > 0), ("throatchop", v.throat_chop > 0), ("focusenergy", v.focus_energy), ("partiallytrapped", v.partial_trap > 0),
     ("trapped", v.trapped), ("curse", v.curse), ("aquaring", v.aqua_ring), ("ingrain", v.ingrain), ("noretreat", v.no_retreat), ("stockpile", v.stockpile > 0), ("magnetrise", v.magnet_rise > 0), ("torment", v.torment),
     ("imprison", v.imprison), ("choicelock", v.choice_lock.is_some()), ("mustrecharge", v.recharge), ("twoturnmove", v.charging.is_some()), ("lockedmove", v.locked_move.is_some()), ("stall", v.stall_counter > 1),
     ("minimize", v.minimize), ("destinybond", v.destiny_bond), ("octolock", v.octolock.is_some()), ("laserfocus", v.laser_focus > 0)].iter().filter(|x| x.1).map(|x| x.0).collect()
}
/// What differs before the turn (to find causes; not counted).
fn static_diff(b: &Battle, t: &Value) -> Vec<String> {
    let mut out = vec![];
    let pseudo: Vec<&str> = t["pseudo"].as_array().unwrap().iter().filter_map(|x| x.as_str()).collect();
    for (n, v) in [("magicroom", b.field.magic_room), ("wonderroom", b.field.wonder_room), ("trickroom", b.field.trick_room), ("gravity", b.field.gravity), ("fairylock", b.field.fairy_lock)] {
        if pseudo.contains(&n) != (v > 0) { out.push(format!("field {n}")); }
    }
    for s in 0..2 {
        let side = &b.sides[s];
        for x in t["sides"][s]["slot"].as_array().unwrap() {
            let x = x.as_str().unwrap();
            let have = match x { "wish" => side.wish.iter().any(|w| w.0 > 0), "futuremove" => side.future.iter().any(|w| w.0 > 0), "healingwish" => side.healing_wish.contains(&1), "lunardance" => side.healing_wish.contains(&2), "revivalblessing" => side.revival.contains(&true), _ => false };
            if !have { out.push(format!("slot {x}")); }
        }
        for n in ["mist", "luckychant", "spikes", "toxicspikes"] {
            let have = match n { "mist" => side.cond.mist > 0, "luckychant" => side.cond.lucky_chant > 0, "spikes" => side.cond.spikes > 0, _ => side.cond.toxic_spikes > 0 };
            if t["sides"][s]["cond"].get(n).is_some() != have { out.push(format!("side {n}")); }
        }
        for i in 0..side.n as usize {
            let m = &side.mons[i];
            let Some(x) = t["sides"][s]["mons"].get(key(m)) else { out.push("mon missing".into()); continue };
            if !x["active"].as_bool().unwrap() { continue; }
            let real: BTreeSet<&str> = x["volatiles"].as_array().unwrap().iter().filter_map(|v| v.as_str()).collect();
            let have: BTreeSet<&str> = volatiles(m).into_iter().collect();
            // (Showdown's own bookkeeping volatiles, and ones the rebuild keeps in other places)
            for v in real.difference(&have) { if !["protosynthesis", "quarkdrive", "metronome", "fallen", "unburden", "flashfire", "protect", "gem", "trapper"].contains(v) { out.push(format!("lost {v}")); } }
            for v in have.difference(&real) { out.push(format!("made up {v}")); }
            let theirs = x["ability"].as_str().unwrap();
            if id(&dex().ability(m.ability).name) != theirs { out.push(format!("ability {theirs}")); }
            if (m.hp as i64 - x["hp"].as_i64().unwrap()).abs() * 50 > m.maxhp as i64 { out.push("hp".into()); }
        }
    }
    out
}

/// What Showdown did that `n` seeds of the rebuild never did; Err: the rebuild could not be played.
fn play(v: &Value, n: u64) -> Result<Vec<String>, String> {
    let (tf, thp) = truth(&v["after"]);
    let mut seen: BTreeMap<String, BTreeSet<String>> = BTreeMap::new();
    let mut range: BTreeMap<String, (i64, i64, i64)> = BTreeMap::new();
    let mids = v["mids"].as_array().unwrap();
    let (mut good, mut paths) = (0, BTreeSet::new());
    for k in 0..n {
        let mut r = Xoshiro::new(1000 + k * 7919);
        let mut b = from_json_sampled(&v["state"], Some(&mut r)).map_err(|e| format!("rebuild {e}"))?.battle;
        if k == 0 && b.request != if v["kind"] == "move" { RequestKind::Move } else { RequestKind::Switch } { return Err("request".into()); }
        let c = [choice(&b, 0, &v["acts"][0])?, choice(&b, 1, &v["acts"][1])?];
        b.choose(&mut Ctx::new(&mut r), c);
        let mut used = 0;
        let mut off_path = false;
        while !b.ended && b.request == RequestKind::Switch && b.mid_turn {
            let mut acts = [[Value::Null, Value::Null], [Value::Null, Value::Null]];
            for s in 0..2 { for slot in 0..2 { if b.switch_mask[s] & (1 << slot) != 0 {
                match mids.get(used) {
                    Some(x) if x["side"] == s && x["slot"] == slot => { acts[s][slot] = json!({"switchTo": x["to"]}); used += 1; }
                    _ => off_path = true,
                }
            }}}
            if off_path { break; }
            let a = [json!(acts[0]), json!(acts[1])];
            match (choice(&b, 0, &a[0]), choice(&b, 1, &a[1])) { (Ok(x), Ok(y)) => b.choose(&mut Ctx::new(&mut r), [x, y]), _ => { off_path = true; break; } }
        }
        if off_path || used != mids.len() { paths.insert("path"); continue; }
        good += 1;
        let (f, hp) = features(&b);
        for (k, x) in f { seen.entry(k).or_default().insert(x); }
        for (k, (h, max)) in hp { let e = range.entry(k).or_insert((h, h, max)); e.0 = e.0.min(h); e.1 = e.1.max(h); }
    }
    if good == 0 { return Ok(vec!["switch in mid-turn never as it went".into()]); }
    let mut off = vec![];
    for (k, x) in &tf {
        // (a feature no seed has at all: that Pokémon was down in every one of them; `fainted` says so)
        match seen.get(k) { Some(s) => if !s.contains(x) { off.push(format!("{k}: real {x}, seen {:?}", s)); }, None => if k.ends_with(" fainted") || k.starts_with("field") || k.starts_with("side") { off.push(format!("{k}: the rebuild has no such thing")); } }
    }
    for (k, &h) in &thp {
        if let Some(&(lo, hi, max)) = range.get(k) { if h * 20 < lo * 20 - max || h * 20 > hi * 20 + max { off.push(format!("{k}: real {h}, seen {lo}-{hi} of {max}")); } }
    }
    Ok(off)
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let (seeds, more): (u64, u64) = (a[2].parse().unwrap(), a[3].parse().unwrap());
    let out = std::io::stdout();
    for line in std::io::BufReader::new(std::fs::File::open(&a[1]).unwrap()).lines() {
        let v: Value = serde_json::from_str(&line.unwrap()).unwrap();
        let mut r = Xoshiro::new(5);
        let mut sig = String::new();
        let (st, mut off) = match from_json_sampled(&v["state"], Some(&mut r)) {
            Err(e) => (vec![], vec![format!("rebuild {e}")]),
            Ok(p) => {
                if std::env::var("DUMP").is_ok() { for s in 0..2 { for i in 0..p.battle.sides[s].n as usize { let m = &p.battle.sides[s].mons[i]; eprintln!("{s} {} base {} ab {} hp {}/{} active {}", dex().sp(m.species).name, dex().sp(m.base_species).name, dex().ability(m.ability).name, m.hp, m.maxhp, p.battle.sides[s].active.contains(&(i as u8))); } } }
                sig = (0..2).flat_map(|s| p.battle.sides[s].mons[..p.battle.sides[s].n as usize].iter().map(|m| format!("{} {} {} {:?};", dex().sp(m.species).name, m.hp, dex().ability(m.ability).name, volatiles(m)))).collect();
                (static_diff(&p.battle, &v["before"]), vec![]) }
        };
        if off.is_empty() && v["kind"] != "mid" {
            let run = |n| std::panic::catch_unwind(|| play(&v, n)).unwrap_or(Err("panic".into())).unwrap_or_else(|e| vec![e]);
            off = run(seeds);
            if !off.is_empty() { off = run(more); }
        }
        writeln!(out.lock(), "{}", json!({"game": v["game"], "mode": v["mode"], "turn": v["turn"], "view": v["view"], "kind": v["kind"], "off": off, "static": st, "sig": sig})).unwrap();
    }
}
