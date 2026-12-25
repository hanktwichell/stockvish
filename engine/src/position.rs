//! Builds a battle from the engine state JSON (docs/ARCHITECTURE.md) that the harness sends. What the state
//! leaves unknown about the opponent (stat points, nature, unseen items, abilities and moves, which unrevealed
//! Pokémon were brought) is filled from usage statistics: the most likely value.

use crate::dex::*;
use crate::state::*;
use crate::team::{calc_stats_at, PokemonSet};
use crate::usage::{parse_spread, usage};
use crate::rng::Xoshiro;
use serde_json::Value;

pub struct Position {
    pub battle: Battle,
    /// The side the engine plays.
    pub side: usize,
    /// For each side, the entry index in the state's `pokemon` list of each of the battle's team members.
    pub source_index: [Vec<usize>; 2],
}

fn s<'a>(v: &'a Value, k: &str) -> &'a str {
    v.get(k).and_then(|x| x.as_str()).unwrap_or("")
}
fn n(v: &Value, k: &str) -> i64 {
    v.get(k).and_then(|x| x.as_i64()).unwrap_or(0)
}

const STATS: [&str; 6] = ["hp", "atk", "def", "spa", "spd", "spe"];
const BOOSTS: [&str; 7] = ["atk", "def", "spa", "spd", "spe", "accuracy", "evasion"];

/// Index drawn from weights (the first when `r` is None or all weights are 0).
fn draw<T>(list: &[(T, f64)], ok: impl Fn(&T) -> bool, r: &mut Option<&mut Xoshiro>) -> Option<usize> {
    let tot: f64 = list.iter().filter(|x| ok(&x.0)).map(|x| x.1.max(0.0)).sum();
    let Some(r) = r.as_deref_mut() else { return list.iter().position(|x| ok(&x.0)) };
    if tot <= 0.0 {
        return list.iter().position(|x| ok(&x.0));
    }
    let mut u = r.next_f64() * tot;
    for (i, x) in list.iter().enumerate() {
        if !ok(&x.0) {
            continue;
        }
        if u < x.1.max(0.0) {
            return Some(i);
        }
        u -= x.1.max(0.0);
    }
    list.iter().rposition(|x| ok(&x.0))
}

/// Heuristic sets for Pokémon with no usage data (tools/synth_sets.js), by species id.
fn synth_set(species: &str) -> Option<&'static Value> {
    static S: std::sync::OnceLock<Value> = std::sync::OnceLock::new();
    let all = S.get_or_init(|| serde_json::from_str(include_str!("../data/synth_sets.json")).unwrap_or(Value::Null));
    let id: String = species.to_lowercase().chars().filter(|c| c.is_ascii_alphanumeric()).collect();
    all.get(&id)
}

/// An entry with the unknowns its `sets` (CTS inference) fill: a draw by weight, or the likeliest.
fn with_inferred(p: &Value, r: &mut Option<&mut Xoshiro>) -> Value {
    let base = if s(p, "baseSpecies").is_empty() { s(p, "species") } else { s(p, "baseSpecies") };
    let synth;
    let sets: &Vec<Value> = match p.get("sets").and_then(|x| x.as_array()).filter(|a| !a.is_empty()) {
        Some(x) => x,
        None => match synth_set(base).filter(|_| usage().get_or_base(base).is_none()) {
            Some(st) => {
                // a synthetic set: its spread as nature + sp
                let mut st = st.clone();
                if let Some((nat, sp)) = st.get("spread").and_then(|x| x.as_str()).and_then(parse_spread) {
                    let o = st.as_object_mut().unwrap();
                    o.insert("nature".into(), Value::String(nat));
                    let keys = ["hp", "atk", "def", "spa", "spd", "spe"];
                    o.insert("sp".into(), serde_json::json!(keys.iter().zip(sp).map(|(k, v)| (k.to_string(), Value::from(v))).collect::<serde_json::Map<String, Value>>()));
                }
                synth = vec![st];
                &synth
            }
            None => return p.clone(),
        },
    };
    let ws: Vec<((), f64)> = sets.iter().map(|x| ((), x.get("w").and_then(|w| w.as_f64()).unwrap_or(1.0))).collect();
    let i = if r.is_some() {
        draw(&ws, |_| true, r).unwrap_or(0)
    } else {
        (0..ws.len()).max_by(|&a, &b| ws[a].1.partial_cmp(&ws[b].1).unwrap()).unwrap_or(0)
    };
    let set = &sets[i];
    let mut q = p.clone();
    let o = q.as_object_mut().unwrap();
    if s(p, "item") == "?" && set.get("item").is_some() {
        o.insert("item".into(), set["item"].clone());
    }
    if s(p, "ability").is_empty() && set.get("ability").is_some() {
        o.insert("ability".into(), set["ability"].clone());
    }
    let mut moves: Vec<Value> = p.get("moves").and_then(|m| m.as_array()).cloned().unwrap_or_default();
    for m in set.get("moves").and_then(|m| m.as_array()).into_iter().flatten() {
        if moves.len() < 4 && !moves.contains(m) {
            moves.push(m.clone());
        }
    }
    o.insert("moves".into(), Value::Array(moves));
    for k in ["nature", "sp"] {
        if p.get(k).is_none() {
            if let Some(v) = set.get(k) {
                o.insert(k.into(), v.clone());
            }
        }
    }
    q
}

/// The set for one entry, unknowns filled from usage: the likeliest values, or with `r` a draw from them. Our own
/// sets (`theirs` false) are complete as given: a set with fewer than four moves keeps them.
fn build_set(p: &Value, mut r: Option<&mut Xoshiro>, theirs: bool) -> Result<PokemonSet, String> {
    let filled = with_inferred(p, &mut r);
    let p = &filled;
    let d = dex();
    let base = if s(p, "baseSpecies").is_empty() { s(p, "species") } else { s(p, "baseSpecies") };
    let species = d.species_id(base).ok_or(format!("unknown species {base}"))?;
    let u = usage().get_or_base(base);
    // a guess at their set may name something this regulation doesn't have: the same as not knowing
    let item = match Some(s(p, "item")).filter(|i| !theirs || i.is_empty() || *i == "?" || d.item_id(i).is_some()).unwrap_or("?") {
        "?" => u
            .and_then(|u| draw(&u.items, |i| d.item_id(i).is_some(), &mut r).and_then(|k| d.item_id(&u.items[k].0)))
            .unwrap_or(NO_ITEM),
        "" => NO_ITEM,
        i => d.item_id(i).ok_or(format!("unknown item {i}"))?,
    };
    let ability = match Some(s(p, "ability")).filter(|a| !theirs || d.ability_id(a).is_some()).unwrap_or("") {
        "" => u
            .and_then(|u| draw(&u.abilities, |a| d.ability_id(a).is_some(), &mut r).and_then(|k| d.ability_id(&u.abilities[k].0)))
            .or_else(|| d.sp(species).abilities.first().copied())
            .unwrap_or(NO_ABILITY),
        a => d.ability_id(a).ok_or(format!("unknown ability {a}"))?,
    };
    let mut moves: Vec<MoveId> = vec![];
    for m in p.get("moves").and_then(|m| m.as_array()).into_iter().flatten() {
        let m = m.as_str().unwrap_or("");
        if let Some(id) = d.move_id(m) {
            if !moves.contains(&id) {
                moves.push(id);
            }
        }
    }
    if moves.len() < 4 && theirs {
        // closed sheets: the likeliest moves not seen yet
        if let Some(u) = u {
            while moves.len() < 4 {
                let ok = |m: &String| d.move_id(m).map_or(false, |id| !moves.contains(&id) && d.sp(species).learnset.contains(&id));
                match draw(&u.moves, ok, &mut r) {
                    Some(k) => moves.push(d.move_id(&u.moves[k].0).unwrap()),
                    None => break,
                }
            }
        }
    }
    moves.truncate(4);
    if moves.is_empty() {
        moves.push(d.move_id("struggle").unwrap_or(0));
    }
    let mut nature = d.nature_index(s(p, "nature")).unwrap_or(usize::MAX);
    let mut sp = [0u8; 6];
    let have_sp = p.get("sp").and_then(|x| x.as_object()).is_some();
    if let Some(o) = p.get("sp").and_then(|x| x.as_object()) {
        for (i, k) in STATS.iter().enumerate() {
            sp[i] = o.get(*k).and_then(|x| x.as_u64()).unwrap_or(0).min(32) as u8;
        }
    }
    if nature == usize::MAX || !have_sp {
        // a nature the sheet shows: stat points people give it with that nature, if the usage lists any
        let fits = |x: &String| parse_spread(x).map_or(false, |(n, _)| d.nature_index(&n) == Some(nature));
        let known = nature != usize::MAX && u.is_some_and(|u| u.spreads.iter().any(|x| fits(&x.0)));
        let spread = u
            .and_then(|u| draw(&u.spreads, |x| if known { fits(x) } else { parse_spread(x).is_some() }, &mut r).map(|k| &u.spreads[k]))
            .and_then(|(sp, _)| parse_spread(sp));
        match spread {
            Some((nat, ssp)) => {
                if nature == usize::MAX {
                    nature = d.nature_index(&nat).unwrap_or(0);
                }
                if !have_sp {
                    sp = ssp;
                }
            }
            None => {
                if nature == usize::MAX {
                    nature = d.nature_index("Serious").unwrap_or(0);
                }
                if !have_sp {
                    sp = [2, 32, 0, 0, 0, 32];
                }
            }
        }
    }
    // levels differ in the random formats only
    let level = p.get("level").and_then(|x| x.as_u64()).unwrap_or(50).clamp(1, 100) as u8;
    Ok(PokemonSet { species, item, ability, moves, nature, sp, level, gender: ' ' })
}

/// Which entries of a side's list make up its team in this battle (4 after team preview).
///
/// `backs`, where the client sends it: every way to fill the places of the unseen, `[[[index, ...], chance], ...]`
/// (what this opponent had in the back behind these leads before, `harness/opp_memory.js`); a whole combination is then
/// drawn, or the likeliest taken.
fn pick_entries(list: &[Value], request: &str, picked: usize, backs: Option<&Value>, r: Option<&mut Xoshiro>) -> Vec<usize> {
    if request == "teampreview" || list.len() <= picked {
        return (0..list.len()).collect();
    }
    let mut idx: Vec<usize> = (0..list.len()).collect();
    let score = |i: usize| {
        let p = &list[i];
        let revealed = p.get("revealed").and_then(|x| x.as_bool()).unwrap_or(true)
            || p.get("active").map_or(false, |a| !a.is_null())
            || p.get("fainted").and_then(|x| x.as_bool()).unwrap_or(false);
        let brought = p.get("brought").and_then(|x| x.as_f64()).unwrap_or(if revealed { 1.0 } else { 0.5 });
        let u = usage().get_or_base(s(p, "species")).map_or(0.0, |u| u.usage);
        (if revealed { 2.0 } else { 0.0 }) + brought + u * 0.01
    };
    idx.sort_by(|&a, &b| score(b).partial_cmp(&score(a)).unwrap());
    let shown: Vec<usize> = idx.iter().copied().filter(|&i| score(i) >= 2.0).collect();
    let combos: Vec<(Vec<usize>, f64)> = backs
        .and_then(|b| b.as_array())
        .map(|b| {
            b.iter()
                .filter_map(|c| {
                    let own: Vec<usize> = c.get(0)?.as_array()?.iter().filter_map(|x| x.as_u64()).map(|x| x as usize).collect();
                    let fits = shown.len() + own.len() == picked && own.iter().all(|&i| i < list.len() && !shown.contains(&i));
                    Some((own, c.get(1)?.as_f64()?)).filter(|c| fits && c.1 > 0.0)
                })
                .collect()
        })
        .unwrap_or_default();
    if !combos.is_empty() {
        let mut best = 0;
        match r {
            Some(r) => {
                let mut u = r.next_f64() * combos.iter().map(|c| c.1).sum::<f64>();
                best = combos.len() - 1;
                for (j, c) in combos.iter().enumerate() {
                    if u < c.1 {
                        best = j;
                        break;
                    }
                    u -= c.1;
                }
            }
            None => {
                for (j, c) in combos.iter().enumerate() {
                    if c.1 > combos[best].1 {
                        best = j;
                    }
                }
            }
        }
        let mut out = shown;
        out.extend(&combos[best].0);
        out.sort();
        return out;
    }
    let mut chosen: Vec<usize> = idx.iter().copied().take(picked).collect();
    if let Some(r) = r {
        // revealed entries stay; the rest are drawn by how likely each was brought
        let mut pool: Vec<(usize, f64)> = idx.iter().filter(|&&i| score(i) < 2.0).map(|&i| (i, score(i).max(0.01))).collect();
        chosen.retain(|&i| score(i) >= 2.0);
        while chosen.len() < picked && !pool.is_empty() {
            let tot: f64 = pool.iter().map(|x| x.1).sum();
            let mut u = r.next_f64() * tot;
            let mut k = pool.len() - 1;
            for (j, x) in pool.iter().enumerate() {
                if u < x.1 {
                    k = j;
                    break;
                }
                u -= x.1;
            }
            chosen.push(pool.remove(k).0);
        }
    }
    chosen.sort();
    chosen
}

fn apply_volatile(m: &mut Mon, v: &str) {
    let d = dex();
    let mut parts = v.split(':');
    let key = parts.next().unwrap_or("");
    let a = parts.next();
    let b = parts.next();
    let num = |x: Option<&str>| x.and_then(|x| x.parse::<i64>().ok()).unwrap_or(0);
    match key {
        "protect_count" => {
            let c = num(a).clamp(0, 6) as u32;
            m.vol.stall_counter = 3u16.pow(c).min(729);
        }
        "fakeoutused" => m.move_actions = m.move_actions.max(1),
        "choicelock" => m.vol.choice_lock = a.and_then(|x| d.move_id(x)),
        "encore" => {
            m.vol.encore_turns = num(a).max(1) as u8;
            if let Some(id) = b.and_then(|x| d.move_id(x)) {
                m.last_move = Some(id);
                if let Some(slot) = m.move_slot(id) {
                    m.vol.encore_move = slot as u8;
                } else {
                    m.vol.encore_turns = 0;
                }
            }
        }
        "disable" => {
            m.vol.disable_turns = num(a).max(1) as u8;
            m.vol.disable_move = b.and_then(|x| d.move_id(x)).unwrap_or(0);
        }
        "substitute" => m.vol.substitute = if a.is_some() { num(a).max(1) as u16 } else { (m.maxhp / 4).max(1) },
        "perishsong" => m.vol.perish = num(a).max(1) as u8,
        "confusion" => m.vol.confusion = num(a).max(2) as u8,
        "taunt" => m.vol.taunt_turns = num(a).max(1) as u8,
        "yawn" => m.vol.yawn = num(a).max(1) as u8,
        "throatchop" => m.vol.throat_chop = num(a).max(1) as u8,
        "healblock" => m.vol.heal_block = num(a).max(1) as u8,
        "saltcure" => m.vol.salt_cure = true,
        "leechseed" => m.vol.leech_seed = None,
        "focusenergy" => m.vol.focus_energy = true,
        "substitute_hp" => m.vol.substitute = num(a) as u16,
        "partiallytrapped" => m.vol.partial_trap = num(a).max(1) as u8,
        "aquaring" => m.vol.aqua_ring = true,
        "ingrain" => m.vol.ingrain = true,
        "torment" => m.vol.torment = true,
        "imprison" => m.vol.imprison = true,
        "mustrecharge" => m.vol.recharge = true,
        // the charge turn of a two-turn move (Phantom Force, Solar Beam...): its second turn is forced, the target
        // location unknown here (0: Showdown picks again)
        "twoturnmove" => m.vol.charging = a.and_then(|x| d.move_id(x)).map(|id| (id, 0)),
        "lockedmove" => m.vol.locked_move = a.and_then(|x| d.move_id(x)).map(|id| (id, 1, 0)),
        "syrupbomb" => m.vol.syrup_bomb = num(a).max(1) as u8,
        "charge" => m.vol.charge = true,
        "tarshot" => m.vol.tar_shot = true,
        "smackdown" => m.vol.smack_down = true,
        "glaiverush" => m.vol.glaive_rush = 1,
        "flashfire" => m.vol.flash_fire = true,
        "lastmove" => m.last_move = a.and_then(|x| d.move_id(x)),
        // Commander: the Dondozo's Tatsugiri is linked once both sides are built (`link_commander`)
        "commanding" => m.vol.commanding = true,
        // a type change (Protean, Libero): "typechange:water", or two types run together ("waterdark")
        "typechange" => {
            let s = a.unwrap_or("").to_ascii_lowercase();
            let split = TYPE_NAMES.iter().enumerate().find_map(|(i, n)| {
                let n = n.to_ascii_lowercase();
                let rest = s.strip_prefix(n.as_str())?;
                let t0 = Type::from_name(TYPE_NAMES[i]);
                if rest.is_empty() {
                    return Some([t0, Type::Typeless]);
                }
                let t1 = Type::from_name(rest);
                (t1 != Type::Typeless).then_some([t0, t1])
            });
            if let Some(t) = split.filter(|t| t[0] != Type::Typeless) {
                m.types = t;
                m.vol.type_changed = true;
                m.vol.protean_used = true;
            }
        }
        "commanded" => m.vol.commanded = Some(u8::MAX),
        // lost its item since it came in: Unburden's doubled Speed (read only while the holder has Unburden)
        "itemlost" => m.item_lost = true,
        // Supreme Overlord's count, fixed as it switched in (Showdown: `|-start|...|fallen2|[silent]`)
        k if k.starts_with("fallen") => m.vol.fallen = k[6..].parse::<u8>().unwrap_or(0).min(5),
        _ => {}
    }
}

/// A transformed Pokémon (Ditto): the species it copied, with that Pokémon's stats but its own HP, and its moves at 5 PP.
/// `t`: {species, baseSpecies, side, moves + pp (our own active one) | ppUsed}.
fn apply_transform(m: &mut Mon, t: &Value, ability: &str, built: &[Side; 2]) {
    let d = dex();
    let Some(cid) = d.species_id(s(t, "species")) else { return };
    let base = d.species_id(s(t, "baseSpecies"));
    let side = &built[n(t, "side").clamp(0, 1) as usize];
    let copied = side.mons[..side.n as usize].iter().find(|x| x.species == cid || Some(x.species) == base);
    let sp = d.sp(cid);
    m.transformed = Some(PreTransform { species: m.species, moves: m.moves, pp: m.pp, nmoves: m.nmoves, weight_hg: m.weight_hg });
    m.species = cid;
    m.types = sp.types;
    m.weight_hg = sp.weight_hg;
    let (points, nature, level) = copied.map_or((m.sp, m.nature, m.level), |c| (c.sp, c.nature, c.level));
    let st = calc_stats_at(sp, &points, &d.natures[nature as usize], level);
    m.stats = [m.stats[HP], st[ATK], st[DEF], st[SPA], st[SPD], st[SPE]];
    let shown: Vec<MoveId> = t.get("moves").and_then(|x| x.as_array()).into_iter().flatten().filter_map(|x| d.move_id(x.as_str()?)).take(4).collect();
    let moves = match copied {
        _ if !shown.is_empty() => shown,
        Some(c) => c.moves[..c.nmoves as usize].to_vec(),
        None => m.moves[..m.nmoves as usize].to_vec(),
    };
    m.nmoves = moves.len() as u8;
    for i in 0..4 {
        (m.moves[i], m.pp[i]) = moves.get(i).map_or((0, 0), |&id| (id, max_pp(d.mv(id)).min(5)));
    }
    if let Some(pp) = t.get("pp").and_then(|x| x.as_array()) {
        for (i, x) in pp.iter().enumerate().take(moves.len()) {
            m.pp[i] = x.as_u64().unwrap_or(5).min(5) as u8;
        }
    }
    for (mv, used) in t.get("ppUsed").and_then(|x| x.as_object()).into_iter().flatten() {
        if let Some(i) = d.move_id(mv).and_then(|id| m.move_slot(id)) {
            m.pp[i] = m.pp[i].saturating_sub(used.as_u64().unwrap_or(0).min(5) as u8);
        }
    }
    // the ability on show is the copied one, or the Imposter that did it
    let theirs = if sp.is_mega { sp.abilities.first().copied() } else { copied.map(|c| c.ability) };
    let shown = d.ability_id(ability).filter(|_| ability != "imposter");
    if let Some(a) = shown.or(theirs) {
        m.ability = a;
    }
}

/// A commanded Dondozo's Tatsugiri is the commanding Pokémon beside it (Order Up reads its forme).
fn link_commander(b: &mut Battle) {
    for s in 0..2 {
        for slot in 0..2 {
            let (i, j) = (b.sides[s].active[slot], b.sides[s].active[1 - slot]);
            if i == NONE || b.sides[s].mons[i as usize].vol.commanded.is_none() {
                continue;
            }
            let t = if j != NONE && b.sides[s].mons[j as usize].vol.commanding { j } else { u8::MAX };
            b.sides[s].mons[i as usize].vol.commanded = Some(t);
        }
    }
}

pub fn from_json(v: &Value) -> Result<Position, String> {
    from_json_sampled(v, None)
}

/// `count` positions for a search over the opponent's hidden information: the likeliest first, then draws.
pub fn determinizations(v: &Value, count: usize, seed: u64) -> Result<Vec<Position>, String> {
    let mut out = vec![from_json(v)?];
    let mut r = Xoshiro::new(seed);
    for _ in 1..count {
        out.push(from_json_sampled(v, Some(&mut r))?);
    }
    Ok(out)
}

/// Where the opponent's Pokémon aren't known until they appear (no team preview), its side has `unseen`: guesses at the
/// rest of its team, each a list of whole Pokémon. One guess (the first, or drawn by `r`) joins those seen.
fn with_unseen(v: &Value, r: &mut Option<&mut Xoshiro>) -> Option<Value> {
    let foe = 1 - n(v, "side").clamp(0, 1) as usize;
    let guesses = v.get("sides")?.get(foe)?.get("unseen")?.as_array().filter(|g| !g.is_empty())?;
    let i = r.as_deref_mut().map_or(0, |r| ((r.next_f64() * guesses.len() as f64) as usize).min(guesses.len() - 1));
    let rest = guesses[i].as_array()?.clone();
    let mut whole = v.clone();
    whole["sides"][foe]["pokemon"].as_array_mut()?.extend(rest);
    Some(whole)
}

/// A position with the opponent's unknowns drawn by `r` (the likeliest values when None). Of our own side only the
/// length of a sleep is drawn: the game doesn't tell us either.
pub fn from_json_sampled(v: &Value, mut r: Option<&mut Xoshiro>) -> Result<Position, String> {
    let d = dex();
    let whole = with_unseen(v, &mut r);
    let v = whole.as_ref().unwrap_or(v);
    // Pokémon a side plays: four after team preview; the random formats play all six
    let size = v.get("teamSize").and_then(|x| x.as_u64()).unwrap_or(4).clamp(1, 6) as usize;
    let request = s(v, "request");
    let side = n(v, "side").clamp(0, 1) as usize;
    let sides = v.get("sides").and_then(|x| x.as_array()).ok_or("no sides")?;
    if sides.len() != 2 {
        return Err("need two sides".into());
    }
    let mut sets: [Vec<PokemonSet>; 2] = [vec![], vec![]];
    let mut src: [Vec<usize>; 2] = [vec![], vec![]];
    for si in 0..2 {
        let list = sides[si].get("pokemon").and_then(|x| x.as_array()).ok_or("no pokemon")?;
        // our own list after team preview is exactly the brought team; the opponent's may hold all six
        let picked = if si == side { list.len().min(if request == "teampreview" { 6 } else { size }) } else { size };
        let theirs = si != side;
        let chosen = pick_entries(list, request, picked, sides[si].get("backs").filter(|_| theirs), if theirs { r.as_deref_mut() } else { None });
        for &i in &chosen {
            sets[si].push(build_set(&list[i], if theirs { r.as_deref_mut() } else { None }, theirs).map_err(|e| format!("p{} #{}: {}", si + 1, i + 1, e))?);
        }
        src[si] = chosen;
    }
    if sets.iter().any(|x| x.is_empty()) {
        return Err("a side with no Pokémon".into());
    }
    let mut b = Battle::new([&sets[0], &sets[1]]);
    b.turn = n(v, "turn").max(0) as u16;
    b.sleep_clause = size > 4;
    let f = v.get("field").cloned().unwrap_or(Value::Null);
    b.field.weather = Weather::parse(s(&f, "weather"));
    b.field.weather_turns = if b.field.weather == Weather::None { 0 } else { n(&f, "weatherTurns").clamp(1, 8) as u8 };
    b.field.terrain = Terrain::parse(s(&f, "terrain"));
    b.field.terrain_turns = if b.field.terrain == Terrain::None { 0 } else { n(&f, "terrainTurns").clamp(1, 8) as u8 };
    b.field.trick_room = n(&f, "trickRoom").clamp(0, 5) as u8;
    b.field.gravity = n(&f, "gravity").clamp(0, 5) as u8;
    // the teams as they were built, for a transformed Pokémon's copied stats and moves
    let built = b.sides;
    for si in 0..2 {
        let sv = &sides[si];
        let list = sv.get("pokemon").and_then(|x| x.as_array()).unwrap();
        let c = sv.get("conditions").cloned().unwrap_or(Value::Null);
        let side_ref = &mut b.sides[si];
        side_ref.cond.tailwind = n(&c, "tailwind").clamp(0, 4) as u8;
        side_ref.cond.reflect = n(&c, "reflect").clamp(0, 8) as u8;
        side_ref.cond.light_screen = n(&c, "lightscreen").clamp(0, 8) as u8;
        side_ref.cond.aurora_veil = n(&c, "auroraveil").clamp(0, 8) as u8;
        side_ref.cond.safeguard = n(&c, "safeguard").clamp(0, 5) as u8;
        // entry hazards: layers for Spikes and Toxic Spikes
        for (i, (key, max)) in [("stealthrock", 1), ("spikes", 3), ("toxicspikes", 2), ("stickyweb", 1)].into_iter().enumerate() {
            let k = n(&c, key).clamp(0, max) as u8;
            if k > 0 {
                side_ref.cond.hazard_added(i);
                match i {
                    0 => side_ref.cond.stealth_rock = true,
                    1 => side_ref.cond.spikes = k,
                    2 => side_ref.cond.toxic_spikes = k,
                    _ => side_ref.cond.sticky_web = true,
                }
            }
        }
        side_ref.mega_used = sv.get("megaUsed").and_then(|x| x.as_bool()).unwrap_or(false);
        side_ref.active = [NONE, NONE];
        for (ti, &li) in src[si].iter().enumerate() {
            let p = &list[li];
            let m = &mut side_ref.mons[ti];
            // current forme (a Mega Evolution already done)
            let cur = s(p, "species");
            if let Some(cid) = d.species_id(cur) {
                if cid != m.species && d.sp(cid).is_mega {
                    let sp = d.sp(cid);
                    m.species = cid;
                    m.types = sp.types;
                    let st = calc_stats_at(sp, &m.sp, &d.natures[m.nature as usize], m.level);
                    m.stats = [m.stats[HP], st[ATK], st[DEF], st[SPA], st[SPD], st[SPE]];
                    // the Mega's own ability: the state's may be the one revealed before it Mega Evolved (an
                    // Intimidate on switch-in, then Mega Salamence's Aerilate)
                    let ab = d
                        .ability_id(s(p, "ability"))
                        .filter(|a| sp.abilities.contains(a))
                        .or(sp.abilities.first().copied());
                    if let Some(ab) = ab {
                        m.ability = ab;
                        m.base_ability = ab;
                    }
                    m.weight_hg = sp.weight_hg;
                    m.can_mega = None;
                } else if cid != m.species && !d.sp(cid).is_mega && d.sp(cid).base_species == d.sp(m.species).name {
                    // an in-battle forme of this Pokémon (Palafin-Hero, Mimikyu-Busted, Aegislash-Blade,
                    // Morpeko-Hangry, Castform's weathers): the set is built from the out-of-battle species
                    let sp = d.sp(cid);
                    m.species = cid;
                    m.types = sp.types;
                    let st = calc_stats_at(sp, &m.sp, &d.natures[m.nature as usize], m.level);
                    m.stats = [m.stats[HP], st[ATK], st[DEF], st[SPA], st[SPD], st[SPE]];
                    m.weight_hg = sp.weight_hg;
                    if sp.forme == "Hero" {
                        // Zero to Hero lasts the rest of the battle
                        m.base_species = cid;
                    }
                }
            }
            if let Some(t) = p.get("transform") {
                apply_transform(m, t, s(p, "ability"), &built);
            }
            if side_ref.mega_used {
                m.can_mega = None;
            }
            if p.get("maxhp").and_then(|x| x.as_u64()).is_some() && si == side {
                m.maxhp = n(p, "maxhp").max(1) as u16;
            }
            if let Some(hp) = p.get("hp").and_then(|x| x.as_i64()).filter(|_| p.get("hpPercent").is_none()) {
                m.hp = hp.clamp(0, m.maxhp as i64) as u16;
            } else if let Some(pct) = p.get("hpPercent").and_then(|x| x.as_f64()) {
                let hp = (pct / 100.0 * m.maxhp as f64).round() as i64;
                m.hp = if pct > 0.0 { hp.clamp(1, m.maxhp as i64) as u16 } else { 0 };
            }
            m.fainted = p.get("fainted").and_then(|x| x.as_bool()).unwrap_or(false) || m.hp == 0;
            if m.fainted {
                m.hp = 0;
            }
            m.status = match s(p, "status") {
                "brn" => Status::Brn,
                "par" => Status::Par,
                "slp" => Status::Slp,
                "frz" => Status::Frz,
                "psn" => Status::Psn,
                "tox" => Status::Tox,
                _ => Status::None,
            };
            m.own_sleep = m.status == Status::Slp && m.moves[..m.nmoves as usize].iter().any(|&x| d.mv(x).name == "Rest");
            let st_turns = n(p, "statusTurns").max(0) as u8;
            m.status_turns = match m.status {
                // Champions sleep lasts 2 turns (one time in three) or 3: what's left after `st_turns` turns asleep. The
                // length is hidden from both players, so it is drawn for either side; Rest's is always 3.
                Status::Slp => {
                    let short = !m.own_sleep && st_turns < 2 && r.as_deref_mut().is_some_and(|r| r.next_f64() < 1.0 / 3.0);
                    (3 - short as u8).saturating_sub(st_turns).max(1)
                }
                Status::Frz => 3u8.saturating_sub(st_turns).max(1),
                Status::Tox => st_turns,
                _ => 0,
            };
            if let Some(o) = p.get("boosts").and_then(|x| x.as_object()) {
                for (i, k) in BOOSTS.iter().enumerate() {
                    m.boosts[i] = o.get(*k).and_then(|x| x.as_i64()).unwrap_or(0).clamp(-6, 6) as i8;
                }
            }
            // PP (a transformed Pokémon's copied moves have theirs already)
            if m.transformed.is_some() {
            } else if let Some(pp) = p.get("pp").and_then(|x| x.as_array()) {
                for (i, x) in pp.iter().enumerate().take(m.nmoves as usize) {
                    m.pp[i] = x.as_u64().unwrap_or(m.pp[i] as u64).min(64) as u8;
                }
            } else if let Some(o) = p.get("ppUsed").and_then(|x| x.as_object()) {
                for (mv, used) in o {
                    if let Some(id) = d.move_id(mv) {
                        if let Some(slot) = m.move_slot(id) {
                            m.pp[slot] = m.pp[slot].saturating_sub(used.as_u64().unwrap_or(0).min(64) as u8);
                        }
                    }
                }
            }
            if let Some(a) = p.get("active").and_then(|x| x.as_u64()) {
                if a < 2 && !m.fainted {
                    side_ref.active[a as usize] = ti as u8;
                    m.active = true;
                    m.active_turns = 1;
                    m.started = true;
                } else if a < 2 {
                    // fainted, still in its slot until replaced
                    side_ref.active[a as usize] = ti as u8;
                }
            }
            for x in p.get("volatiles").and_then(|x| x.as_array()).into_iter().flatten() {
                if let Some(vs) = x.as_str() {
                    apply_volatile(m, vs);
                }
            }
            // a Choice item the state's sender couldn't know of (a guess, or an open sheet's) locks the user all the same
            if m.active && m.vol.choice_lock.is_none() && d.item(m.item).is_choice {
                m.vol.choice_lock = m.last_move.filter(|&x| m.move_slot(x).is_some());
            }
        }
        side_ref.fainted_total = side_ref.mons[..side_ref.n as usize].iter().filter(|m| m.fainted).count() as u8;
        // Showdown numbers its Pokémon with the actives first; our team indices follow the state's order
        side_ref.order = [0, 1, 2, 3, 4, 5];
    }
    link_commander(&mut b);
    b.request = match request {
        "teampreview" => RequestKind::TeamPreview,
        "switch" => RequestKind::Switch,
        _ => RequestKind::Move,
    };
    if b.request == RequestKind::Switch {
        let force = v.get("forceSwitch").and_then(|x| x.as_array());
        let mid = v.get("midTurn").and_then(|x| x.as_bool()).unwrap_or(false);
        for si in 0..2 {
            let mut mask = 0u8;
            let mut bench = b.switchable(si).count();
            for slot in 0..2 {
                let wanted = if si == side {
                    force.and_then(|f| f.get(slot)).and_then(|x| x.as_bool()).unwrap_or(false)
                } else if mid {
                    false
                } else {
                    let i = b.sides[si].active[slot];
                    i == NONE || b.sides[si].mons[i as usize].fainted
                };
                // Revival Blessing: this "switch" picks one of our fainted Pokémon to come back, whoever is on the bench
                if wanted && si == side && v.get("reviving").and_then(|x| x.get(slot)).and_then(|x| x.as_bool()).unwrap_or(false) {
                    mask |= 1 << slot;
                    b.sides[si].revival[slot] = true;
                } else if wanted && bench > 0 {
                    mask |= 1 << slot;
                    bench -= 1;
                }
                if wanted && si == side && slot < 2 {
                    // a U-turn user switching out is still alive: flag it
                    let i = b.sides[si].active[slot];
                    if i != NONE && !b.sides[si].mons[i as usize].fainted {
                        b.sides[si].mons[i as usize].switch_flag = true;
                    }
                }
            }
            b.switch_mask[si] = mask;
        }
        b.mid_turn = mid;
    }
    Ok(Position { battle: b, side, source_index: src })
}

/// Maps a choice made on the battle (team indices) to the state's numbering. Our side's battle team is the
/// state's own list in order, so a choice string from `Battle::choice_string` already matches Showdown's.
pub fn team_choice_string(pos: &Position, picks: &[u8; 4]) -> String {
    let idx = &pos.source_index[pos.side];
    format!("team {}", picks.iter().map(|&i| (idx[i as usize] + 1).to_string()).collect::<String>())
}

#[cfg(test)]
mod tests {
    use super::*;

    /// An open sheet's nature comes with stat points people give it with that nature.
    #[test]
    fn a_shown_nature_brings_its_points() {
        let d = dex();
        let mut r = Xoshiro::new(1);
        for nat in ["adamant", "jolly"] {
            let p = serde_json::json!({"species": "sneasler", "baseSpecies": "Sneasler", "item": "?", "ability": "", "moves": [], "nature": nat});
            for _ in 0..100 {
                let set = build_set(&p, Some(&mut r), true).unwrap();
                assert_eq!(d.nature_index(nat), Some(set.nature as usize));
                let u = usage().get_or_base("Sneasler").unwrap();
                assert!(u.spreads.iter().filter_map(|x| parse_spread(&x.0)).any(|(n, sp)| d.nature_index(&n) == Some(set.nature as usize) && sp == set.sp));
            }
        }
    }

    /// A sleep's hidden length is drawn in each guess: two turns one time in three; the likeliest guess says three.
    #[test]
    fn a_sleep_length_is_drawn() {
        let of = |turns: u8, moves: &[&str]| {
            let mon = |sp: &str, st: &str| serde_json::json!({"species": sp, "active": true, "hpPercent": 100, "status": st, "statusTurns": turns, "moves": moves});
            let v = serde_json::json!({"side": 0, "request": "move", "turn": 3, "sides": [
                {"pokemon": [mon("Incineroar", "slp"), mon("Garchomp", "")]}, {"pokemon": [mon("Sneasler", "slp"), mon("Kingambit", "")]}]});
            let ps = determinizations(&v, 3001, 5).unwrap();
            [0, 1].map(|t| {
                let left = |p: &Position| p.battle.sides[t].mons.iter().find(|m| m.status == Status::Slp).unwrap().status_turns;
                (left(&ps[0]), ps[1..].iter().filter(|p| left(p) == left(&ps[0])).count() as f64 / 3000.0)
            })
        };
        for (turns, likely, share) in [(0, 3, 2.0 / 3.0), (1, 2, 2.0 / 3.0), (2, 1, 1.0)] {
            for (l, f) in of(turns, &["Protect"]) {
                assert_eq!(l, likely);
                assert!((f - share).abs() < 0.04, "after {turns} turns asleep: {f}");
            }
        }
        assert_eq!(of(1, &["Rest"]), [(2, 1.0); 2]);
    }
}
