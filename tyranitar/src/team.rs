//! Sets, stat points and Showdown pastes.
use crate::dex::{dex, to_id, Ab, It};

pub const HP: usize = 0; pub const ATK: usize = 1; pub const DEF: usize = 2; pub const SPA: usize = 3; pub const SPD: usize = 4; pub const SPE: usize = 5;
pub const STAT_NAMES: [&str; 6] = ["HP", "Atk", "Def", "SpA", "SpD", "Spe"];
pub const SP_MAX: u8 = 32;
pub const SP_TOTAL: u32 = 66;

/// Stat points and nature: what Tyranitar optimizes.
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug)]
pub struct Spread { pub sp: [u8; 6], pub nature: u8 }
impl Spread {
    pub fn total(&self) -> u32 { self.sp.iter().map(|&x| x as u32).sum() }
    pub fn legal(&self) -> bool { self.total() <= SP_TOTAL && self.sp.iter().all(|&x| x <= SP_MAX) }
    pub fn text(&self) -> String {
        let s: Vec<String> = (0..6).filter(|&i| self.sp[i] > 0).map(|i| format!("{} {}", self.sp[i], STAT_NAMES[i])).collect();
        format!("{} {}", dex().natures[self.nature as usize].name, s.join(" / "))
    }
}

/// Champions' stat formula: HP = base + SP + 75, others (base + SP + 20) x nature, rounded down.
#[inline]
pub fn stat(base: u16, sp: u8, stat: usize, nature: u8) -> u16 {
    if stat == HP { return if base == 1 { 1 } else { base + sp as u16 + 75 }; }
    let n = &dex().natures[nature as usize];
    let v = base as u32 + sp as u32 + 20;
    (if n.plus == n.minus { v } else if n.plus == stat { v * 110 / 100 } else if n.minus == stat { v * 90 / 100 } else { v }) as u16
}
pub fn stats(base: &[u16; 6], s: &Spread) -> [u16; 6] { std::array::from_fn(|i| stat(base[i], s.sp[i], i, s.nature)) }

#[derive(Clone, PartialEq, Debug)]
pub struct Set {
    pub species: u16, pub item: Option<u16>, pub ability: String, pub moves: Vec<u16>, pub spread: Spread,
    /// the paste showed stat points (open team sheets show only the nature)
    pub has_sp: bool,
}
impl Set {
    pub fn ab(&self) -> Ab { Ab::from_id(&self.ability) }
    pub fn it(&self) -> It { self.item.map_or(It::None, |i| dex().items[i as usize].kind) }
    pub fn item_id(&self) -> &str { self.item.map_or("", |i| dex().items[i as usize].id.as_str()) }
    pub fn mega(&self) -> Option<u16> { dex().species[self.species as usize].megas.get(self.item_id()).copied() }
    pub fn name(&self) -> &str { &dex().species[self.species as usize].name }
    pub fn paste(&self) -> String {
        let d = dex();
        let mut s = self.name().to_string();
        if let Some(i) = self.item { s += &format!(" @ {}", d.items[i as usize].name); }
        s += &format!("\nAbility: {}\nLevel: 50\n", d.ability_names.get(&self.ability).map_or(self.ability.as_str(), |x| x));
        let ev: Vec<String> = (0..6).filter(|&i| self.spread.sp[i] > 0).map(|i| format!("{} {}", self.spread.sp[i], STAT_NAMES[i])).collect();
        if !ev.is_empty() { s += &format!("EVs: {}\n", ev.join(" / ")); }
        s += &format!("{} Nature\n", d.natures[self.spread.nature as usize].name);
        for &m in &self.moves { s += &format!("- {}\n", d.moves[m as usize].name); }
        s
    }
}
#[derive(Clone, Debug)]
pub struct Team { pub name: String, pub sets: Vec<Set> }
impl Team {
    pub fn paste(&self) -> String {
        format!("=== [{}] {} ===\n\n{}\n", dex().format, self.name, self.sets.iter().map(|s| s.paste()).collect::<Vec<_>>().join("\n"))
    }
}

/// A team in Showdown's packed format, as `|showteam|` has it. `None` when the format doesn't have something on it.
pub fn parse_packed(s: &str) -> Option<Vec<Set>> { let d = dex(); s.split(']').map(|x| { let f: Vec<&str> = x.split('|').collect(); let name = if f[1].is_empty() { f[0] } else { f[1] }; let species = d.species(name)?; let mut sp = [0u8; 6]; for (i, v) in f[6].split(',').enumerate().take(6) { sp[i] = v.parse().unwrap_or(0); }
    
        Some(Set { species, item: if f[2].is_empty() { None } else { Some(d.item(f[2])?) }, ability: to_id(f[3]), moves: f[4].split(',').map(|m| d.mv(m)).collect::<Option<_>>()?, spread: Spread { sp, nature: d.nature(f[5])? }, has_sp: true }) }).collect() }

/// One set from a paste block. `Err` names what the format doesn't have.
pub fn parse_set(block: &str) -> Result<Set, String> {
    let d = dex();
    let mut lines = block.lines().map(str::trim).filter(|l| !l.is_empty());
    let head = lines.next().ok_or("empty set")?;
    let (who, item) = head.split_once(" @ ").map_or((head, None), |(a, b)| (a, Some(b)));
    // "Nickname (Species) (M)"
    let mut who = who.trim();
    for g in ["(M)", "(F)"] { who = who.strip_suffix(g).unwrap_or(who).trim(); }
    if who.ends_with(')') { if let Some(p) = who.rfind('(') { who = &who[p + 1..who.len() - 1]; } }
    let species = d.species(who).ok_or_else(|| format!("unknown Pokémon {who}"))?;
    let item = match item { Some(i) => Some(d.item(i).ok_or_else(|| format!("unknown item {i}"))?), None => None };
    let mut set = Set { species, item, ability: d.species[species as usize].abilities[0].0.clone(), moves: vec![],
        spread: Spread { sp: [0; 6], nature: d.nature("serious").unwrap() }, has_sp: false };
    for l in lines {
        if let Some(a) = l.strip_prefix("Ability:") { set.ability = to_id(a); }
        else if let Some(e) = l.strip_prefix("EVs:") {
            for part in e.split('/') {
                let mut w = part.split_whitespace();
                if let (Some(n), Some(st)) = (w.next(), w.next()) {
                    let i = STAT_NAMES.iter().position(|x| x.eq_ignore_ascii_case(st)).ok_or_else(|| format!("bad EVs line: {l}"))?;
                    set.spread.sp[i] = n.parse::<u8>().map_err(|_| format!("bad EVs line: {l}"))?;
                }
            }
            set.has_sp = set.spread.total() > 0;
        } else if let Some(n) = l.strip_suffix("Nature") { set.spread.nature = d.nature(n).ok_or_else(|| format!("unknown nature {n}"))?; }
        else if let Some(m) = l.strip_prefix('-') { set.moves.push(d.mv(m).ok_or_else(|| format!("unknown move {m}"))?); }
    }
    Ok(set)
}

/// Every team of a paste file: Showdown backups ("=== name ===" headers), or one team with no header. Teams with a set the
/// format doesn't have are skipped and reported in the second value.
pub fn parse_teams(text: &str, name: &str) -> (Vec<Team>, Vec<String>) {
    let (mut teams, mut errors) = (vec![], vec![]);
    let mut chunks: Vec<(String, String)> = vec![];
    for l in text.lines() {
        if let Some(h) = l.trim().strip_prefix("===") {
            let h = h.trim().trim_end_matches('=').trim();
            chunks.push((h.split_once(']').map_or(h, |x| x.1).trim().to_string(), String::new()));
        } else {
            if chunks.is_empty() { chunks.push((name.to_string(), String::new())); }
            let c = &mut chunks.last_mut().unwrap().1;
            c.push_str(l.trim()); c.push('\n');
        }
    }
    for (n, body) in chunks {
        let sets: Result<Vec<Set>, String> = body.split("\n\n").map(str::trim).filter(|b| b.contains("\n-")).map(parse_set).collect();
        match sets { Ok(s) if s.is_empty() => {}, Ok(sets) => teams.push(Team { name: n, sets }), Err(e) => errors.push(format!("{n}: {e}")) }
    }
    (teams, errors)
}
