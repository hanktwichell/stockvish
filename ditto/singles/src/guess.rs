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
    pub class: Vec<Vec<u32>>, by: HashMap<(SpeciesId, u8), Vec<(u32, u8)>>, base: HashMap<SpeciesId, Vec<(u32, u8)>> }
pub fn base(s: SpeciesId) -> SpeciesId { Format::gen9_random_battle().dex.species(s).base_species }
pub fn pool() -> &'static Pool {
    static P: OnceLock<Pool> = OnceLock::new();
    P.get_or_init(|| {
        let n: usize = std::env::var("DITTO_POOL").ok().and_then(|x| x.parse().ok()).unwrap_or(40000);
        let teams: Vec<Vec<RandomSet>> = (0..n as u64).map(|i| deal(mix(0x5EED_0000_0000 ^ i))).collect(); let (mut by, mut all) = (HashMap::new(), HashMap::new());
        for (i, t) in teams.iter().enumerate() { for (j, s) in t.iter().enumerate() { let b = base(s.species); by.entry((b, s.level)).or_insert_with(Vec::new).push((i as u32, j as u8)); all.entry(b).or_insert_with(Vec::new).push((i as u32, j as u8)) } }
        let mut seen: HashMap<(SpeciesId, Vec<MoveId>, Option<ItemId>, AbilityId, Type, u8), u32> = HashMap::new();
        let class = teams.iter().map(|t| t.iter().map(|s| { let mut m: Vec<MoveId> = s.moves.iter().copied().collect(); m.sort(); let n = seen.len() as u32; *seen.entry((s.species, m, s.item, s.ability, s.tera_type, s.level)).or_insert(n) }).collect()).collect();
        Pool { teams, class, by, base: all }
    })
}
/// How well a set agrees with what was shown: 0 is in full, each fact against it counts one or more.
fn against(s: &RandomSet, m: &MonView, not: u8) -> u32 {
    let mut n = 0; for u in m.moves.iter() { if !s.moves.contains(&u.id) { n += 4 } }
    if let Some(i) = m.own_item.of(m.item) { if s.item != Some(i) { n += 3 } } else if m.item == ItemState::NoItem && s.item.is_some() { n += 3 }
    if let Some(a) = m.base_ability.known() { if s.ability != a { n += 2 } } if let Some(t) = m.tera_type { if s.tera_type != t { n += 2 } }
    if m.own_item == OwnItem::Held && m.item == ItemState::Unknown { let no = |b: u8, l: &[ItemId]| not & b != 0 && s.item.is_some_and(|i| l.contains(&i));
        if no(NOT_BOOTS, &[it::HEAVY_DUTY_BOOTS]) || no(NOT_LEFTOVERS, &[it::LEFTOVERS]) || no(NOT_CHOICE, &[it::CHOICE_BAND, it::CHOICE_SCARF, it::CHOICE_SPECS]) || no(NOT_ORB, &[it::LIFE_ORB]) && !matches!(s.ability, ab::SHEER_FORCE | ab::MAGIC_GUARD) { n += 1 } }
    n
}
/// One guess for each Pokémon the foe has shown: all sets that agree best, as places in the pool.
pub struct Guess { pub rows: Vec<Vec<(u32, u8)>>, /// Running sums of their odds, where the foe's choices said something of them.
    odds: Vec<Vec<f32>>, shown: Vec<SpeciesId>, side: SideId, size: usize }
impl Guess {
    pub fn new(k: &Known) -> Guess { Guess::of(k, k.me.foe()) }
    pub fn of(k: &Known, s: SideId) -> Guess {
        let p = pool(); let side = k.log.side(s); let f = s.index();
        let rows: Vec<Vec<(u32, u8)>> = side.mons.iter().enumerate().map(|(i, m)| {
            let b = base(m.details_species); let all = p.by.get(&(b, m.level)).or_else(|| p.base.get(&b)).expect("a species of the format");
            let s: Vec<u32> = all.iter().map(|x| against(&p.teams[x.0 as usize][x.1 as usize], m, k.not[f][i & 7])).collect(); let best = *s.iter().min().unwrap();
            all.iter().zip(&s).filter(|x| *x.1 == best).map(|x| *x.0).collect()
        }).collect();
        // the odds, those of a set never looked at being the lowest of the others
        let odds = rows.iter().enumerate().map(|(i, r)| {
            if s == k.me { return vec![] } let l: Vec<Option<f32>> = r.iter().map(|x| k.read.odds.get(&(i as u8, p.class[x.0 as usize][x.1 as usize])).copied()).collect();
            let known = || l.iter().flatten().copied(); let (lo, hi) = (known().fold(f32::MAX, f32::min), known().fold(f32::MIN, f32::max)); if hi <= lo { return vec![] }
            let mut n = 0.0; l.iter().map(|x| { n += (x.unwrap_or(lo) - hi).exp(); n }).collect()
        }).collect();
        Guess { odds, rows, shown: side.mons.iter().map(|m| base(m.details_species)).collect(), side: s, size: if side.team_size > 0 { side.team_size as usize } else { 6 } }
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
        while out.len() < self.size && tries < 200 { tries += 1; let t = &p.teams[r.random(p.teams.len() as u32) as usize]; for s in t { let b = base(s.species); if out.len() < self.size && !had.contains(&b) { had.push(b); out.push(s.clone()) } } }
        out
    }
}
