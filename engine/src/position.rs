//! Builds a battle from the engine state JSON (docs/ARCHITECTURE.md) that the harness sends. What the state
//! leaves unknown about the opponent (stat points, nature, unseen items, abilities and moves, which unrevealed
//! Pokémon were brought) is filled from usage statistics: the most likely value.

use crate::dex::*;
use crate::state::*;
use crate::team::{calc_stats_at, PokemonSet};
use crate::usage::{parse_spread, usage};
use crate::rng::Xoshiro;
use crate::sim::choice::{Choice, SlotChoice};
use crate::sim::Ctx;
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
        // effects of this turn alone: only a switch in the middle of a turn sees them (`rest_of_turn`)
        "protect" | "detect" => (m.vol.protect, m.vol.stall_active) = (ProtectKind::Protect, true),
        "spikyshield" => (m.vol.protect, m.vol.stall_active) = (ProtectKind::SpikyShield, true),
        "kingsshield" => (m.vol.protect, m.vol.stall_active) = (ProtectKind::KingsShield, true),
        "banefulbunker" => (m.vol.protect, m.vol.stall_active) = (ProtectKind::BanefulBunker, true),
        "silktrap" => (m.vol.protect, m.vol.stall_active) = (ProtectKind::SilkTrap, true),
        "burningbulwark" => (m.vol.protect, m.vol.stall_active) = (ProtectKind::BurningBulwark, true),
        "obstruct" => (m.vol.protect, m.vol.stall_active) = (ProtectKind::Obstruct, true),
        "followme" | "ragepowder" => m.vol.follow_me = true,
        "helpinghand" => m.vol.helping_hand = m.vol.helping_hand.max(1),
        "flinch" => m.vol.flinch = true,
        // Ally Switch used this many turns in a row, the last of them this turn (":now", mid-turn) or the one before
        "allyswitch_count" => {
            m.vol.ally_switch = if b.is_some() { 2 } else { 1 };
            m.vol.ally_switch_counter = 3u16.pow(num(a).clamp(1, 6) as u32);
        }
        // hits taken since it came in (Rage Fist)
        "timesattacked" => m.times_attacked = num(a).clamp(0, 255) as u8,
        "fakeoutused" => m.move_actions = m.move_actions.max(1),
        // the moves it has used since it came in (Last Resort needs all the others)
        "movesused" => {
            for id in a.unwrap_or("").split(',').filter_map(|x| d.move_id(x)) {
                if let Some(slot) = m.move_slot(id) {
                    m.vol.moves_used |= 1 << slot;
                }
            }
        }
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
        // "leechseed:SLOT", the slot it was planted from (":ally": on its own side). The sides are filled in by `link_sources`:
        // here 0 = the other side, 1 = its own; an unknown slot is u8::MAX
        "leechseed" => m.vol.leech_seed = Some(((b == Some("ally")) as u8, a.and_then(|x| x.parse().ok()).filter(|&x| x < 2).unwrap_or(u8::MAX))),
        "focusenergy" => m.vol.focus_energy = true,
        "substitute_hp" => m.vol.substitute = num(a) as u16,
        // "partiallytrapped:TURNS:SLOT", the slot of the one that bound it (`link_sources` fills in who that is)
        "partiallytrapped" => {
            m.vol.partial_trap = num(a).max(1) as u8;
            m.vol.ptrap_source = Some((0, b.and_then(|x| x.parse().ok()).filter(|&x| x < 2).unwrap_or(u8::MAX)));
        }
        "curse" => m.vol.curse = true,
        "destinybond" => m.vol.destiny_bond = true,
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

/// The HP behind a percentage. Showdown (Champions) shows floor(100 * hp / maxhp): the middle of the HPs shown as `pct`.
/// The lowest of them ate a Sitrus Berry at a "50%" above half. `exact`: Showdown marked it as no more than `pct`.
fn hp_shown_as(pct: f64, maxhp: u16, exact: bool) -> u16 {
    let max = maxhp as f64;
    if exact || pct.fract() != 0.0 {
        return (pct * max / 100.0).round() as u16;
    }
    // (whole numbers throughout: 7 * 100 / 100 in floating point can land a hair above 7)
    let (p, m) = (pct.clamp(0.0, 100.0) as u32, maxhp as u32);
    // (1% also stands for anything under it)
    let lo = if p <= 1 { p } else { (p * m).div_ceil(100) };
    let hi = (((p + 1) * m).div_ceil(100).max(1) - 1).min(m);
    ((lo + hi.max(lo) + 1) / 2) as u16
}

/// Who planted a Leech Seed or bound a Pokémon (Whirlpool...), once both sides are built: a slot the state's sender
/// doesn't know is the first one with a living Pokémon in it.
fn link_sources(b: &mut Battle) {
    for s in 0..2 {
        for i in 0..b.sides[s].n as usize {
            let at = |from: usize, slot: u8| if slot < 2 { slot } else { (0..2).find(|&k| b.is_active_alive(Pos::new(from, k))).unwrap_or(0) as u8 };
            let vol = &b.sides[s].mons[i].vol;
            let seed = vol.leech_seed.map(|(own, slot)| {
                let from = if own == 1 { s } else { 1 - s };
                (from as u8, at(from, slot))
            });
            let bound = vol.ptrap_source.map(|(_, slot)| (1 - s as u8, b.sides[1 - s].active[at(1 - s, slot) as usize])).filter(|x| x.1 != NONE);
            let vol = &mut b.sides[s].mons[i].vol;
            (vol.leech_seed, vol.ptrap_source) = (seed, bound);
        }
    }
}

/// Weather, terrain and screens set by a Pokémon whose item isn't known (`setters`: {effect: [side, index in its list]}):
/// 3 turns more where this guess gives it the item that makes them last 8 turns.
fn longer_effects(b: &mut Battle, v: &Value, src: &[Vec<usize>; 2]) {
    let d = dex();
    for (what, by) in v.get("setters").and_then(|x| x.as_object()).into_iter().flatten() {
        let (Some(si), Some(li)) = (by.get(0).and_then(|x| x.as_u64()), by.get(1).and_then(|x| x.as_u64())) else { continue };
        let si = (si as usize).min(1);
        let Some(ti) = src[si].iter().position(|&i| i == li as usize) else { continue };
        let item = match what.as_str() {
            "weather" => match b.field.weather {
                Weather::Rain => "damprock",
                Weather::Sun => "heatrock",
                Weather::Sand => "smoothrock",
                Weather::Snow => "icyrock",
                _ => continue,
            },
            "terrain" => "terrainextender",
            _ => "lightclay",
        };
        if d.item_id(item) != Some(b.sides[si].mons[ti].item) {
            continue;
        }
        let (f, c) = (&mut b.field, &mut b.sides[si].cond);
        let turns = match what.as_str() {
            "weather" => &mut f.weather_turns,
            "terrain" => &mut f.terrain_turns,
            "reflect" => &mut c.reflect,
            "lightscreen" => &mut c.light_screen,
            "auroraveil" => &mut c.aurora_veil,
            _ => continue,
        };
        if (1..=5).contains(turns) {
            *turns += 3;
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
                    let before = d.sp(m.species);
                    m.species = cid;
                    m.types = sp.types;
                    let st = calc_stats_at(sp, &m.sp, &d.natures[m.nature as usize], m.level);
                    m.stats = [m.stats[HP], st[ATK], st[DEF], st[SPA], st[SPD], st[SPE]];
                    // the Mega's own ability: the state's may be the one revealed before it Mega Evolved (an
                    // Intimidate on switch-in, then Mega Salamence's Aerilate). One with Trace keeps what it copied.
                    let trace = sp.abilities.first().is_some_and(|&a| d.ability(a).name == "Trace");
                    let ab = d
                        .ability_id(s(p, "ability"))
                        .filter(|a| sp.abilities.contains(a) || (trace && !before.abilities.contains(a)))
                        .or(sp.abilities.first().copied());
                    if let Some(ab) = ab {
                        m.ability = ab;
                        m.base_ability = ab;
                    }
                    m.weight_hg = sp.weight_hg;
                    m.can_mega = None;
                } else if cid != m.species && !d.sp(cid).is_mega && d.sp(cid).base_species == to_id(&d.sp(m.species).name) {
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
                let exact = p.get("hpExact").and_then(|x| x.as_bool()).unwrap_or(false);
                let hp = hp_shown_as(pct, m.maxhp, exact) as i64;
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
            // (not one swapped onto it since its last move: "newitem")
            let new_item = p.get("volatiles").and_then(|x| x.as_array()).is_some_and(|x| x.iter().any(|y| y == "newitem"));
            if m.active && m.vol.choice_lock.is_none() && d.item(m.item).is_choice && !new_item {
                m.vol.choice_lock = m.last_move.filter(|&x| m.move_slot(x).is_some());
            }
        }
        side_ref.fainted_total = side_ref.mons[..side_ref.n as usize].iter().filter(|m| m.fainted).count() as u8;
        // Showdown numbers its Pokémon with the actives first; our team indices follow the state's order
        side_ref.order = [0, 1, 2, 3, 4, 5];
    }
    link_commander(&mut b);
    link_sources(&mut b);
    longer_effects(&mut b, v, &src);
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
        if mid {
            rest_of_turn(&mut b, v, side, &src, &mut r);
        }
    }
    Ok(Position { battle: b, side, source_index: src })
}

/// A switch in the middle of a turn (U-turn, Parting Shot, Eject Button): the turn goes on after it. Those whose `acted` is
/// false still move: our partner as we chose (`lastChoice`), the opponent's Pokémon as people would (`human::model`), drawn
/// by `r`, or likeliest first without. A state that doesn't say who has acted ends the turn there, as before.
fn rest_of_turn(b: &mut Battle, v: &Value, side: usize, src: &[Vec<usize>; 2], r: &mut Option<&mut Xoshiro>) {
    let mut left = [[false; 2]; 2];
    let mut said = false;
    for si in 0..2 {
        for slot in 0..2 {
            let i = b.sides[si].active[slot];
            if i == NONE || b.sides[si].mons[i as usize].fainted {
                continue;
            }
            if let Some(acted) = v["sides"][si]["pokemon"][src[si][i as usize]].get("acted").and_then(|x| x.as_bool()) {
                said = true;
                left[si][slot] = !acted && b.switch_mask[si] & (1 << slot) == 0;
            }
        }
        for (key, guard) in [("wideguard", 0), ("quickguard", 1)] {
            let up = v["sides"][si]["pokemon"].as_array().into_iter().flatten().any(|p| {
                p.get("volatiles").and_then(|x| x.as_array()).is_some_and(|x| x.iter().any(|y| y == key))
            });
            if up {
                let c = &mut b.sides[si].cond;
                *(if guard == 0 { &mut c.wide_guard } else { &mut c.quick_guard }) = true;
            }
        }
    }
    if !said {
        return;
    }
    // the choices as they were at the turn's start: everyone still in place
    let mut t = *b;
    (t.request, t.mid_turn, t.switch_mask) = (RequestKind::Move, false, [0, 0]);
    let mut seed = Xoshiro::new(0x51AB ^ b.turn as u64);
    let mut ch = [Choice::PASS; 2];
    let plain = |s: &str| s.replace(" mega", "");
    let ours = plain(s(v, "lastChoice"));
    let said: Vec<&str> = ours.split(", ").collect();
    let mine = t.legal_choices(side, false);
    let mut switcher = i8::MAX;   // the priority of the move that brought the switch: nobody left has a higher one
    for slot in 0..2 {
        let p = Pos::new(side, slot);
        // (a slot whose Pokémon was gone when we chose isn't in the choice: then the one said is the other's)
        let part = if said.len() == 2 { said[slot] } else { said[0] };
        let found = mine.iter().map(|c| c.slots[slot]).find(|c| {
            let mut one = Choice::PASS;
            one.slots[slot] = *c;
            matches!(c, SlotChoice::Move { .. }) && plain(&t.choice_string(side, &one)).split(", ").any(|x| x == part)
        });
        let Some(SlotChoice::Move { slot: ms, target, .. }) = found else { continue };
        if left[side][slot] {
            ch[side].slots[slot] = SlotChoice::Move { slot: ms, target, mega: false };
        } else if b.switch_mask[side] & (1 << slot) != 0 && ms < 4 {
            let m = b.m(p);
            let id = m.moves[ms as usize];
            if m.last_move == Some(id) {
                switcher = t.move_base_priority(p, ms);
            }
        }
    }
    let foe = 1 - side;
    if left[foe] != [false; 2] {
        let mut theirs = t.legal_choices(foe, false);
        theirs.retain(|c| {
            (0..2).all(|k| match c.slots[k] {
                _ if !left[foe][k] => true,
                SlotChoice::Move { slot: ms, mega: false, .. } => t.move_base_priority(Pos::new(foe, k), ms) <= switcher,
                _ => false,
            })
        });
        let q = crate::search::human::model().map(|hm| hm.joint_probs(&t, foe, &theirs)).unwrap_or(vec![1.0; theirs.len()]);
        let list: Vec<(Choice, f64)> = theirs.into_iter().zip(q).map(|(c, x)| (c, x as f64)).collect();
        let i = if r.is_some() {
            draw(&list, |_| true, r)
        } else {
            (0..list.len()).max_by(|&a, &b| list[a].1.total_cmp(&list[b].1))
        };
        if let Some(i) = i {
            ch[foe] = list[i].0;
        }
        for k in 0..2 {
            if !left[foe][k] {
                ch[foe].slots[k] = SlotChoice::Pass;
            }
        }
    }
    let rng = match r {
        Some(r) => &mut **r,
        None => &mut seed,
    };
    b.resume_turn(&mut Ctx::new(rng), ch);
}

/// How many guesses a search of this position needs at least: each draws the moves still to come this turn once.
pub fn guesses_wanted(b: &Battle, dets: usize) -> usize {
    let theirs = b.queue[..b.qlen as usize].iter().any(|a| a.kind == ActionKind::Move && b.switch_mask[a.side as usize] == 0);
    if b.request == RequestKind::Switch && b.mid_turn && theirs { dets.max(MID_TURN_GUESSES) } else { dets }
}

const MID_TURN_GUESSES: usize = 24;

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

    /// The model corrected for the choices no record tells: less Protect from a Pokémon that would be knocked out first,
    /// nothing changed for one in no danger, and the records' chances found again from the corrected ones.
    #[test]
    fn unseen_choices_were_attacks() {
        use crate::search::human::HumanModel;
        use crate::sim::choice::SlotChoice;
        let file = format!("{}/data/candidates/human_policy_v16.json", env!("CARGO_MANIFEST_DIR"));
        let (old, new) = (HumanModel::load(&file).unwrap(), HumanModel::load(&(file + "+unseen")).unwrap());
        let mon = |sp: &str, at: u32, hp: u32, moves: &[&str]| serde_json::json!({"species": sp, "active": at, "hpPercent": hp, "moves": moves});
        let at = |hp: u32| {
            let v = serde_json::json!({"side": 0, "request": "move", "turn": 3, "sides": [
                {"pokemon": [mon("Sneasler", 0, 100, &["closecombat", "protect", "direclaw", "fakeout"]), mon("Garchomp", 1, 100, &["earthquake", "protect", "dragonclaw", "rockslide"])]},
                {"pokemon": [mon("Kingambit", 0, hp, &["kowtowcleave", "protect", "suckerpunch", "lowkick"]), mon("Incineroar", 1, hp, &["flareblitz", "protect", "knockoff", "partingshot"])]}]});
            from_json(&v).unwrap().battle
        };
        let guard = |b: &Battle, q: &[f32], c: &[crate::sim::choice::Choice]| -> f32 {
            let is = |k: usize, s: &SlotChoice| matches!(*s, SlotChoice::Move { slot, .. } if slot < 4 && dex().mv(b.m(Pos::new(1, k)).moves[slot as usize]).stalling);
            c.iter().zip(q).map(|(c, q)| q * (0..2).filter(|&k| is(k, &c.slots[k])).count() as f32).sum()
        };
        let b = at(20);
        let c = b.legal_choices(1, false);
        let (p, q) = (old.joint_probs(&b, 1, &c), new.joint_probs(&b, 1, &c));
        assert!((q.iter().sum::<f32>() - 1.0).abs() < 1e-4);
        assert!(guard(&b, &q, &c) < 0.95 * guard(&b, &p, &c), "{} {}", guard(&b, &q, &c), guard(&b, &p, &c));
        assert!(new.as_recorded(&b, 1, &c, &q).iter().zip(&p).all(|(a, b)| (a - b).abs() < 1e-4));
        assert!(new.with_unseen(&b, 1, &c, &p).iter().zip(&q).all(|(a, b)| (a - b).abs() < 1e-4));
        assert_eq!(old.with_unseen(&b, 1, &c, &p), p);
        // what an unseen choice was: never Protect
        let o = b.slot_options(1, 0, false);
        let u = new.probs_unseen(&b, Pos::new(1, 0), &o);
        assert!((u.iter().sum::<f32>() - 1.0).abs() < 1e-4);
        assert!(o.iter().zip(&u).all(|(o, u)| *u == 0.0 || !matches!(*o, SlotChoice::Move { slot: 1, .. } | SlotChoice::Switch(_))));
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

    fn mon(sp: &str, item: &str, moves: &[&str], slot: Option<u8>, more: Value) -> Value {
        let mut v = serde_json::json!({"species": sp, "baseSpecies": sp, "item": item, "ability": "", "moves": moves, "hpPercent": 100, "active": slot, "revealed": true, "brought": 1});
        for (k, x) in more.as_object().unwrap() {
            v[k] = x.clone();
        }
        v
    }

    /// A seeded Pokémon stays seeded, by the slot the log names, on either side.
    #[test]
    fn leech_seed_is_kept() {
        let of = |vol: &str, foe0: u32| {
            let v = serde_json::json!({"side": 0, "request": "move", "turn": 3, "sides": [
                {"pokemon": [mon("Lopunny", "", &["protect"], Some(0), serde_json::json!({"volatiles": [vol]})), mon("Garchomp", "", &["protect"], Some(1), serde_json::json!({}))]},
                {"pokemon": [mon("Whimsicott", "", &["leechseed"], Some(0), serde_json::json!({"hpPercent": foe0, "fainted": foe0 == 0})), mon("Kingambit", "", &["protect"], Some(1), serde_json::json!({"volatiles": [vol]}))]}]});
            let b = from_json(&v).unwrap().battle;
            [b.m(Pos::new(0, 0)).vol.leech_seed, b.m(Pos::new(1, 1)).vol.leech_seed]
        };
        assert_eq!(of("leechseed:1", 100), [Some((1, 1)), Some((0, 1))]);
        assert_eq!(of("leechseed:0:ally", 100), [Some((0, 0)), Some((1, 0))]);
        assert_eq!(of("leechseed", 100), [Some((1, 0)), Some((0, 0))]);
        assert_eq!(of("leechseed", 0), [Some((1, 1)), Some((0, 0))]);
        assert_eq!(of("yawn", 100), [None, None]);
        // bound by the foe's second slot: stuck until that one leaves
        let v = serde_json::json!({"side": 0, "request": "move", "turn": 3, "sides": [
            {"pokemon": [mon("Lopunny", "", &["protect"], Some(0), serde_json::json!({"volatiles": ["partiallytrapped:3:1", "curse"]})), mon("Garchomp", "", &["protect"], Some(1), serde_json::json!({})), mon("Sneasler", "", &["protect"], None, serde_json::json!({}))]},
            {"pokemon": [mon("Whimsicott", "", &["leechseed"], Some(0), serde_json::json!({"volatiles": ["glaiverush", "destinybond"]})), mon("Kingambit", "", &["protect"], Some(1), serde_json::json!({}))]}]});
        let b = from_json(&v).unwrap().battle;
        let (l, w) = (&b.m(Pos::new(0, 0)).vol, &b.m(Pos::new(1, 0)).vol);
        assert_eq!((l.partial_trap, l.ptrap_source, l.curse, w.glaive_rush, w.destiny_bond), (3, Some((1, b.sides[1].active[1])), true, 1, true));
        assert!(!b.slot_options(0, 0, false).iter().any(|o| matches!(o, crate::sim::choice::SlotChoice::Switch(_))));
        assert!(b.slot_options(0, 1, false).iter().any(|o| matches!(o, crate::sim::choice::SlotChoice::Switch(_))));
    }

    /// Every percentage comes back as an HP shown as that percentage, and above half unless marked as exactly half.
    #[test]
    fn a_percentage_is_the_middle_of_its_range() {
        for max in 60..=260u32 {
            for hp in 1..=max {
                let pct = (100 * hp / max).max(1);
                let got = hp_shown_as(pct as f64, max as u16, false) as u32;
                assert!((100 * got / max).max(1) == pct || max < 100, "{hp}/{max} {pct}% -> {got}");
                assert!(got.abs_diff(hp) <= 2, "{hp}/{max} -> {got}");
                assert_eq!(got == max, hp == max || max < 100 && got == max);
            }
            if max > 100 {
                assert!(hp_shown_as(50.0, max as u16, false) as u32 * 2 > max);
            }
            assert_eq!(hp_shown_as(50.0, max as u16, true) as u32, (max + 1) / 2);
        }
    }

    /// In-battle formes and a Mega's Trace survive the rebuild.
    #[test]
    fn formes_and_trace_are_kept() {
        let of = |now: &str, base: &str, ab: &str| {
            let me = mon(base, "", &["protect"], Some(0), serde_json::json!({"species": to_id(now), "baseSpecies": to_id(base), "ability": ab}));
            let v = serde_json::json!({"side": 0, "request": "move", "turn": 3, "sides": [{"pokemon": [me]}, {"pokemon": [mon("Kingambit", "", &["protect"], Some(0), serde_json::json!({}))]}]});
            let b = from_json(&v).unwrap().battle;
            let m = &b.sides[0].mons[0];
            (dex().sp(m.species).name.clone(), dex().ability(m.ability).name.clone())
        };
        for (base, now) in [("Palafin", "Palafin-Hero"), ("Mimikyu", "Mimikyu-Busted"), ("Aegislash", "Aegislash-Blade"), ("Morpeko", "Morpeko-Hangry")] {
            assert_eq!(of(now, base, "").0, now);
        }
        assert_eq!(of("Alakazam-Mega", "Alakazam", "psychicsurge").1, "Psychic Surge");
        assert_eq!(of("Alakazam-Mega", "Alakazam", "magicguard").1, "Trace");
        assert_eq!(of("Salamence-Mega", "Salamence", "intimidate").1, "Aerilate");
    }

    /// Last Resort can be chosen once the log has shown every other move used since switching in.
    #[test]
    fn last_resort_after_the_others() {
        let can = |vol: &[&str]| {
            let v = serde_json::json!({"side": 0, "request": "move", "turn": 3, "sides": [
                {"pokemon": [mon("Lopunny", "", &["lastresort", "fakeout", "protect"], Some(0), serde_json::json!({"volatiles": vol})), mon("Garchomp", "", &["protect"], Some(1), serde_json::json!({}))]},
                {"pokemon": [mon("Sneasler", "", &["protect"], Some(0), serde_json::json!({})), mon("Kingambit", "", &["protect"], Some(1), serde_json::json!({}))]}]});
            let b = from_json(&v).unwrap().battle;
            let slot = b.sides[0].mons[0].move_slot(dex().move_id("lastresort").unwrap()).unwrap() as u8;
            b.usable_moves(crate::state::Pos { side: 0, slot: 0 }).contains(&slot)
        };
        assert!(!can(&[]));
        assert!(!can(&["lastmove:fakeout", "movesused:fakeout"]));
        assert!(can(&["lastmove:protect", "movesused:fakeout,protect"]));
    }

    /// What the log only implies about a Pokémon reaches the battle: Ally Switch's repeats, hits taken, a swapped item.
    #[test]
    fn counters_from_the_log() {
        let of = |vol: &[&str]| {
            let v = serde_json::json!({"side": 0, "request": "move", "turn": 3, "sides": [
                {"pokemon": [mon("Annihilape", "choicescarf", &["ragefist", "protect"], Some(0), serde_json::json!({"volatiles": vol})), mon("Garchomp", "", &["protect"], Some(1), serde_json::json!({}))]},
                {"pokemon": [mon("Sneasler", "", &["protect"], Some(0), serde_json::json!({})), mon("Kingambit", "", &["protect"], Some(1), serde_json::json!({}))]}]});
            let m = from_json(&v).unwrap().battle.sides[0].mons[0];
            (m.vol.ally_switch, m.vol.ally_switch_counter, m.times_attacked, m.vol.choice_lock.is_some())
        };
        assert_eq!(of(&[]), (0, 0, 0, false));
        assert_eq!(of(&["allyswitch_count:2", "timesattacked:3", "lastmove:ragefist"]), (1, 9, 3, true));
        assert_eq!(of(&["allyswitch_count:1:now", "lastmove:ragefist", "newitem"]), (2, 3, 0, false));
    }

    /// A screen or weather by a Pokémon whose item we don't know lasts 3 turns more where the guess gives it the item.
    #[test]
    fn long_screens_follow_the_guess() {
        let sets = serde_json::json!({"item": "?", "sets": [{"w": 0.5, "item": "lightclay", "moves": ["reflect"]}, {"w": 0.5, "item": "leftovers", "moves": ["reflect"]}]});
        let v = serde_json::json!({"side": 0, "request": "move", "turn": 3, "setters": {"reflect": [1, 0]}, "sides": [
            {"pokemon": [mon("Incineroar", "", &["protect"], Some(0), serde_json::json!({})), mon("Garchomp", "", &["protect"], Some(1), serde_json::json!({}))]},
            {"conditions": {"reflect": 4}, "pokemon": [mon("Grimmsnarl", "?", &["reflect"], Some(0), sets), mon("Kingambit", "", &["protect"], Some(1), serde_json::json!({}))]}]});
        let clay = dex().item_id("lightclay").unwrap();
        let all = determinizations(&v, 60, 3).unwrap();
        let long = all.iter().filter(|p| p.battle.sides[1].cond.reflect == 7).count();
        assert!(all.iter().all(|p| p.battle.sides[1].cond.reflect == if p.battle.sides[1].mons[0].item == clay { 7 } else { 4 }));
        assert!((10..50).contains(&long), "{long}");
    }

    /// After our U-turn the turn goes on: those who haven't acted still move, and the turn ends.
    #[test]
    fn a_switch_in_mid_turn_goes_on_with_the_turn() {
        let state = |acted: Option<bool>, partner: bool| {
            let a = |x: Option<bool>, vol: &[&str]| x.map_or(serde_json::json!({"volatiles": vol}), |x| serde_json::json!({"acted": x, "volatiles": vol}));
            serde_json::json!({"side": 0, "request": "switch", "turn": 3, "midTurn": true, "forceSwitch": [true, false], "lastChoice": "move 1 1, move 2 2 mega",
                "field": {"weather": "raindance", "weatherTurns": 3}, "sides": [
                {"pokemon": [mon("Staraptor", "", &["uturn", "bravebird"], Some(0), a(acted.map(|_| true), &["lastmove:uturn"])), mon("Kingambit", "", &["protect", "ironhead"], Some(1), a(acted.map(|_| partner), &[])),
                    mon("Ceruledge", "", &["bitterblade", "protect"], None, serde_json::json!({})), mon("Garchomp", "", &["earthquake", "protect"], None, serde_json::json!({}))]},
                {"pokemon": [mon("Sneasler", "", &["closecombat", "protect", "fakeout", "direclaw"], Some(0), a(acted, &[])), mon("Froslass", "", &["blizzard", "protect", "auroraveil", "shadowball"], Some(1), a(acted, &[])),
                    mon("Incineroar", "", &["flareblitz"], None, serde_json::json!({})), mon("Primarina", "", &["hypervoice"], None, serde_json::json!({}))]}]})
        };
        let after = |v: &Value| {
            let ps = determinizations(v, 40, 9).unwrap();
            assert!(ps.iter().all(|p| p.battle.request == RequestKind::Switch && p.battle.mid_turn));
            let moves: Vec<usize> = ps.iter().map(|p| p.battle.queue[..p.battle.qlen as usize].iter().filter(|a| a.kind == ActionKind::Move).count()).collect();
            // no Protect or Fake Out: those go before a U-turn
            for p in &ps {
                for a in p.battle.queue[..p.battle.qlen as usize].iter().filter(|a| a.kind == ActionKind::Move && a.side == 1) {
                    let m = p.battle.sides[1].mons[a.mon as usize];
                    assert!(d_name(m.moves[a.arg as usize]) != "Protect" && d_name(m.moves[a.arg as usize]) != "Fake Out");
                }
            }
            let mut rng = Xoshiro::new(4);
            let (mut hit, mut rain) = (0, vec![]);
            for p in &ps {
                let mut b = p.battle;
                let mut c = Choice::PASS;
                c.slots[0] = SlotChoice::Switch(2);
                b.choose(&mut Ctx::new(&mut rng), [c, Choice::PASS]);
                hit += (b.sides[0].mons.iter().take(4).any(|m| m.hp < m.maxhp)) as usize;
                rain.push(b.field.weather_turns);
            }
            (moves, hit, rain)
        };
        fn d_name(id: MoveId) -> &'static str {
            &dex().mv(id).name
        }
        // everyone to move: three actions, someone of ours gets hurt nearly always, and the rain has a turn less
        let (moves, hit, rain) = after(&state(Some(false), false));
        assert!(moves.iter().all(|&n| n == 3) && hit > 25 && rain.iter().all(|&t| t == 2), "{moves:?} {hit} {rain:?}");
        let (moves, _, _) = after(&state(Some(false), true));
        assert!(moves.iter().all(|&n| n == 2));
        // all have acted: only the turn's end is left
        let (moves, hit, rain) = after(&state(Some(true), true));
        assert!(moves.iter().all(|&n| n == 0) && hit == 0 && rain.iter().all(|&t| t == 2));
        // a state that doesn't say: as before, the next turn at once
        let (moves, hit, rain) = after(&state(None, true));
        assert!(moves.iter().all(|&n| n == 0) && hit == 0 && rain.iter().all(|&t| t == 3));
    }
}
