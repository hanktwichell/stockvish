//! Guesses of what the foe hides: sets as the generator deals them, kept to those that agree with all it has shown.
use crate::{deal, mix, world::*};
use pikapro::*;
use pikapro_data::{gen9::{abilities as ab, items as it}, *};
use pikapro_teams::random_battle::RandomSet;
use pikapro_view::*;
use std::collections::HashMap;
use std::sync::OnceLock;

/// Many dealt teams, and their sets by base species and level (a level tells most formes apart).
pub struct Pool { pub teams: Vec<Vec<RandomSet>>, /// A number for each set, the same for equal ones.
    pub class: Vec<Vec<u32>>, /// Of each number, what it means for the rest of its team.
    pub kin: Vec<Kin>, by: HashMap<(SpeciesId, u8), Vec<(u32, u8)>>, base: HashMap<SpeciesId, Vec<(u32, u8)>> }
pub fn base(s: SpeciesId) -> SpeciesId { Format::gen9_random_battle().dex.species(s).base_species }
pub fn pool() -> &'static Pool {
    static P: OnceLock<Pool> = OnceLock::new();
    P.get_or_init(|| {
        let n: usize = std::env::var("DITTO_POOL").ok().and_then(|x| x.parse().ok()).unwrap_or(40000);
        let teams = kept(n); let (mut by, mut all) = (HashMap::new(), HashMap::new());
        for (i, t) in teams.iter().enumerate() { for (j, s) in t.iter().enumerate() { let b = base(s.species); by.entry((b, s.level)).or_insert_with(Vec::new).push((i as u32, j as u8)); all.entry(b).or_insert_with(Vec::new).push((i as u32, j as u8)) } }
        let mut seen: HashMap<(SpeciesId, Vec<MoveId>, Option<ItemId>, AbilityId, Type, u8), u32> = HashMap::new();
        let class = teams.iter().map(|t| t.iter().map(|s| { let mut m: Vec<MoveId> = s.moves.iter().copied().collect(); m.sort(); let n = seen.len() as u32; *seen.entry((s.species, m, s.item, s.ability, s.tera_type, s.level)).or_insert(n) }).collect()).collect();
        let class: Vec<Vec<u32>> = class; let mut kin = vec![Kin::default(); seen.len()]; let mut done = vec![false; seen.len()]; for (t, c) in teams.iter().zip(&class) { for (s, c) in t.iter().zip(c) { let c = *c as usize; if !done[c] { done[c] = true; kin[c] = self::kin(s) } } }
        Pool { teams, class, kin, by, base: all }
    })
}
fn dealt(i: usize) -> Vec<RandomSet> { deal(mix(0x5EED_0000_0000 ^ i as u64)) }
/// The pool's teams from the file a run before left beside the program, else dealt (some seconds) and left there: an engine that takes over in the
/// middle of a game has no time for it. A file that does not hold what this program deals is not used.
fn kept(n: usize) -> Vec<Vec<RandomSet>> {
    let file = std::env::current_exe().ok().and_then(|p| Some(p.parent()?.join(format!("pool-{n}.bin"))));
    if let Some(t) = file.as_ref().and_then(|f| std::fs::read(f).ok()).and_then(|b| unpack(&b)) && t.len() == n && (0..n).step_by(n / 50 + 1).all(|i| t[i] == dealt(i)) { return t }
    let t: Vec<_> = (0..n).map(dealt).collect();
    // written under another name first, as several programs may start at once
    if let Some(f) = file { let w = f.with_extension(format!("{}", std::process::id())); if std::fs::write(&w, pack(&t)).is_err() || std::fs::rename(&w, &f).is_err() { let _ = std::fs::remove_file(&w); } }
    t
}
const PART: usize = 38;
fn pack(t: &[Vec<RandomSet>]) -> Vec<u8> {
    let mut roles: Vec<&str> = vec![]; let mut o = vec![];
    for t in t { o.push(t.len() as u8); for s in t {
        let r = roles.iter().position(|r| *r == s.role).unwrap_or_else(|| { roles.push(s.role); roles.len() - 1 }); let at = o.len(); let mut m = [u16::MAX; 4]; for (a, b) in m.iter_mut().zip(&s.moves) { *a = b.0 }
        for x in [s.species.0, s.species_id.0, s.name.0, s.ability.0, s.item.map_or(u16::MAX, |x| x.0), m[0], m[1], m[2], m[3]] { o.extend(x.to_le_bytes()) }
        o.extend([s.gender as u8, s.shiny as u8, s.level, s.tera_type as u8, r as u8]); for x in [&s.evs, &s.ivs] { for j in STATS { o.push(x[j]) } } o.resize(at + PART, 0);
    } }
    let h = roles.join("\n"); [&(h.len() as u32).to_le_bytes()[..], h.as_bytes(), &o].concat()
}
const STATS: [Stat; 6] = [Stat::Hp, Stat::Atk, Stat::Def, Stat::SpA, Stat::SpD, Stat::Spe];
fn unpack(b: &[u8]) -> Option<Vec<Vec<RandomSet>>> {
    let h = u32::from_le_bytes(b.get(..4)?.try_into().ok()?) as usize; let roles: Vec<&'static str> = std::str::from_utf8(b.get(4..4 + h)?).ok()?.split('\n').map(|r| &*r.to_string().leak()).collect(); let mut b = &b[4 + h..]; let mut out = vec![];
    while let Some((&k, rest)) = b.split_first() {
        b = rest; let mut t = vec![];
        for _ in 0..k {
            let s = b.get(..PART)?; b = &b[PART..]; let g = |i: usize| u16::from_le_bytes([s[2 * i], s[2 * i + 1]]); let e = &s[18..]; let st = |at: usize| { let mut x = Stats::default(); for (i, j) in STATS.into_iter().enumerate() { x[j] = e[at + i] } x };
            t.push(RandomSet { species: SpeciesId(g(0)), species_id: SpeciesId(g(1)), name: SpeciesId(g(2)), ability: AbilityId(g(3)), item: Some(g(4)).filter(|x| *x != u16::MAX).map(ItemId), moves: (5..9).map(g).filter(|x| *x != u16::MAX).map(MoveId).collect(),
                gender: [Gender::Male, Gender::Female, Gender::Genderless].into_iter().find(|x| *x as u8 == e[0])?, shiny: e[1] == 1, level: e[2], tera_type: Type::TERA.into_iter().find(|x| *x as u8 == e[3])?, role: roles.get(e[4] as usize)?, evs: st(5), ivs: st(11) });
        }
        out.push(t);
    }
    Some(out)
}
#[cfg(test)] mod tests { use super::*; #[test] fn formes_are_told_apart() { use pikapro_data::gen9::species as sp;
        for (a, b) in [(sp::DUGTRIO, sp::DUGTRIO_ALOLA), (sp::DIALGA, sp::DIALGA_ORIGIN), (sp::THUNDURUS, sp::THUNDURUS_THERIAN), (sp::MEOWSTIC, sp::MEOWSTIC_F), (sp::OGERPON_WELLSPRING, sp::OGERPON_CORNERSTONE), (sp::TAUROS, sp::TAUROS_PALDEA_COMBAT)] { assert!(unlike(a, b) > 0 && unlike(a, a) == 0) }
        assert_eq!(unlike(sp::GRENINJA_BOND, sp::GRENINJA), 0); assert_eq!(unlike(sp::ZARUDE_DADA, sp::ZARUDE), 0); assert!(unlike(sp::OGERPON_WELLSPRING, sp::OGERPON_WELLSPRING_TERA) < unlike(sp::OGERPON_CORNERSTONE, sp::OGERPON_WELLSPRING_TERA)) }
    #[test] fn teams_come_back_as_they_were() { let t: Vec<_> = (0..3000).map(dealt).collect(); assert!(unpack(&pack(&t)).unwrap() == t); assert!(unpack(&pack(&t)[..70000]).is_none()) } }
/// How far a dealt forme is from the one the log shows: types first (a Terastallized Ogerpon keeps its mask's), then stats, then abilities. Greninja's Battle Bond forme shows as plain Greninja.
fn unlike(s: SpeciesId, shown: SpeciesId) -> u32 {
    let s = pikapro_protocol::details_species(s); if s == shown { return 0 } let d = Format::gen9_random_battle().dex; let (x, y) = (d.species(s), d.species(shown));
    (x.types != y.types) as u32 * 4 + (x.base_stats != y.base_stats) as u32 * 2 + (x.abilities != y.abilities) as u32
}
/// How well a set agrees with what was shown: 0 is in full, each fact against it counts one or more.
pub fn against(s: &RandomSet, m: &MonView, not: u8) -> u32 {
    let mut n = 0; for u in m.moves.iter() { if !s.moves.contains(&u.id) { n += 4 } }
    if let Some(i) = m.own_item.of(m.item) { if s.item != Some(i) { n += 3 } } else if m.item == ItemState::NoItem && s.item.is_some() { n += 3 }
    if let Some(a) = m.base_ability.known() { if s.ability != a { n += 2 } } if let Some(t) = m.tera_type { if s.tera_type != t { n += 2 } }
    if m.own_item == OwnItem::Held && m.item == ItemState::Unknown { let no = |b: u8, l: &[ItemId]| not & b != 0 && s.item.is_some_and(|i| l.contains(&i));
        if no(NOT_BOOTS, &[it::HEAVY_DUTY_BOOTS]) || no(NOT_LEFTOVERS, &[it::LEFTOVERS]) || no(NOT_CHOICE, &[it::CHOICE_BAND, it::CHOICE_SCARF, it::CHOICE_SPECS]) || no(NOT_ORB, &[it::LIFE_ORB]) && !matches!(s.ability, ab::SHEER_FORCE | ab::MAGIC_GUARD) { n += 1 } }
    n
}
/// One guess for each Pokémon the foe has shown: all sets that agree best, as places in the pool.
pub struct Guess { pub rows: Vec<Vec<(u32, u8)>>, /// Running sums of their odds, where the foe's choices said something of them.
    odds: Vec<Vec<f32>>, /// What those shown leave room for, by the generator's rules for a whole team (`mates`).
    room: Option<Room>, shown: Vec<SpeciesId>, side: SideId, size: usize }
impl Guess {
    pub fn new(k: &Known) -> Guess { Guess::of(k, k.me.foe()) }
    pub fn of(k: &Known, s: SideId) -> Guess {
        let p = pool(); let side = k.log.side(s); let f = s.index();
        let rows: Vec<Vec<(u32, u8)>> = side.mons.iter().enumerate().map(|(i, m)| {
            let b = base(m.details_species); let all = p.by.get(&(b, m.level)).or_else(|| p.base.get(&b)).expect("a species of the format");
            let mut far: Vec<(SpeciesId, u32)> = vec![];
            // formes dealt at one level share a list: only those like the one shown (looks do not matter)
            for x in all { let y = p.teams[x.0 as usize][x.1 as usize].species; if !far.iter().any(|z| z.0 == y) { far.push((y, unlike(y, m.details_species))) } } let near = far.iter().map(|x| x.1).min().unwrap();
            let all: Vec<(u32, u8)> = all.iter().copied().filter(|x| { let y = p.teams[x.0 as usize][x.1 as usize].species; far.iter().any(|z| z.0 == y && z.1 == near) }).collect();
            let s: Vec<u32> = all.iter().map(|x| against(&p.teams[x.0 as usize][x.1 as usize], m, k.not[f][i & 7])).collect(); let best = *s.iter().min().unwrap();
            all.iter().zip(&s).filter(|x| *x.1 == best).map(|x| *x.0).collect()
        }).collect();
        // the rules for a whole team: what its mates have shown, and that who came first leads
        let said: Vec<u16> = side.mons.iter().map(|m| gives(&m.moves.iter().map(|u| u.id).collect::<Vec<_>>(), None).0).collect();
        let rule = |i: usize, x: &(u32, u8)| -> f32 { if !k.read.mates { return 0.0 } let mut r = Room::default(); for (j, h) in said.iter().enumerate() { if j != i { r.add_gives(*h) } }
            (if (x.1 == 0) == (i == 0) { 0.0 } else { LEAD }) + if r.clash(&p.kin[p.class[x.0 as usize][x.1 as usize] as usize]) { CLASH } else { 0.0 } };
        // the odds, those of a set never looked at being the lowest of the others
        let odds = rows.iter().enumerate().map(|(i, r)| {
            if s == k.me { return vec![] } let l: Vec<Option<f32>> = r.iter().map(|x| k.read.odds.get(&(i as u8, p.class[x.0 as usize][x.1 as usize])).copied()).collect();
            let known = || l.iter().flatten().copied(); let (lo, hi) = (known().fold(f32::MAX, f32::min), known().fold(f32::MIN, f32::max)); if hi <= lo && !k.read.mates { return vec![] } let (lo, hi) = if hi <= lo { (0.0, 0.0) } else { (lo, hi) };
            let mut n = 0.0; l.iter().zip(r).map(|(x, y)| { n += (x.unwrap_or(lo) - hi + rule(i, y)).exp(); n }).collect()
        }).collect();
        let room = k.read.mates.then(|| { let mut r = Room::default(); for (i, h) in said.iter().enumerate() { if let Some(x) = rows[i].first() { r.add_kind(&p.kin[p.class[x.0 as usize][x.1 as usize] as usize]) } r.add_gives(*h) } r });
        Guess { odds, room, rows, shown: side.mons.iter().map(|m| base(m.details_species)).collect(), side: s, size: if side.team_size > 0 { side.team_size as usize } else { 6 } }
    }
    /// How many sets each Pokémon shown may still have.
    pub fn left(&self) -> Vec<usize> { self.rows.iter().map(|r| r.len()).collect() }
    pub fn draw(&self, k: &Known, r: &mut BattleRng) -> Vec<RandomSet> {
        let p = pool(); let mut out: Vec<RandomSet> = self.rows.iter().enumerate().map(|(i, c)| {
            let x = if let Some(&n) = self.odds[i].last() { let u = r.random(1 << 24) as f32 / (1 << 24) as f32 * n; c[self.odds[i].partition_point(|x| *x <= u).min(c.len() - 1)] } else { c[r.random(c.len() as u32) as usize] }; let mut s = p.teams[x.0 as usize][x.1 as usize].clone();
            // what was seen and no dealt set has: put it in
            let m = &k.log.side(self.side).mons[i]; for u in m.moves.iter() { if !s.moves.contains(&u.id) { let j = s.moves.iter().position(|v| m.revealed(*v).is_none()); match j { Some(j) => s.moves[j] = u.id, None if s.moves.len() < 4 => s.moves.push(u.id), _ => {} } } }
            s
        }).collect();
        // the rest from one dealt team, then others
        let mut had = self.shown.clone(); let mut tries = 0;
        let mut room = self.room.clone();
        while out.len() < self.size && tries < 200 && let Some(m) = &mut room { tries += 1; let i = r.random(p.teams.len() as u32) as usize;
            for (j, s) in p.teams[i].iter().enumerate().skip(1) { let b = base(s.species); let mut c = p.class[i][j]; if out.len() >= self.size || had.contains(&b) || !m.takes(&p.kin[c as usize]) { continue }
                // a species that fits is dealt other moves, where those would not do
                let mut s = s; for _ in 0..8 { if !m.clash(&p.kin[c as usize]) { break } let l = &p.by[&(b, s.level)]; let x = l[r.random(l.len() as u32) as usize]; c = p.class[x.0 as usize][x.1 as usize]; s = &p.teams[x.0 as usize][x.1 as usize] }
                had.push(b); m.add(&p.kin[c as usize]); out.push(s.clone()) } }
        tries = 0; while out.len() < self.size && tries < 200 { tries += 1; let t = &p.teams[r.random(p.teams.len() as u32) as usize]; for s in t { let b = base(s.species); if out.len() < self.size && !had.contains(&b) { had.push(b); out.push(s.clone()) } } }
        out
    }
}

// What the generator does to a team as a whole (`randomTeam`, `cullMovePool`): at most two of a type, three weak to one, one doubly so; one Stealth
// Rock, one remover and so on, those dealt later doing without.
/// The weight (its logarithm) of a set dealt to a lead, for one that is none, and the other way round; and of one that would hardly be dealt beside what its mates have shown.
const LEAD: f32 = -1.386; const CLASH: f32 = -2.303;
const ROCK: u16 = 1; const WEB: u16 = 2; const SPIN: u16 = 4; const TOXIC: u16 = 8; const BELL: u16 = 16; const VEIL: u16 = 32; const BLAST: u16 = 64; const SPIKES: u16 = 128;
/// What of a set matters to the rest of its team. `has`: what it gives the team; `needs`: what it would not have been dealt after another that has it.
#[derive(Clone, Copy, Default, Debug)]
pub struct Kin { types: u32, weak: u32, twice: u32, dry: bool, top: bool, pub has: u16, pub needs: u16 }
/// What these moves (and ability) mean for the others: (`has`, `needs`).
pub fn gives(m: &[MoveId], a: Option<AbilityId>) -> (u16, u16) {
    use pikapro_data::gen9::moves as mv; let h = |x: MoveId| m.contains(&x); let b = |x: bool, y: u16| if x { y } else { 0 };
    let needs = b(h(mv::STEALTH_ROCK), ROCK) | b(h(mv::STICKY_WEB), WEB) | b(h(mv::DEFOG) || h(mv::RAPID_SPIN), SPIN) | b(h(mv::TOXIC_SPIKES), TOXIC) | b(h(mv::HEAL_BELL), BELL) | b(h(mv::AURORA_VEIL), VEIL) | b(h(mv::SPIKES), SPIKES);
    (needs | b(h(mv::STONE_AXE), ROCK) | b(h(mv::MORTAL_SPIN), SPIN) | b(a == Some(ab::TOXIC_DEBRIS), TOXIC) | b(h(mv::REFLECT) && h(mv::LIGHT_SCREEN), VEIL) | b(h(mv::CEASELESS_EDGE), SPIKES), needs)
}
pub fn kin(s: &RandomSet) -> Kin {
    use pikapro_data::gen9::{moves as mv, species as sp}; let dex = &Format::gen9_random_battle().dex; let t = dex.species(s.species_id).types; let t: Vec<Type> = [Some(t.primary), t.secondary].into_iter().flatten().collect(); let mut k = Kin::default();
    for (i, a) in Type::TERA.into_iter().enumerate().filter(|x| x.1 != Type::Stellar) {
        let e: i8 = t.iter().map(|x| match a.against(*x) { Effectiveness::Exp(n) => n, Effectiveness::Immune => 0 }).sum(); if t.contains(&a) { k.types |= 1 << i }
        if e > 0 || a == Type::Fire && e == 0 && matches!(s.ability, ab::DRY_SKIN | ab::FLUFFY) { k.weak |= 1 << i } if e > 1 { k.twice |= 1 << i }
        if a == Type::Ice { k.dry = e > 0 || e > -2 && t.contains(&Type::Water) }
    }
    k.top = s.level == 100; (k.has, k.needs) = gives(&s.moves, Some(s.ability));
    if s.role == "Tera Blast user" || [sp::OGERPON, sp::OGERPON_HEARTHFLAME, sp::TERAPAGOS].contains(&s.species_id) { k.has |= BLAST; k.needs |= BLAST } k
}
/// What a team so far leaves room for.
#[derive(Clone, Default)]
pub struct Room { types: [u8; 20], weak: [u8; 20], twice: u32, dry: u8, top: bool, has: u16, spikes: u8 }
impl Room {
    pub fn add(&mut self, k: &Kin) { self.add_kind(k); self.add_gives(k.has) }
    /// What its species alone says.
    pub fn add_kind(&mut self, k: &Kin) { for i in 0..20 { self.types[i] += (k.types >> i & 1) as u8; self.weak[i] += (k.weak >> i & 1) as u8 } self.twice |= k.twice; self.dry += k.dry as u8; self.top |= k.top }
    pub fn add_gives(&mut self, has: u16) { self.spikes += (has & SPIKES != 0) as u8; self.has |= has & !SPIKES; if self.spikes >= 2 { self.has |= SPIKES } }
    pub fn takes(&self, k: &Kin) -> bool { self.twice & k.twice == 0 && !(self.top && k.top) && (!k.dry || self.dry < 4) && (0..20).all(|i| (k.types >> i & 1 == 0 || self.types[i] < 2) && (k.weak >> i & 1 == 0 || self.weak[i] < 3)) }
    /// A set that would not have been dealt beside these, or only before them.
    pub fn clash(&self, k: &Kin) -> bool { self.has & k.needs != 0 }
}
