//! A doubles battle for spread work: four Pokémon a side, positions 0-1 (side 0) and 2-3 (side 1).
//!
//! Dice are keyed by event (turn, who, whom, what is rolled), not drawn from a stream. Two games that differ only in
//! one stat point therefore roll the same dice until that point changes something, and their difference measures the point
//! rather than the luck.
use crate::dex::*;
use crate::team::{stats, Set};

pub const NONE: u8 = 255;
#[inline] pub fn side(p: usize) -> usize { p >> 1 }
#[inline] pub fn ally(p: usize) -> usize { p ^ 1 }
#[inline] pub fn foes(p: usize) -> [usize; 2] { let s = (1 - side(p)) * 2; [s, s + 1] }

pub const BRN: u8 = 1; pub const PAR: u8 = 2; pub const SLP: u8 = 3; pub const FRZ: u8 = 4; pub const PSN: u8 = 5; pub const TOX: u8 = 6;
#[derive(Clone, Copy, PartialEq, Eq, Debug)] #[repr(u8)] pub enum Weather { None, Sun, Rain, Sand, Snow }
#[derive(Clone, Copy, PartialEq, Eq, Debug)] #[repr(u8)] pub enum Terrain { None, Electric, Grassy, Misty, Psychic }

#[derive(Clone, Copy, Debug)]
pub enum Dice { Keyed(u64), Fixed(f64) }
#[derive(Clone, Copy)] #[repr(u8)]
pub enum K { Tie, Crit, Dmg, Acc, Sec, Hits, Para, SleepT, Thaw, Conf, ConfT, Stall, Target, Pick, Trap, Abil, Dire, Misc }

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Act { Pass, Move { slot: u8, target: u8, mega: bool }, Switch(u8) }
pub const STRUGGLE: u8 = 4;

/// What leaves with the Pokémon when it switches out
#[derive(Clone, Copy, Debug)]
pub struct Vol {
    pub boosts: [i8; 7], pub types: [u8; 2], pub ab: Ab, pub acts: u8, pub fresh: bool, pub protect: Fx, pub stall: u16, pub stall_turn: u8, pub flinch: bool,
    pub lock: u8, pub encore: (u8, u8), pub disable: (u8, u8), pub taunt: u8, pub sub: u16, pub conf: u8, pub seed: u8, pub yawn: u8, pub perish: u8,
    pub trap: (u8, u8), pub charging: (u8, u8), pub hidden: bool, pub recharge: bool, pub help: u8, pub follow: Fx, pub dbond: bool, pub imprison: bool,
    pub throat: u8, pub healblock: u8, pub roost: bool, pub hits_taken: u8, pub last: u8, pub failed: bool, pub failed_now: bool, pub hurt: u16, pub hurt_by: (u8, bool, u16),
    pub flash: bool, pub unburden: bool, pub commanding: bool, pub commanded: bool, pub glaive: bool, pub charge: bool, pub rampage: (u8, u8), pub slow: u8,
    pub protean: bool, pub curse: bool, pub aswitch: (u8, u8), pub trapped: bool, pub salt: bool, pub endure: bool,
    /// allies that had fainted as it came in, for Supreme Overlord
    pub fallen: u8,
}
const FRESH: Vol = Vol {
    boosts: [0; 7], types: [NOTYPE; 2], ab: Ab::None, acts: 0, fresh: true, protect: Fx::None, stall: 1, stall_turn: 0, flinch: false, lock: NONE, encore: (0, 0),
    disable: (0, 0), taunt: 0, sub: 0, conf: 0, seed: NONE, yawn: 0, perish: 0, trap: (0, 0), charging: (NONE, 0), hidden: false, recharge: false, help: 0, follow: Fx::None,
    dbond: false, imprison: false, throat: 0, healblock: 0, roost: false, hits_taken: 0, last: NONE, failed: false, failed_now: false, hurt: 0, hurt_by: (NONE, false, 0), flash: false,
    unburden: false, commanding: false, commanded: false, glaive: false, charge: false, rampage: (NONE, 0), slow: 0, protean: false, curse: false, aswitch: (1, 0),
    trapped: false, salt: false, endure: false, fallen: 0,
};
#[derive(Clone, Copy, Debug)]
pub struct Mon {
    pub sp: u16, pub stats: [u16; 6], pub hp: u16, pub item: It, pub item_ix: u16, pub base_ab: Ab, pub moves: [u16; 4], pub nm: u8, pub status: u8, pub ctr: u8, pub mega: u16,
    pub mega_stats: [u16; 6], pub mega_ab: Ab, pub busted: bool, pub v: Vol,
}
impl Mon {
    pub fn new(s: &Set) -> Mon {
        let d = dex();
        let sp = &d.species[s.species as usize];
        let mut moves = [0; 4];
        for (i, &m) in s.moves.iter().take(4).enumerate() { moves[i] = m; }
        let st = stats(&sp.stats, &s.spread);
        let mega = s.mega();
        // the forme an ability turns it into, if any: its stats sit where a Mega's would
        let other = mega.or_else(|| match sp.id.as_str() { "palafin" => d.species("palafinhero"), "aegislash" => d.species("aegislashblade"), _ => None });
        let mut m = Mon {
            sp: s.species, stats: st, hp: st[0], item: s.it(), item_ix: s.item.unwrap_or(u16::MAX), base_ab: s.ab(), moves, nm: s.moves.len().min(4) as u8, status: 0, ctr: 0,
            mega: mega.unwrap_or(u16::MAX), mega_stats: other.map_or(st, |x| { let mut t = stats(&d.species[x as usize].stats, &s.spread); t[0] = st[0]; t }),
            mega_ab: mega.map_or(Ab::None, |x| d.species[x as usize].abilities[0].1), busted: false, v: FRESH,
        };
        m.reset();
        m
    }
    pub fn fresh(&mut self) { self.reset(); }
    fn reset(&mut self) { self.v = FRESH; self.v.types = dex().species[self.sp as usize].types; self.v.ab = self.base_ab; }
    #[inline] pub fn alive(&self) -> bool { self.hp > 0 }
    #[inline] pub fn has_type(&self, t: u8) -> bool { self.v.types[0] == t || self.v.types[1] == t }
    #[inline] pub fn ab(&self) -> Ab { self.v.ab }
}
#[derive(Clone, Copy, Debug)]
pub struct Side {
    pub mons: [Mon; 4], pub n: u8, pub act: [u8; 2], pub tailwind: u8, pub reflect: u8, pub lscreen: u8, pub veil: u8, pub wide: bool, pub quick: bool, pub fainted: u8, pub mega_used: bool,
    pub tspikes: u8, pub spikes: u8, pub rocks: bool, pub web: bool,
}
#[derive(Clone, Copy, Debug)]
pub struct Battle {
    pub sides: [Side; 2], pub weather: Weather, pub wt: u8, pub terrain: Terrain, pub tt: u8, pub tr: u8, pub turn: u8, pub dice: Dice, pub winner: u8,
    queue: [Act; 4], done: [bool; 4], flag: [bool; 4], round: bool, last_faint: u8,
    /// a switch in the middle of a turn is to be chosen: the turn goes on after it
    mid: bool,
    /// speed ties settled so far (the differential test leaves those games out)
    pub ties: u16,
}

/// Picks who comes in when a slot must be filled in the middle of or after a turn
pub trait Replacer { fn replace(&mut self, b: &Battle, p: usize) -> u8; }
/// The first healthy Pokémon on the bench
pub struct First;
impl Replacer for First { fn replace(&mut self, b: &Battle, p: usize) -> u8 { b.bench(side(p)).next().unwrap_or(NONE) } }

#[inline] fn chain(a: u32, b: u32) -> u32 { (a * b + 2048) >> 12 }
#[inline] fn modify(v: u32, m: u32) -> u32 { if m == 4096 { v } else { (v * m + 2047) >> 12 } }
#[inline] fn boosted(s: u32, b: i8) -> u32 { if b >= 0 { s * (2 + b as u32) / 2 } else { s * 2 / (2 + (-b) as u32) } }

struct Hit { mv: &'static Move, ty: u8, bp: u32, spread: bool, bond: bool, sheer: bool, mold: bool, ate: bool }

impl Battle {
    /// Both sides' picks, leads first
    pub fn new(a: &[Mon], b: &[Mon], dice: Dice) -> Battle {
        let mk = |t: &[Mon]| { let mut m = [t[0]; 4]; for i in 0..4 { if i < t.len() { m[i] = t[i]; } else { m[i].hp = 0; } }
            Side { mons: m, n: t.len().min(4) as u8, act: [0, if t.len() > 1 { 1 } else { NONE }], tailwind: 0, reflect: 0, lscreen: 0, veil: 0, wide: false, quick: false, fainted: 0, mega_used: false, tspikes: 0, spikes: 0, rocks: false, web: false } };
        Battle { sides: [mk(a), mk(b)], weather: Weather::None, wt: 0, terrain: Terrain::None, tt: 0, tr: 0, turn: 0, dice, winner: NONE, queue: [Act::Pass; 4], done: [true; 4], flag: [false; 4], mid: false, round: false, last_faint: 0, ties: 0 }
    }
    pub fn start(&mut self, r: &mut dyn Replacer) { self.entry([true; 4]); self.after_action(r); self.turn = 1; }

    #[inline] pub fn id(&self, p: usize) -> u8 { self.sides[p >> 1].act[p & 1] }
    #[inline] pub fn m(&self, p: usize) -> &Mon { let s = &self.sides[p >> 1]; &s.mons[(s.act[p & 1] & 3) as usize] }
    #[inline] pub fn mm(&mut self, p: usize) -> &mut Mon { let s = &mut self.sides[p >> 1]; &mut s.mons[(s.act[p & 1] & 3) as usize] }
    #[inline] pub fn up(&self, p: usize) -> bool { self.id(p) != NONE && self.m(p).hp > 0 }
    pub fn bench(&self, s: usize) -> impl Iterator<Item = u8> + '_ {
        (0..self.sides[s].n).filter(move |&i| self.sides[s].mons[i as usize].hp > 0 && !self.sides[s].act.contains(&i))
    }
    pub fn over(&self) -> bool { self.winner != NONE }

    #[inline] fn roll(&self, k: K, a: usize, b: usize, x: u32, n: u32) -> u32 {
        match self.dice {
            Dice::Fixed(f) => (f * n as f64) as u32,
            Dice::Keyed(seed) => {
                let who = |p: usize| ((p >> 1) * 4) as u64 + (self.id(p) & 3) as u64;
                let mut h = seed ^ ((k as u64) << 40 | (self.turn as u64) << 32 | who(a) << 24 | who(b) << 16 | x as u64).wrapping_mul(0x9E37_79B9_7F4A_7C15);
                h = (h ^ (h >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9); h = (h ^ (h >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB); h ^= h >> 31;
                (((h >> 32) * n as u64) >> 32) as u32
            }
        }
    }
    #[inline] fn chance(&self, k: K, a: usize, b: usize, x: u32, num: u32, den: u32) -> bool { self.roll(k, a, b, x, den) < num }

    /// A pilot's pick from a mixed strategy, on the game's own dice
    pub fn draw(&self, s: usize, w: &[f32]) -> usize { let mut x = self.roll(K::Pick, s * 2, s * 2, 99, 1 << 20) as f32 / (1 << 20) as f32; for (i, &v) in w.iter().enumerate() { x -= v; if x < 0.0 { return i; } } w.iter().rposition(|&v| v > 0.0).unwrap_or(0) }

    // ---- lookups

    #[inline] pub fn ab(&self, p: usize) -> Ab { if self.id(p) == NONE { Ab::None } else { self.m(p).v.ab } }
    #[inline] fn def_ab(&self, t: usize, mold: bool) -> Ab { let a = self.ab(t); if mold && dex().breakable[a as usize] { Ab::None } else { a } }
    fn on_field(&self, a: Ab) -> bool { (0..4).any(|p| self.up(p) && self.ab(p) == a) }
    pub fn weather(&self) -> Weather { if self.weather != Weather::None && self.on_field(Ab::CloudNine) { Weather::None } else { self.weather } }
    pub fn grounded(&self, p: usize) -> bool {
        let m = self.m(p);
        if m.item == It::IronBall { return true; }
        !((m.has_type(FLYING) && !m.v.roost) || matches!(m.v.ab, Ab::Levitate | Ab::Eelevate) || m.item == It::AirBalloon)
    }
    pub fn speed(&self, p: usize) -> i32 {
        let m = self.m(p);
        let mut md = 4096;
        let w = self.weather();
        match m.v.ab {
            Ab::SandRush if w == Weather::Sand => md = 8192, Ab::SwiftSwim if w == Weather::Rain => md = 8192,
            Ab::Chlorophyll if w == Weather::Sun => md = 8192, Ab::SlushRush if w == Weather::Snow => md = 8192,
            Ab::SurgeSurfer if self.terrain == Terrain::Electric => md = 8192, Ab::Unburden if m.v.unburden && m.item == It::None => md = 8192,
            Ab::SlowStart if m.v.slow > 0 => md = 2048, _ => {}
        }
        match m.item { It::ChoiceScarf => md = chain(md, 6144), It::IronBall => md = chain(md, 2048), _ => {} }
        if self.sides[p >> 1].tailwind > 0 { md = chain(md, 8192); }
        let mut s = modify(boosted(m.stats[5] as u32, m.v.boosts[4]), md);
        if m.status == PAR { s = s * 50 / 100; }
        s.min(10000) as i32
    }
    #[inline] fn aspeed(&self, p: usize) -> i32 { let s = self.speed(p); if self.tr > 0 { -s } else { s } }
    /// Active Pokémon, fastest first (Trick Room turns it round)
    fn order(&self) -> ([usize; 4], usize) {
        let mut v = [0; 4]; let mut n = 0; let mut sp = [0i32; 4];
        for p in 0..4 { if self.up(p) { sp[p] = self.aspeed(p) * 8 + self.roll(K::Tie, p, p, 1, 4) as i32; v[n] = p; n += 1; } }
        v[..n].sort_by(|&a, &b| sp[b].cmp(&sp[a]));
        (v, n)
    }
    pub fn mv(&self, p: usize, slot: u8) -> &'static Move { &dex().moves[if slot >= STRUGGLE { dex().mv("struggle").unwrap() } else { self.m(p).moves[slot as usize] } as usize] }
    pub fn priority(&self, p: usize, m: &Move) -> i32 {
        let mut pr = m.prio as i32;
        match self.ab(p) {
            Ab::Prankster if m.cat == Cat::Status => pr += 1,
            Ab::GaleWings if m.ty == FLYING && self.m(p).hp == self.m(p).stats[0] => pr += 1, _ => {}
        }
        if m.fx == Fx::GrassyGlide && self.terrain == Terrain::Grassy && self.grounded(p) { pr += 1; }
        pr
    }
    pub fn trapped(&self, p: usize) -> bool {
        let m = self.m(p);
        if m.v.commanding || m.v.commanded { return true; }
        if m.has_type(GHOST) { return false; }
        m.v.trap.0 > 0 || m.v.trapped || foes(p).iter().any(|&f| self.up(f) && self.ab(f) == Ab::ShadowTag && m.v.ab != Ab::ShadowTag)
    }
    /// A slot's usable moves, as a mask over its four; 0 means Struggle
    pub fn usable(&self, p: usize) -> u8 {
        let m = self.m(p); let d = dex();
        let only = if m.v.charging.0 != NONE { m.v.charging.0 } else if m.v.rampage.1 > 0 { m.v.rampage.0 } else { NONE };
        if only != NONE { return 1 << only; }
        let mut mask = 0;
        for i in 0..m.nm {
            let mv = &d.moves[m.moves[i as usize] as usize];
            if m.v.lock != NONE && m.v.lock != i && d.items.get(m.item_ix as usize).map_or(false, |x| x.choice) { continue; }
            if m.v.encore.0 > 0 && m.v.encore.1 != i { continue; }
            if m.v.disable.0 > 0 && m.v.disable.1 == i { continue; }
            if mv.cat == Cat::Status && (m.v.taunt > 0 || m.item == It::AssaultVest) { continue; }
            if m.v.throat > 0 && mv.has(flag::SOUND) { continue; }
            if m.v.healblock > 0 && mv.has(flag::HEAL) { continue; }
            if matches!(mv.fx, Fx::FakeOut | Fx::FirstImpression) && m.v.acts > 0 { continue; }
            if mv.has(flag::CANTUSETWICE) && m.v.last == i { continue; }
            if foes(p).iter().any(|&f| self.up(f) && self.m(f).v.imprison && self.m(f).moves[..self.m(f).nm as usize].contains(&m.moves[i as usize])) { continue; }
            mask |= 1 << i;
        }
        mask
    }
    pub fn can_mega(&self, p: usize) -> bool { !self.sides[p >> 1].mega_used && self.m(p).mega != u16::MAX && self.m(p).item == It::Stone && self.m(p).v.charging.0 == NONE && self.m(p).v.rampage.1 == 0 && !dex().species[self.m(p).sp as usize].mega }

    // ---- HP, status, stats

    fn hurt(&mut self, p: usize, dmg: u32) -> u16 {
        #[cfg(feature = "debug")] eprintln!("  t{} {} {}/{} -{}", self.turn, dex().species[self.m(p).sp as usize].id, self.m(p).hp, self.m(p).stats[0], dmg);
        let m = self.mm(p); if m.hp == 0 { return 0; }
        let d = (dmg.max(1)).min(m.hp as u32) as u16; m.hp -= d;
        if m.hp == 0 { self.fainted(p); }
        d
    }
    /// Damage that isn't a move's (Magic Guard stops it)
    fn chip(&mut self, p: usize, dmg: u32) -> u16 { if self.ab(p) == Ab::MagicGuard { 0 } else { self.hurt(p, dmg) } }
    pub fn heal(&mut self, p: usize, amt: u32) -> u16 {
        let m = self.mm(p); if m.hp == 0 || m.v.healblock > 0 { return 0; }
        let h = amt.max(1).min((m.stats[0] - m.hp) as u32) as u16; m.hp += h; h
    }
    fn fainted(&mut self, p: usize) {
        self.last_faint = side(p) as u8;
        self.sides[side(p)].fainted += 1; self.done[p] = true; self.flag[p] = false;
        for q in 0..4 { if q != p && self.id(q) != NONE && self.m(q).v.trap == (self.m(q).v.trap.0, p as u8) { self.mm(q).v.trap.0 = 0; } }
        let a = ally(p); if self.up(a) && self.m(a).v.commanding { self.mm(a).v.commanding = false; }
    }
    fn lose_item(&mut self, p: usize) { let m = self.mm(p); m.item = It::None; m.item_ix = u16::MAX; m.v.lock = NONE; if m.v.ab == Ab::Unburden { m.v.unburden = true; } }
    fn unnerved(&self, p: usize) -> bool { foes(p).iter().any(|&f| self.up(f) && self.ab(f) == Ab::Unnerve) }
    /// Berries and one-time items that act as soon as they can
    fn update(&mut self) {
        for p in 0..4 {
            if !self.up(p) { continue; }
            let m = self.m(p); let (hp, max) = (m.hp as u32, m.stats[0] as u32);
            match m.item {
                It::SitrusBerry if hp * 2 <= max && m.v.healblock == 0 && !self.unnerved(p) => { self.lose_item(p); self.heal(p, max / 4); }
                It::OranBerry if hp * 2 <= max && m.v.healblock == 0 && !self.unnerved(p) => { self.lose_item(p); self.heal(p, 10); }
                It::LumBerry if (m.status > 0 || m.v.conf > 0) && !self.unnerved(p) => { self.lose_item(p); let m = self.mm(p); m.status = 0; m.v.conf = 0; }
                It::MentalHerb if m.v.taunt > 0 || m.v.encore.0 > 0 || m.v.disable.0 > 0 => { self.lose_item(p); let v = &mut self.mm(p).v; v.taunt = 0; v.encore.0 = 0; v.disable.0 = 0; }
                It::GrassySeed if self.terrain == Terrain::Grassy => { self.lose_item(p); self.boost1(p, 1, 1); }
                It::ElectricSeed if self.terrain == Terrain::Electric => { self.lose_item(p); self.boost1(p, 1, 1); }
                It::PsychicSeed if self.terrain == Terrain::Psychic => { self.lose_item(p); self.boost1(p, 3, 1); }
                It::MistySeed if self.terrain == Terrain::Misty => { self.lose_item(p); self.boost1(p, 3, 1); }
                _ => {}
            }
            let m = self.m(p);
            let cure = match (m.v.ab, m.status) { (Ab::Insomnia | Ab::VitalSpirit | Ab::SweetVeil, SLP) | (Ab::Limber, PAR) | (Ab::Immunity, PSN | TOX) | (Ab::WaterVeil | Ab::WaterBubble | Ab::ThermalExchange, BRN) | (Ab::MagmaArmor, FRZ) => true, _ => false };
            if cure { self.mm(p).status = 0; }
        }
        self.commander();
    }
    fn commander(&mut self) {
        for p in 0..4 {
            let a = ally(p);
            if self.up(p) && self.ab(p) == Ab::Commander && !self.m(p).v.commanding && self.up(a) && !self.m(a).v.commanded && !self.flag[p] && !self.flag[a]
                && dex().species[self.m(p).sp as usize].base == "tatsugiri" && dex().species[self.m(a).sp as usize].base == "dondozo" {
                self.mm(p).v.commanding = true; self.done[p] = true; self.queue[p] = Act::Pass; self.mm(a).v.commanded = true;
                self.boost(a, [2, 2, 2, 2, 2, 0, 0], a);
            }
        }
    }
    fn white_herb(&mut self) { for p in 0..4 { if self.up(p) && self.m(p).item == It::WhiteHerb && self.m(p).v.boosts.iter().any(|&b| b < 0) { self.lose_item(p); for b in self.mm(p).v.boosts.iter_mut() { *b = (*b).max(0); } } } }
    fn boost1(&mut self, p: usize, i: usize, n: i8) -> bool { let mut b = [0; 7]; b[i] = n; self.boost(p, b, p) }
    /// Stat changes on `p` caused by `src`; false when nothing moved
    fn boost(&mut self, p: usize, b: [i8; 7], src: usize) -> bool {
        if !self.up(p) { return false; }
        if self.sides[1 - side(p)].mons[..self.sides[1 - side(p)].n as usize].iter().all(|m| m.hp == 0) { return false; }
        let (ab, item, foe) = (self.ab(p), self.m(p).item, side(src) != side(p));
        let mut b = b;
        if ab == Ab::Contrary { for x in b.iter_mut() { *x = -*x; } }
        if src != p && b.iter().any(|&x| x < 0) {
            if matches!(ab, Ab::ClearBody | Ab::WhiteSmoke) || item == It::ClearAmulet || (self.m(p).has_type(GRASS) && (0..2).any(|i| { let q = side(p) * 2 + i; self.up(q) && self.ab(q) == Ab::FlowerVeil })) { for x in b.iter_mut() { *x = (*x).max(0); } }
            if ab == Ab::HyperCutter { b[0] = b[0].max(0); } if ab == Ab::BigPecks { b[1] = b[1].max(0); }
            if ab == Ab::MirrorArmor && foe { let mut r = [0; 7]; for i in 0..7 { if b[i] < 0 { r[i] = b[i]; b[i] = 0; } } if self.ab(src) != Ab::MirrorArmor { self.boost(src, r, p); } }
        }
        let (mut changed, mut lowered, mut raised) = (false, 0, [0i8; 7]);
        let v = &mut self.mm(p).v;
        for i in 0..7 { if b[i] == 0 { continue; } let n = (v.boosts[i] + b[i]).clamp(-6, 6); if n != v.boosts[i] { changed = true; if b[i] < 0 { lowered += 1; } else { raised[i] = n - v.boosts[i]; } v.boosts[i] = n; } }
        if foe && lowered > 0 { match ab { Ab::Defiant => { self.boost1(p, 0, 2 * lowered); } Ab::Competitive => { self.boost1(p, 2, 2 * lowered); } _ => {} } }
        if raised.iter().any(|&x| x > 0) { for f in foes(p) { if self.up(f) { if self.ab(f) == Ab::Opportunist { self.boost(f, raised, f); } else if self.m(f).item == It::MirrorHerb { self.lose_item(f); self.boost(f, raised, f); } } } }
        changed
    }
    pub fn can_status(&self, p: usize, st: u8, src: usize, mold: bool) -> bool {
        let m = self.m(p); if m.status != 0 || m.hp == 0 { return false; }
        let ab = self.def_ab(p, mold);
        let g = self.grounded(p);
        if g && self.terrain == Terrain::Misty { return false; }
        if ab == Ab::PurifyingSalt { return false; }
        if src != p && m.has_type(GRASS) && (0..2).any(|i| { let q = side(p) * 2 + i; self.up(q) && self.def_ab(q, mold) == Ab::FlowerVeil }) { return false; }
        match st {
            BRN => !m.has_type(FIRE) && !matches!(ab, Ab::WaterVeil | Ab::WaterBubble | Ab::ThermalExchange),
            PAR => !m.has_type(ELECTRIC) && ab != Ab::Limber,
            SLP => !(g && self.terrain == Terrain::Electric) && !matches!(ab, Ab::Insomnia | Ab::VitalSpirit | Ab::SweetVeil) && self.def_ab(ally(p), mold) != Ab::SweetVeil,
            FRZ => !m.has_type(ICE) && self.weather() != Weather::Sun && ab != Ab::MagmaArmor,
            _ => !m.has_type(POISON) && !m.has_type(STEEL) && ab != Ab::Immunity,
        }
    }
    fn set_status(&mut self, p: usize, st: u8, src: usize, mold: bool) -> bool {
        if !self.up(p) || !self.can_status(p, st, src, mold) { return false; }
        let ctr = match st { SLP => [2, 3, 3][self.roll(K::SleepT, src, p, 0, 3) as usize], FRZ => 3, _ => 0 };
        let m = self.mm(p); m.status = st; m.ctr = ctr;
        if m.v.ab == Ab::Synchronize && src != p && !matches!(st, SLP | FRZ) { self.set_status(src, st, p, false); }
        true
    }
    fn set_weather(&mut self, w: Weather, p: usize) -> bool {
        if self.weather == w { return false; }
        let long = matches!((w, self.m(p).item), (Weather::Sun, It::HeatRock) | (Weather::Rain, It::DampRock) | (Weather::Sand, It::SmoothRock) | (Weather::Snow, It::IcyRock));
        self.weather = w; self.wt = if long { 8 } else { 5 }; true
    }
    fn set_terrain(&mut self, t: Terrain, p: usize) -> bool { if self.terrain == t { return false; } self.terrain = t; self.tt = if self.m(p).item == It::TerrainExtender { 8 } else { 5 }; self.update(); true }

    // ---- entering the field

    fn entry(&mut self, who: [bool; 4]) {
        let (o, n) = self.order();
        if n > 1 && (1..n).any(|i| self.aspeed(o[i]) == self.aspeed(o[i - 1])) { self.ties += 1; }
        for &p in &o[..n] { if who[p] { self.hazards(p); } }
        for &p in &o[..n] { if who[p] && self.up(p) { self.ability_start(p, false); } }
        self.update();
        for &p in &o[..n] { if who[p] && self.up(p) { self.ability_start(p, true); } }
        self.update(); self.white_herb();
    }
    fn hazards(&mut self, p: usize) {
        let s = self.sides[side(p)]; if self.m(p).item == It::HeavyDutyBoots { return; }
        let max = self.m(p).stats[0] as u32;
        if s.rocks { let e = self.eff(ROCK, p); let dm = if e >= 0 { (max << e) / 8 } else { (max >> -e) / 8 }; self.chip(p, dm); }
        if !self.up(p) || !self.grounded(p) { return; }
        if s.spikes > 0 { self.chip(p, max / [8, 6, 4][s.spikes as usize - 1]); }
        if s.tspikes > 0 { if self.m(p).has_type(POISON) { self.sides[side(p)].tspikes = 0; } else { self.set_status(p, if s.tspikes > 1 { TOX } else { PSN }, foes(p)[0], false); } }
        if s.web && self.up(p) { self.boost(p, [0, 0, 0, 0, -1, 0, 0], foes(p)[0]); }
    }
    fn ability_start(&mut self, p: usize, late: bool) {
        let ab = self.ab(p);
        if late {
            match ab {
                Ab::Hospitality => { let a = ally(p); if self.up(a) { let h = self.m(a).stats[0] as u32 / 4; self.heal(a, h); } }
                Ab::Costar => { let a = ally(p); if self.up(a) { self.mm(p).v.boosts = self.m(a).v.boosts; } }
                _ => {}
            }
            return;
        }
        match ab {
            Ab::SupremeOverlord => { let n = self.sides[side(p)].fainted.min(5); self.mm(p).v.fallen = n; }
            Ab::Intimidate => for f in foes(p) {
                if !self.up(f) || self.m(f).v.sub > 0 { continue; }
                match self.ab(f) {
                    Ab::InnerFocus | Ab::Oblivious | Ab::OwnTempo | Ab::Scrappy => {}
                    Ab::GuardDog => { self.boost1(f, 0, 1); }
                    x => { self.boost(f, [-1, 0, 0, 0, 0, 0, 0], p); if x == Ab::Rattled { self.boost1(f, 4, 1); } }
                }
            },
            Ab::Drizzle => { self.set_weather(Weather::Rain, p); } Ab::Drought => { self.set_weather(Weather::Sun, p); }
            Ab::SandStream => { self.set_weather(Weather::Sand, p); } Ab::SnowWarning => { self.set_weather(Weather::Snow, p); }
            Ab::GrassySurge => { self.set_terrain(Terrain::Grassy, p); } Ab::PsychicSurge => { self.set_terrain(Terrain::Psychic, p); }
            Ab::ElectricSurge => { self.set_terrain(Terrain::Electric, p); } Ab::MistySurge => { self.set_terrain(Terrain::Misty, p); }
            Ab::SpecialOrder => { self.boost1(p, 2, 1); }
            Ab::SlowStart => self.mm(p).v.slow = 5,
            Ab::ScreenCleaner => for s in &mut self.sides { s.reflect = 0; s.lscreen = 0; s.veil = 0; },
            Ab::Trace => {
                let f: Vec<usize> = foes(p).into_iter().filter(|&f| self.up(f) && !matches!(self.ab(f), Ab::None | Ab::Trace | Ab::Commander | Ab::StanceChange | Ab::Disguise | Ab::ZeroToHero | Ab::BattleBond)).collect();
                if !f.is_empty() { let a = self.ab(f[self.roll(K::Abil, p, p, 0, f.len() as u32) as usize]); self.mm(p).v.ab = a; self.ability_start(p, false); }
            }
            _ => {}
        }
    }
    fn switch(&mut self, p: usize, to: u8, pass: bool) {
        let old = *self.m(p);
        if self.id(p) != NONE && old.hp > 0 {
            for q in 0..4 { if q != p && self.id(q) != NONE && self.m(q).v.trap.0 > 0 && self.m(q).v.trap.1 == p as u8 { self.mm(q).v.trap.0 = 0; } }
            match old.v.ab { Ab::Regenerator => { self.heal(p, old.stats[0] as u32 / 3); } Ab::NaturalCure => self.mm(p).status = 0, _ => {} }
            if dex().species[old.sp as usize].id == "palafin" && old.v.ab == Ab::ZeroToHero { self.other_forme(p, "palafinhero"); }
        }
        if self.id(p) != NONE { self.mm(p).reset(); if self.m(p).status == TOX { self.mm(p).ctr = 0; } }
        self.sides[side(p)].act[p & 1] = to;
        self.mm(p).reset(); self.done[p] = true; self.flag[p] = false;
        if pass { self.mm(p).v.boosts = old.v.boosts; self.mm(p).v.sub = old.v.sub; }
    }
    /// Palafin and Aegislash trade the stats of their two formes
    fn other_forme(&mut self, p: usize, to: &str) { let Some(h) = dex().species(to) else { return }; let m = self.mm(p); std::mem::swap(&mut m.stats, &mut m.mega_stats); m.sp = h; }
    fn mega(&mut self, p: usize) {
        self.sides[side(p)].mega_used = true;
        let m = self.mm(p); m.sp = m.mega; let hp = m.stats[0]; m.stats = m.mega_stats; m.stats[0] = hp; m.base_ab = m.mega_ab; m.v.ab = m.mega_ab; m.v.types = dex().species[m.sp as usize].types;
        self.ability_start(p, false); self.update(); self.ability_start(p, true); self.update(); self.white_herb();
    }

    // ---- damage

    /// Type effectiveness as a power of two (immunities are `immune`'s)
    fn eff(&self, ty: u8, t: usize) -> i32 {
        if ty == NOTYPE { return 0; }
        let v = &self.m(t).v; let c = &dex().chart[ty as usize];
        let mut e = 0;
        for x in v.types { if x != NOTYPE && !(x == FLYING && v.roost) { e += match c[x as usize] { 1 => 1, 2 => -1, _ => 0 }; } }
        e
    }
    fn immune(&self, ty: u8, p: usize, t: usize) -> bool {
        if ty == NOTYPE { return false; }
        if ty == GROUND { return !self.grounded(t); }
        let scrappy = matches!(self.ab(p), Ab::Scrappy);
        self.m(t).v.types.iter().any(|&x| x != NOTYPE && !(x == FLYING && self.m(t).v.roost) && dex().chart[ty as usize][x as usize] == 3 && !(scrappy && x == GHOST && matches!(ty, NORMAL | FIGHTING)))
    }
    /// The type a move has when `p` uses it now, and whether an ability turned it (+20% power)
    pub fn move_type(&self, p: usize, m: &Move) -> (u8, bool) {
        let ab = self.ab(p);
        match m.fx {
            Fx::WeatherBall => return (match self.user_weather(p) { Weather::Sun => FIRE, Weather::Rain => WATER, Weather::Sand => ROCK, Weather::Snow => ICE, _ => NORMAL }, false),
            Fx::TerrainPulse if self.grounded(p) => return (match self.terrain { Terrain::Electric => ELECTRIC, Terrain::Grassy => GRASS, Terrain::Misty => FAIRY, Terrain::Psychic => PSYCHIC, _ => NORMAL }, false),
            Fx::Struggle => return (NOTYPE, false), _ => {}
        }
        if ab == Ab::LiquidVoice && m.has(flag::SOUND) { return (WATER, false); }
        if m.ty == NORMAL { match ab { Ab::Pixilate => return (FAIRY, true), Ab::Aerilate => return (FLYING, true), Ab::Refrigerate => return (ICE, true), Ab::Dragonize => return (DRAGON, true), _ => {} } }
        (m.ty, false)
    }
    fn user_weather(&self, p: usize) -> Weather { if self.ab(p) == Ab::MegaSol { Weather::Sun } else { self.weather() } }
    fn hit(&self, p: usize, m: &'static Move, spread: bool) -> Hit {
        let (ty, ate) = self.move_type(p, m); let ab = self.ab(p);
        Hit { mv: m, ty, bp: m.bp as u32, spread, bond: false, sheer: ab == Ab::SheerForce && !m.sec.is_empty(), mold: ab == Ab::MoldBreaker || m.ignore_ability, ate }
    }
    fn power(&self, p: usize, t: usize, h: &Hit) -> u32 {
        let (u, d) = (self.m(p), self.m(t)); let bp = h.bp;
        let ratio = |a: u32, b: u32| a / b.max(1);
        match h.mv.fx {
            Fx::LastRespects => 50 + 50 * self.sides[side(p)].fainted as u32,
            Fx::DragonEnergy | Fx::Eruption | Fx::WaterSpout => (bp * u.hp as u32 / u.stats[0] as u32).max(1),
            Fx::WeatherBall => if self.user_weather(p) != Weather::None { 100 } else { 50 },
            Fx::TerrainPulse => if self.terrain != Terrain::None && self.grounded(p) { 100 } else { 50 },
            Fx::RisingVoltage => if self.terrain == Terrain::Electric && self.grounded(t) { bp * 2 } else { bp },
            Fx::StompingTantrum => if u.v.failed { bp * 2 } else { bp },
            Fx::HeavySlam | Fx::HeatCrash => { let w = |m: &Mon| dex().species[m.sp as usize].weight; [40, 40, 60, 80, 100, 120][ratio(w(u), w(d)).min(5) as usize] }
            Fx::LowKick | Fx::GrassKnot => { let w = dex().species[d.sp as usize].weight; if w >= 2000 { 120 } else if w >= 1000 { 100 } else if w >= 500 { 80 } else if w >= 250 { 60 } else if w >= 100 { 40 } else { 20 } }
            Fx::Acrobatics => if u.item == It::None { bp * 2 } else { bp },
            Fx::RageFist => (50 + 50 * u.v.hits_taken as u32).min(350),
            Fx::GyroBall => (25 * self.speed(t) as u32 / (self.speed(p) as u32).max(1) + 1).min(150),
            Fx::ElectroBall => [40, 60, 80, 120, 150][ratio(self.speed(p) as u32, self.speed(t) as u32).min(4) as usize],
            Fx::StoredPower => bp + 20 * u.v.boosts.iter().map(|&b| b.max(0) as u32).sum::<u32>(),
            Fx::Assurance => if d.v.hurt > 0 { bp * 2 } else { bp },
            Fx::Hex | Fx::InfernalParade => if d.status > 0 { bp * 2 } else { bp },
            Fx::CrushGrip | Fx::HardPress => ((120 * (100 * (d.hp as u32 * 4096 / d.stats[0] as u32)) + 2047) / 4096 / 100).max(1),
            Fx::Fling => u.item_ix.checked_add(1).map_or(0, |_| dex().items[u.item_ix as usize].fling as u32),
            Fx::Round => if self.round { bp * 2 } else { bp },
            _ => bp,
        }
    }
    /// Damage before the target's HP caps it. `roll` is the random factor (85-100).
    fn damage(&self, p: usize, t: usize, h: &Hit, crit: bool, roll: u32) -> u32 {
        let (u, d, m) = (self.m(p), self.m(t), h.mv);
        let (ab, dab) = (u.v.ab, self.def_ab(t, h.mold));
        let e = { let mut e = self.eff(h.ty, t); if m.fx == Fx::FreezeDry && d.has_type(WATER) { e += 2; } e };
        match m.fx { Fx::SuperFang => return (d.hp as u32 / 2).max(1), Fx::Endeavor => return (d.hp as u32).saturating_sub(u.hp as u32), _ => {} }
        let contact = m.has(flag::CONTACT) && ab != Ab::LongReach;
        let base = self.power(p, t, h).max(1);
        // power
        let mut c = 4096u32;
        if h.ate { c = chain(c, 4915); }
        match ab {
            Ab::ToughClaws if contact => c = chain(c, 5325), Ab::SheerForce if h.sheer => c = chain(c, 5325), Ab::Technician if base <= 60 => c = chain(c, 6144),
            Ab::IronFist if m.has(flag::PUNCH) => c = chain(c, 4915), Ab::StrongJaw if m.has(flag::BITE) => c = chain(c, 6144), Ab::Sharpness if m.has(flag::SLICING) => c = chain(c, 6144),
            Ab::PunkRock if m.has(flag::SOUND) => c = chain(c, 5325), Ab::MegaLauncher if m.has(flag::PULSE) => c = chain(c, 6144), Ab::Reckless if m.recoil.is_some() || m.crash => c = chain(c, 4915),
            Ab::SandForce if self.weather() == Weather::Sand && matches!(h.ty, ROCK | GROUND | STEEL) => c = chain(c, 5325),
            Ab::ToxicBoost if matches!(u.status, PSN | TOX) && m.cat == Cat::Physical => c = chain(c, 8192),
            Ab::SupremeOverlord => c = chain(c, [4096, 4506, 4915, 5325, 5734, 6144][self.m(p).v.fallen.min(5) as usize]),
            Ab::Analytic if self.done.iter().enumerate().all(|(q, &x)| x || q == p) => c = chain(c, 5325), _ => {}
        }
        if h.ty == FAIRY && self.on_field(Ab::FairyAura) { c = chain(c, 5448); }
        if dab == Ab::DrySkin && h.ty == FIRE { c = chain(c, 5120); }
        match u.item {
            It::MuscleBand if m.cat == Cat::Physical => c = chain(c, 4505), It::WiseGlasses if m.cat == Cat::Special => c = chain(c, 4505),
            x => if type_item(x) == h.ty && h.ty != NOTYPE { c = chain(c, 4915) }
        }
        match m.fx {
            Fx::KnockOff if d.item != It::None && d.item != It::Stone || m.fx == Fx::KnockOff && d.item_ix != u16::MAX && d.item == It::None => c = chain(c, 6144),
            Fx::Facade if u.status > 0 && u.status != SLP => c = chain(c, 8192), Fx::Venoshock if matches!(d.status, PSN | TOX) => c = chain(c, 8192),
            Fx::ExpandingForce if self.terrain == Terrain::Psychic && self.grounded(p) => c = chain(c, 6144),
            Fx::SolarBeam if matches!(self.user_weather(p), Weather::Rain | Weather::Sand | Weather::Snow) => c = chain(c, 2048),
            Fx::Psyblade if self.terrain == Terrain::Electric => c = chain(c, 6144),
            Fx::Earthquake | Fx::Bulldoze if self.terrain == Terrain::Grassy && self.grounded(t) => c = chain(c, 2048), _ => {}
        }
        if self.grounded(p) && matches!((self.terrain, h.ty), (Terrain::Electric, ELECTRIC) | (Terrain::Grassy, GRASS) | (Terrain::Psychic, PSYCHIC)) { c = chain(c, 5325); }
        if self.terrain == Terrain::Misty && h.ty == DRAGON && self.grounded(t) { c = chain(c, 2048); }
        if u.v.charge && h.ty == ELECTRIC { c = chain(c, 8192); }
        for _ in 0..u.v.help { c = chain(c, 6144); }
        let bp = modify(base, c).max(1);
        // attack
        let phys = m.cat == Cat::Physical;
        let (ai, mut a, mut ab_) = match m.fx {
            Fx::FoulPlay => (0, d.stats[1] as u32, d.v.boosts[0]), Fx::BodyPress => (1, u.stats[2] as u32, u.v.boosts[1]),
            _ if phys => (0, u.stats[1] as u32, u.v.boosts[0]), _ => (2, u.stats[3] as u32, u.v.boosts[2]),
        };
        let _ = ai;
        if crit { ab_ = ab_.max(0); } if dab == Ab::Unaware { ab_ = 0; }
        a = boosted(a, ab_);
        let mut c = 4096u32;
        let low = u.hp as u32 * 3 <= u.stats[0] as u32;
        match ab {
            Ab::HugePower | Ab::PurePower if phys => c = chain(c, 8192), Ab::Guts if phys && u.status > 0 => c = chain(c, 6144), Ab::Hustle if phys => c = chain(c, 6144),
            Ab::SolarPower if !phys && self.weather() == Weather::Sun => c = chain(c, 6144), Ab::DragonsMaw if h.ty == DRAGON => c = chain(c, 6144), Ab::Transistor if h.ty == ELECTRIC => c = chain(c, 5325),
            Ab::FireMane if h.ty == FIRE => c = chain(c, 6144), Ab::WaterBubble if h.ty == WATER => c = chain(c, 8192), Ab::SlowStart if phys && u.v.slow > 0 => c = chain(c, 2048),
            Ab::Blaze if low && h.ty == FIRE => c = chain(c, 6144), Ab::Torrent if low && h.ty == WATER => c = chain(c, 6144), Ab::Overgrow if low && h.ty == GRASS => c = chain(c, 6144), Ab::Swarm if low && h.ty == BUG => c = chain(c, 6144),
            Ab::Stakeout if d.v.fresh && self.turn > 1 && d.v.acts == 0 => c = chain(c, 8192), _ => {}
        }
        if u.v.flash && h.ty == FIRE { c = chain(c, 6144); }
        match dab { Ab::ThickFat if matches!(h.ty, FIRE | ICE) => c = chain(c, 2048), Ab::Heatproof if h.ty == FIRE => c = chain(c, 2048), Ab::WaterBubble if h.ty == FIRE => c = chain(c, 2048), Ab::PurifyingSalt if h.ty == GHOST => c = chain(c, 2048), _ => {} }
        match u.item { It::ChoiceBand if phys => c = chain(c, 6144), It::ChoiceSpecs if !phys => c = chain(c, 6144), It::LightBall => c = chain(c, 8192), _ => {} }
        a = modify(a, c).max(1);
        // defense
        let on_def = phys || m.hits_def;
        let (mut df, mut db) = if on_def { (d.stats[2] as u32, d.v.boosts[1]) } else { (d.stats[4] as u32, d.v.boosts[3]) };
        if crit { db = db.min(0); } if ab == Ab::Unaware || m.ignore_def { db = 0; }
        df = boosted(df, db);
        match self.weather() { Weather::Sand if !on_def && d.has_type(ROCK) => df = modify(df, 6144), Weather::Snow if on_def && d.has_type(ICE) => df = modify(df, 6144), _ => {} }
        let mut c = 4096u32;
        if on_def { match dab { Ab::FurCoat => c = chain(c, 8192), Ab::MarvelScale if d.status > 0 => c = chain(c, 6144), _ => {} } }
        match d.item { It::AssaultVest if !on_def => c = chain(c, 6144), It::Eviolite => c = chain(c, 6144), _ => {} }
        df = modify(df, c).max(1);
        // 22 = 2 x 50 / 5 + 2
        let mut x = 22 * bp * a / df / 50 + 2;
        if h.spread { x = modify(x, 3072); } else if h.bond { x = modify(x, 1024); }
        match (self.user_weather(p), h.ty) { (Weather::Sun, FIRE) | (Weather::Rain, WATER) => x = modify(x, 6144), (Weather::Sun, WATER) | (Weather::Rain, FIRE) => x = modify(x, 2048), _ => {} }
        if crit { x = x * 3 / 2; }
        x = x * roll / 100;
        if h.ty != NOTYPE && u.has_type(h.ty) { x = modify(x, if ab == Ab::Adaptability { 8192 } else { 6144 }); }
        x = if e >= 0 { x << e } else { x >> -e };
        if u.status == BRN && phys && ab != Ab::Guts && m.fx != Fx::Facade { x = modify(x, 2048); }
        let mut c = 4096u32;
        let s = &self.sides[side(t)];
        if !crit && ab != Ab::Infiltrator && p != t && ((phys && s.reflect > 0) || (!phys && s.lscreen > 0) || s.veil > 0) { c = chain(c, 2732); }
        match dab {
            Ab::Multiscale if d.hp == d.stats[0] => c = chain(c, 2048), Ab::Filter | Ab::SolidRock if e > 0 => c = chain(c, 3072), Ab::AuraGuard if contact => c = chain(c, 2048), Ab::PunkRock if m.has(flag::SOUND) => c = chain(c, 2048),
            Ab::Fluffy => { if contact { c = chain(c, 2048); } if h.ty == FIRE { c = chain(c, 8192); } } _ => {}
        }
        if self.up(ally(t)) && self.def_ab(ally(t), h.mold) == Ab::FriendGuard && ally(t) != p { c = chain(c, 3072); }
        match ab { Ab::TintedLens if e < 0 => c = chain(c, 8192), Ab::Sniper if crit => c = chain(c, 6144), _ => {} }
        match u.item { It::LifeOrb => c = chain(c, 5324), It::ExpertBelt if e > 0 => c = chain(c, 4915), _ => {} }
        if d.v.glaive { c = chain(c, 8192); }
        if self.berry_halves(t, h.ty, e) { c = chain(c, 2048); }
        x = modify(x, c);
        if self.bypass(p, m) && self.shielded(t, m, p) { x = modify(x, 1024); }
        x.max(1)
    }
    fn berry_halves(&self, t: usize, ty: u8, e: i32) -> bool { let i = self.m(t).item; resist_type(i) == ty && ty != NOTYPE && (e > 0 || i == It::ChilanBerry) && self.m(t).v.sub == 0 && !self.unnerved(t) }
    fn bypass(&self, p: usize, m: &Move) -> bool { matches!(self.ab(p), Ab::PiercingDrill | Ab::UnseenFist) && m.has(flag::CONTACT) }

    /// For planning: expected-roll damage of a move in the current position, 0 where it can't hit. `spread`: it has two or more targets.
    pub fn expect(&self, p: usize, t: usize, m: &'static Move, spread: bool) -> u32 { self.at_roll(p, t, m, spread, 92) }
    pub fn at_roll(&self, p: usize, t: usize, m: &'static Move, spread: bool, roll: u32) -> u32 {
        if m.cat == Cat::Status { return 0; }
        let mut h = self.hit(p, m, spread);
        if self.immune(h.ty, p, t) || self.blocked_by_ability(p, t, &h, 0) { return 0; }
        if m.fx == Fx::Poltergeist && self.m(t).item == It::None && self.m(t).item_ix == u16::MAX { return 0; }
        let crit = m.will_crit && !matches!(self.def_ab(t, h.mold), Ab::ShellArmor | Ab::BattleArmor);
        match m.fx {
            Fx::BeatUp => { let mut x = 0; for i in 0..self.sides[side(p)].n { let k = &self.sides[side(p)].mons[i as usize]; if k.hp > 0 && k.status == 0 { h.bp = 5 + dex().species[k.sp as usize].stats[1] as u32 / 10; x += self.damage(p, t, &h, crit, roll); } } return x; }
            Fx::TripleAxel => { let mut x = 0; for i in 1..=3 { h.bp = 20 * i; x += self.damage(p, t, &h, crit, roll); } return x; }
            _ => {}
        }
        let one = self.damage(p, t, &h, crit, roll);
        let n = match m.multihit { Some([2, 5]) => if self.ab(p) == Ab::SkillLink { 50 } else { 30 }, Some([_, b]) => b as u32 * 10, None => if self.ab(p) == Ab::ParentalBond && !spread { 12 } else { 10 } };
        one * n / 10
    }

    // ---- a move, start to finish

    fn blocked_by_ability(&self, p: usize, t: usize, h: &Hit, prio: i32) -> bool {
        if p == t { return false; }
        let (m, ab) = (h.mv, self.def_ab(t, h.mold));
        match ab {
            Ab::FlashFire if h.ty == FIRE => true, Ab::LightningRod | Ab::VoltAbsorb | Ab::MotorDrive if h.ty == ELECTRIC => true, Ab::StormDrain | Ab::WaterAbsorb | Ab::DrySkin if h.ty == WATER => true,
            Ab::SapSipper if h.ty == GRASS => true, Ab::EarthEater if h.ty == GROUND => true, Ab::GoodAsGold if m.cat == Cat::Status => true, Ab::Soundproof if m.has(flag::SOUND) => true, Ab::Bulletproof if m.has(flag::BULLET) => true,
            Ab::Telepathy if side(p) == side(t) && m.cat != Cat::Status => true, _ => {
                prio > 0 && side(p) != side(t) && [t, ally(t)].iter().any(|&q| self.up(q) && matches!(self.def_ab(q, h.mold), Ab::ArmorTail | Ab::QueenlyMajesty)) && m.target != Target::All && m.target != Target::FoeSide
            }
        }
    }
    fn absorb(&mut self, t: usize, ty: u8) {
        let q = self.m(t).stats[0] as u32 / 4;
        match (self.ab(t), ty) {
            (Ab::FlashFire, FIRE) => self.mm(t).v.flash = true, (Ab::LightningRod, ELECTRIC) | (Ab::StormDrain, WATER) => { self.boost1(t, 2, 1); }
            (Ab::VoltAbsorb, ELECTRIC) | (Ab::WaterAbsorb | Ab::DrySkin, WATER) | (Ab::EarthEater, GROUND) => { self.heal(t, q); }
            (Ab::MotorDrive, ELECTRIC) => { self.boost1(t, 4, 1); } (Ab::SapSipper, GRASS) => { self.boost1(t, 0, 1); } _ => {}
        }
    }
    /// Protect and its kin, or Wide / Quick Guard, stand between `p`'s move and `t`
    fn shielded(&self, t: usize, m: &Move, p: usize) -> bool {
        if !m.has(flag::PROTECT) { return false; }
        let (v, s) = (&self.m(t).v, &self.sides[side(t)]);
        (v.protect != Fx::None && !(v.protect == Fx::KingsShield && m.cat == Cat::Status)) || (s.wide && matches!(self.scope(p, m), Target::Foes | Target::AllAdjacent)) || (s.quick && self.priority(p, m) > 0)
    }
    fn scope(&self, p: usize, m: &Move) -> Target { if m.fx == Fx::Curse && !self.m(p).has_type(GHOST) { return Target::SelfT; } if m.fx == Fx::ExpandingForce && self.terrain == Terrain::Psychic && self.grounded(p) { Target::Foes } else { m.target } }

    fn will_move(&self, p: usize) -> Option<&'static Move> { if self.done[p] || !self.up(p) { return None; } if let Act::Move { slot, .. } = self.queue[p] { Some(self.mv(p, slot)) } else { None } }
    fn will_act(&self) -> bool { (0..4).any(|p| !self.done[p] && self.queue[p] != Act::Pass && self.up(p)) }

    /// Nothing stops the Pokémon from trying its move this turn
    fn before_move(&mut self, p: usize, slot: u8, m: &'static Move) -> bool {
        if self.m(p).v.recharge { self.mm(p).v.recharge = false; return false; }
        match self.m(p).status {
            SLP => { let mm = self.mm(p); mm.ctr = mm.ctr.saturating_sub(1); if mm.ctr > 0 { return false; } mm.status = 0; }
            FRZ => if !m.has(flag::DEFROST) { let thaw = self.chance(K::Thaw, p, p, 0, 1, 4); let mm = self.mm(p); mm.ctr = mm.ctr.saturating_sub(1); if mm.ctr > 0 && !thaw { return false; } mm.status = 0; }, _ => {}
        }
        let v = self.m(p).v;
        if v.flinch { if v.ab == Ab::Steadfast { self.boost1(p, 4, 1); } return false; }
        if v.disable.0 > 0 && v.disable.1 == slot { return false; }
        if v.throat > 0 && m.has(flag::SOUND) || v.healblock > 0 && m.has(flag::HEAL) { return false; }
        if v.taunt > 0 && m.cat == Cat::Status { return false; }
        if slot < 4 { let id = self.m(p).moves[slot as usize]; if foes(p).iter().any(|&f| self.up(f) && self.m(f).v.imprison && self.m(f).moves[..self.m(f).nm as usize].contains(&id)) { return false; } }
        if v.conf > 0 {
            self.mm(p).v.conf -= 1;
            if v.conf > 1 && self.chance(K::Conf, p, p, 0, 33, 100) {
                let mn = self.m(p); let (a, d) = (boosted(mn.stats[1] as u32, mn.v.boosts[0]), boosted(mn.stats[2] as u32, mn.v.boosts[1]));
                let x = (22 * 40 * a / d.max(1) / 50 + 2) * (100 - self.roll(K::Dmg, p, p, 9, 16)) / 100; self.hurt(p, x); return false;
            }
        }
        if self.m(p).status == PAR && self.chance(K::Para, p, p, 0, 1, 8) { return false; }
        if self.m(p).status == FRZ { self.mm(p).status = 0; }
        true
    }
    fn redirect(&self, p: usize, t: usize, m: &Move, ty: u8) -> usize {
        if matches!(self.ab(p), Ab::Stalwart) { return t; }
        for f in foes(p) {
            if !self.up(f) { continue; }
            match self.m(f).v.follow {
                Fx::FollowMe => return f,
                Fx::RagePowder if !self.m(p).has_type(GRASS) && self.m(p).item != It::SafetyGoggles && self.ab(p) != Ab::Overcoat => return f, _ => {}
            }
        }
        if self.ab(p) == Ab::MoldBreaker { return t; }
        let want = match ty { ELECTRIC => Ab::LightningRod, WATER => Ab::StormDrain, _ => return t };
        if self.up(t) && self.ab(t) == want { return t; }
        let _ = m;
        (0..4).filter(|&q| q != p && self.up(q) && !self.m(q).v.commanding && self.ab(q) == want).max_by_key(|&q| self.aspeed(q)).unwrap_or(t)
    }
    fn run_move(&mut self, p: usize, slot: u8, target: u8) {
        let mut m = self.mv(p, slot);
        self.mm(p).v.acts += 1; self.mm(p).v.failed_now = false;
        self.mm(p).v.glaive = false;
        if !self.before_move(p, slot, m) { let v = &mut self.mm(p).v; v.failed_now = true; v.charging = (NONE, 0); v.hidden = false; v.dbond = false; if v.rampage.1 > 0 { v.rampage = (NONE, 0); } return; }
        if m.fx != Fx::DestinyBond { self.mm(p).v.dbond = false; }
        let prio = self.priority(p, m);
        if slot < 4 { let it = self.m(p).item_ix; let v = &mut self.mm(p).v; v.last = slot; if it != u16::MAX && dex().items[it as usize].choice && v.lock == NONE { v.lock = slot; } }
        // Stance Change
        if self.ab(p) == Ab::StanceChange { self.stance(p, m); }
        // two-turn moves
        if m.has(flag::CHARGE) {
            if self.m(p).v.charging.0 == slot { self.mm(p).v.charging = (NONE, 0); self.mm(p).v.hidden = false; }
            else {
                if m.fx == Fx::ElectroShot { self.boost1(p, 2, 1); }
                let w = self.user_weather(p);
                let now = (m.fx == Fx::ElectroShot && self.weather() == Weather::Rain) || (m.fx == Fx::SolarBeam && w == Weather::Sun);
                if !now { if self.m(p).item == It::PowerHerb { self.lose_item(p); } else { self.mm(p).v.charging = (slot, target); self.mm(p).v.hidden = matches!(m.fx, Fx::PhantomForce | Fx::Dig | Fx::Fly); return; } }
            }
        }
        if m.fx == Fx::Outrage && self.m(p).v.rampage.1 == 0 { let n = 2 + self.roll(K::Misc, p, p, 1, 2) as u8; self.mm(p).v.rampage = (slot, n); }
        let ok = self.use_move(p, &mut m, target as usize, prio, false);
        self.mm(p).v.failed_now |= ok == Some(false);
        if self.m(p).v.rampage.1 > 0 {
            if ok != Some(true) { self.mm(p).v.rampage = (NONE, 0); }
            else { self.mm(p).v.rampage.1 -= 1; if self.m(p).v.rampage.1 == 0 { self.mm(p).v.rampage = (NONE, 0); self.confuse(p, p); } }
        }
    }
    fn stance(&mut self, p: usize, m: &Move) {
        let d = dex(); let sp = &d.species[self.m(p).sp as usize].id;
        let to = if m.cat != Cat::Status && sp == "aegislash" { "aegislashblade" } else if m.fx == Fx::KingsShield && sp == "aegislashblade" { "aegislash" } else { return };
        self.other_forme(p, to);
    }
    fn confuse(&mut self, t: usize, src: usize) -> bool {
        if !self.up(t) || self.m(t).v.conf > 0 || self.ab(t) == Ab::OwnTempo || (self.terrain == Terrain::Misty && self.grounded(t)) { return false; }
        self.mm(t).v.conf = 2 + self.roll(K::ConfT, src, t, 0, 4) as u8; true
    }
    /// Some(true): it did something; Some(false): it failed; None: Protect and the like stopped it
    fn use_move(&mut self, p: usize, mr: &mut &'static Move, target: usize, prio: i32, bounced: bool) -> Option<bool> {
        let m = *mr; let scope = self.scope(p, m); let a = ally(p); let f = foes(p);
        let mut h = self.hit(p, m, false);
        // who it goes at
        let mut ts = [0usize; 3]; let mut n = 0;
        let ok = |b: &Battle, q: usize| b.up(q) && !b.m(q).v.commanding;
        match scope {
            Target::SelfT | Target::Allies | Target::AllySide | Target::FoeSide | Target::All | Target::Scripted => { ts[0] = p; n = 1; }
            Target::Foes => for q in f { if ok(self, q) { ts[n] = q; n += 1; } },
            Target::AllAdjacent => { if ok(self, a) { ts[n] = a; n += 1; } for q in f { if ok(self, q) { ts[n] = q; n += 1; } } }
            Target::Ally => if ok(self, a) { ts[0] = a; n = 1; },
            Target::AllyOrSelf => { ts[0] = if target == a && ok(self, a) { a } else { p }; n = 1; }
            Target::Normal | Target::Random => {
                let mut t = target.min(3);
                if scope == Target::Random || t == p { t = f[self.roll(K::Target, p, p, 0, 2) as usize]; }
                if !ok(self, t) { if side(t) == side(p) { let q = self.redirect(p, t, m, h.ty); if q == t { return Some(false); } t = q; } else { t = ally(t); } }
                if !ok(self, t) { return Some(false); }
                t = self.redirect(p, t, m, h.ty);
                ts[0] = t; n = 1;
                if m.smart && ok(self, ally(t)) && self.m(t).v.follow == Fx::None { ts[1] = ally(t); n = 2; }
            }
        }
        if n == 0 { return Some(false); }
        h.spread = n > 1 && !m.smart;
        // its own conditions
        match m.fx {
            Fx::FakeOut | Fx::FirstImpression if self.m(p).v.acts > 1 => return Some(false),
            Fx::SuckerPunch => match self.will_move(ts[0]) { Some(x) if x.cat != Cat::Status => {} _ => return Some(false) },
            Fx::UpperHand => match self.will_move(ts[0]) { Some(x) if x.cat != Cat::Status && self.priority(ts[0], x) > 0 => {} _ => return Some(false) },
            Fx::Poltergeist if self.m(ts[0]).item == It::None && self.m(ts[0]).item_ix == u16::MAX => return Some(false),
            Fx::SteelRoller if self.terrain == Terrain::None => return Some(false),
            Fx::Fling if self.m(p).item_ix == u16::MAX || self.m(p).item == It::Stone => return Some(false),
            Fx::AuroraVeil if self.weather() != Weather::Snow => return Some(false),
            Fx::DoubleShock if !self.m(p).has_type(ELECTRIC) => return Some(false), _ => {}
        }
        if m.stall || matches!(m.fx, Fx::WideGuard | Fx::QuickGuard) {
            if !self.will_act() { return Some(false); }
            let v = self.m(p).v; let c = if v.stall_turn + 1 >= self.turn && v.stall_turn > 0 { v.stall as u32 } else { 1 };
            if m.stall && c > 1 && !self.chance(K::Stall, p, p, 0, 1, c) { self.mm(p).v.stall = 1; self.mm(p).v.stall_turn = 0; return Some(false); }
            let t = self.turn; let v = &mut self.mm(p).v; v.stall = (c * 3).min(729) as u16; v.stall_turn = t;
        }
        if self.ab(p) == Ab::Protean && !self.m(p).v.protean && h.ty != NOTYPE && self.m(p).v.types != [h.ty, NOTYPE] { let v = &mut self.mm(p).v; v.types = [h.ty, NOTYPE]; v.protean = true; }
        if m.boom { if self.on_field(Ab::Damp) { return Some(false); } }
        // field and side moves, moves on oneself
        if m.cat == Cat::Status && matches!(scope, Target::SelfT | Target::Allies | Target::AllySide | Target::FoeSide | Target::All | Target::Scripted) { return Some(self.status_field(p, m)); }
        // each target: can it be hit?
        let (mut hit, mut k, mut fail, mut soft) = ([0usize; 3], 0, false, false);
        // Showdown's Flash Fire makes the whole move sure to hit once it absorbs it
        let sure = h.ty == FIRE && n > 1 && ts[..n].iter().any(|&t| self.def_ab(t, h.mold) == Ab::FlashFire && !self.shielded(t, m, p));
        for i in 0..n {
            let t = ts[i];
            if self.m(t).v.hidden && self.ab(p) != Ab::NoGuard && self.ab(t) != Ab::NoGuard && m.fx != Fx::HelpingHand { fail = true; continue; }
            if t != p {
                if prio > 0 && self.terrain == Terrain::Psychic && side(t) != side(p) && self.grounded(t) { fail = true; continue; }
                if self.shielded(t, m, p) && !m.breaks_protect && !self.bypass(p, m) {
                    let contact = m.has(flag::CONTACT) && self.m(p).item != It::ProtectivePads && self.ab(p) != Ab::LongReach;
                    if contact { match self.m(t).v.protect { Fx::SpikyShield => { let x = self.m(p).stats[0] as u32 / 8; self.chip(p, x); } Fx::BanefulBunker => { self.set_status(p, PSN, t, false); } Fx::KingsShield => { self.boost(p, [-1, 0, 0, 0, 0, 0, 0], t); } _ => {} } }
                    soft = true; continue;
                }
                if m.has(flag::REFLECTABLE) && !bounced && self.ab(t) == Ab::MagicBounce && !h.mold { let mut mm = m; self.use_move(t, &mut mm, p, 0, true); fail = true; continue; }
                if self.blocked_by_ability(p, t, &h, prio) { self.absorb(t, h.ty); fail = true; continue; }
                if m.cat != Cat::Status && self.immune(h.ty, p, t) || m.fx == Fx::Toxic && (self.m(t).has_type(STEEL) || self.m(t).has_type(POISON)) { fail = true; continue; }
                if m.has(flag::POWDER) && (self.m(t).has_type(GRASS) || self.m(t).item == It::SafetyGoggles || self.def_ab(t, h.mold) == Ab::Overcoat) { fail = true; continue; }
                if m.cat == Cat::Status && self.ab(p) == Ab::Prankster && side(t) != side(p) && self.m(t).has_type(DARK) { fail = true; continue; }
                if m.fx == Fx::Endeavor && self.m(p).hp >= self.m(t).hp { fail = true; continue; }
            }
            if !sure && !self.accurate(p, t, m, &h, 0) { fail = true; continue; }
            if m.breaks_protect { let v = &mut self.mm(t).v; if v.protect != Fx::None { v.stall = 1; v.stall_turn = 0; } v.protect = Fx::None; let s = &mut self.sides[side(t)]; s.wide = false; s.quick = false; }
            hit[k] = t; k += 1;
        }
        if m.boom { let x = self.m(p).hp as u32; if k > 0 || m.boom { if k == 0 { self.hurt(p, x); } } }
        if k == 0 { if m.fx == Fx::Fling { self.lose_item(p); } if m.crash && fail { let x = self.m(p).stats[0] as u32 / 2; self.chip(p, x); } return if soft && !fail { None } else { Some(false) }; }
        if m.cat == Cat::Status { return Some(self.status_target(p, hit[0], m, &h)); }
        self.attack(p, &hit[..k], m, h);
        Some(true)
    }
    fn accurate(&self, p: usize, t: usize, m: &Move, h: &Hit, x: u32) -> bool {
        if m.acc == 0 || self.ab(p) == Ab::NoGuard || self.ab(t) == Ab::NoGuard || self.m(t).v.glaive { return true; }
        let mut acc = m.acc as u32;
        match m.fx {
            Fx::Thunder | Fx::Hurricane => match self.weather() { Weather::Rain => return true, Weather::Sun => acc = 50, _ => {} }, Fx::Blizzard if self.weather() == Weather::Snow => return true,
            Fx::Toxic if self.m(p).has_type(POISON) => return true, _ => {}
        }
        let mut c = 4096;
        match self.ab(p) { Ab::CompoundEyes => c = chain(c, 5325), Ab::Hustle if m.cat == Cat::Physical => c = chain(c, 3277), _ => {} }
        match self.def_ab(t, h.mold) { Ab::SandVeil if self.weather() == Weather::Sand => c = chain(c, 3277), Ab::SnowCloak if self.weather() == Weather::Snow => c = chain(c, 3277), _ => {} }
        if self.m(p).item == It::WideLens { c = chain(c, 4505); } if self.m(t).item == It::BrightPowder { c = chain(c, 3686); }
        acc = modify(acc, c);
        let b = (self.m(p).v.boosts[5] - self.m(t).v.boosts[6]).clamp(-6, 6) as i32;
        acc = if b > 0 { acc * (3 + b) as u32 / 3 } else { acc * 3 / (3 - b) as u32 };
        self.chance(K::Acc, p, t, x, acc, 100)
    }
    fn attack(&mut self, p: usize, ts: &[usize], m: &'static Move, mut h: Hit) {
        let ab = self.ab(p); let sd = side(p);
        let hp0 = self.m(p).hp;
        let bond = ab == Ab::ParentalBond && ts.len() == 1 && m.multihit.is_none() && !m.boom && !m.has(flag::CHARGE);
        let mut hits = match m.multihit {
            Some([2, 5]) => if ab == Ab::SkillLink { 5 } else { let x = [2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 5, 5, 5][self.roll(K::Hits, p, ts[0], 0, 20) as usize]; if x < 4 && self.m(p).item == It::LoadedDice { 5 - self.roll(K::Hits, p, ts[0], 1, 2) } else { x } },
            Some([_, b]) => if m.smart && ts.len() > 1 { 1 } else { b as u32 }, None => if bond { 2 } else { 1 },
        };
        let healthy: Vec<u32> = if m.fx == Fx::BeatUp { let s = &self.sides[sd]; (0..s.n).filter(|&i| s.act[p & 1] == i || (s.mons[i as usize].hp > 0 && s.mons[i as usize].status == 0)).map(|i| 5 + dex().species[s.mons[i as usize].sp as usize].stats[1] as u32 / 10).collect() } else { vec![] };
        if !healthy.is_empty() { hits = healthy.len() as u32; }
        let contact = m.has(flag::CONTACT) && ab != Ab::LongReach && self.m(p).item != It::ProtectivePads;
        if matches!(m.fx, Fx::BrickBreak | Fx::PsychicFangs) { let s = &mut self.sides[side(ts[0])]; s.reflect = 0; s.lscreen = 0; s.veil = 0; }
        let mut total = 0u32; let mut done = 0;
        let mut before = [0u16; 3]; for (i, &t) in ts.iter().enumerate() { before[i] = self.m(t).hp; }
        let mut ate = [false; 3]; let mut subbed = [false; 3];
        for n in 0..hits {
            if n > 0 && (!self.up(p) || ts.iter().all(|&t| !self.up(t)) || self.m(p).status == SLP) { break; }
            if n > 0 && m.multiacc && !self.accurate(p, ts[0], m, &h, n) { break; }
            if !healthy.is_empty() { h.bp = healthy[n as usize]; }
            if m.fx == Fx::TripleAxel { h.bp = 20 * (n + 1); }
            done += 1;
            // every target's damage comes before any is dealt
            let mut dmg = [0u32; 3]; let mut crits = [false; 3];
            for (i, &t) in ts.iter().enumerate() {
                if !self.up(t) { continue; }
                let dab = self.def_ab(t, h.mold);
                let stage = m.crit as u32 - 1 + matches!(self.m(p).item, It::ScopeLens | It::RazorClaw) as u32 + (ab == Ab::SuperLuck) as u32;
                let crit = !matches!(dab, Ab::ShellArmor | Ab::BattleArmor) && (m.will_crit || self.chance(K::Crit, p, t, n, 1, [24, 8, 2, 1][stage.min(3) as usize]));
                h.bond = bond && n == 1;
                let x = self.damage(p, t, &h, crit, 100 - self.roll(K::Dmg, p, t, n, 16));
                ate[i] = self.berry_halves(t, h.ty, { let mut e = self.eff(h.ty, t); if m.fx == Fx::FreezeDry && self.m(t).has_type(WATER) { e += 2; } e });
                dmg[i] = x; crits[i] = crit;
            }
            for (i, &t) in ts.iter().enumerate() {
                if !self.up(t) { continue; }
                if self.m(t).v.sub > 0 && !m.has(flag::BYPASSSUB) && ab != Ab::Infiltrator {
                    let v = &mut self.mm(t).v; let x = dmg[i].min(v.sub as u32); v.sub -= x as u16; total += x; subbed[i] = true; continue;
                }
                subbed[i] = false;
                if ate[i] { self.lose_item(t); }
                let tm = self.m(t); let (hp, max) = (tm.hp as u32, tm.stats[0] as u32);
                let mut x = dmg[i].min(hp);
                if x == hp {
                    let dab = self.def_ab(t, h.mold);
                    if tm.v.endure { x = hp - 1; } else if hp == max && dab == Ab::Sturdy { x = hp - 1; } else if hp == max && tm.item == It::FocusSash { x = hp - 1; self.lose_item(t); }
                }
                if self.def_ab(t, h.mold) == Ab::Disguise && !self.m(t).busted { self.mm(t).busted = true; self.chip(t, max / 8); dmg[i] = 0; continue; }
                if x > 0 { self.hurt(t, x); }
                dmg[i] = x; total += x;
                let special = m.cat == Cat::Special;
                let v = &mut self.mm(t).v; v.hurt = v.hurt.saturating_add(x as u16); v.hits_taken = v.hits_taken.saturating_add(1); v.hurt_by = (p as u8, special, x as u16);
            }
            if let Some([a, b]) = m.drain { for i in 0..ts.len() { if dmg[i] > 0 && self.up(p) { let y = (dmg[i] * a as u32 * 2 + b as u32) / (b as u32 * 2); self.heal(p, y); } } }
            // drops on the user, then secondary effects
            if let Some(b) = m.self_boosts { if !m.self_once && n == 0 { self.boost(p, b, p); } }
            if !h.sheer {
                for (i, &t) in ts.iter().enumerate() {
                    if subbed[i] { for s in &m.sec { if let Some(b) = s.self_boosts { if self.chance(K::Sec, p, t, 90 + n, s.chance as u32, 100) { self.boost(p, b, p); } } } continue; }
                    let dab = self.def_ab(t, h.mold); let shield = dab == Ab::ShieldDust || self.m(t).item == It::CovertCloak;
                    for (j, s) in m.sec.iter().enumerate() {
                        if shield && s.self_boosts.is_none() { continue; }
                        if s.chance < 100 && !self.chance(K::Sec, p, t, n * 4 + j as u32, s.chance as u32, 100) { continue; }
                        if let Some(b) = s.self_boosts { self.boost(p, b, p); }
                        if !self.up(t) { continue; }
                        if let Some(b) = s.boosts { self.boost(t, b, p); }
                        if s.status > 0 { self.set_status(t, s.status, p, h.mold); }
                        if s.vol == 1 && dab != Ab::InnerFocus { self.mm(t).v.flinch = true; }
                        if s.vol == 2 { self.confuse(t, p); }
                    }
                    if m.fx == Fx::Fling && !shield && self.up(t) && matches!(self.m(p).item, It::KingsRock) && dab != Ab::InnerFocus { self.mm(t).v.flinch = true; }
                    if m.fx == Fx::DireClaw && !shield && self.up(t) && self.chance(K::Sec, p, t, 50 + n, 30, 100) { let s = [PSN, PAR, SLP][self.roll(K::Dire, p, t, n, 3) as usize]; self.set_status(t, s, p, h.mold); }
                    if m.fx == Fx::TriAttack && !shield && self.up(t) && self.chance(K::Sec, p, t, 50, 20, 100) { let s = [BRN, PAR, FRZ][self.roll(K::Dire, p, t, 0, 3) as usize]; self.set_status(t, s, p, h.mold); }
                }
            }
            if let Some(b) = m.boosts { for &t in ts { if self.up(t) { self.boost(t, b, p); } } }
            for (i, &t) in ts.iter().enumerate() { if !subbed[i] && dmg[i] > 0 {
                self.on_hit(p, t, m, &h, contact, crits[i]);
                if m.fx == Fx::KnockOff && self.m(t).item_ix != u16::MAX && self.m(t).item != It::Stone { self.lose_item(t); }
            } }
            self.update();
        }
        // after the hits
        if m.fx == Fx::Round { self.round = true; }
        if m.fx == Fx::Fling { self.lose_item(p); }
        if let Some([a, b]) = m.recoil { if ab != Ab::RockHead && total > 0 { let x = ((total * a as u32 * 2 + b as u32) / (b as u32 * 2)).max(1); self.chip(p, x); } }
        if m.mind_blown { let x = (self.m(p).stats[0] as u32 + 1) / 2; self.chip(p, x); }
        if m.fx == Fx::Struggle { let x = (self.m(p).stats[0] as u32 + 2) / 4; self.hurt(p, x); }
        if m.boom { let x = self.m(p).hp as u32; self.hurt(p, x); }
        for (i, &t) in ts.iter().enumerate() {
            if !subbed[i] && self.up(t) {
                match m.fx {
                    Fx::MagmaStorm | Fx::ThunderCage | Fx::Infestation | Fx::Whirlpool | Fx::FireSpin if self.m(t).v.trap.0 == 0 => { let x = 5 + self.roll(K::Trap, p, t, 0, 2) as u8; self.mm(t).v.trap = (x, p as u8); }
                    Fx::ThroatChop => self.mm(t).v.throat = 2, Fx::PsychicNoise => if self.m(t).v.healblock == 0 { self.mm(t).v.healblock = 2 }, Fx::SaltCure => self.mm(t).v.salt = true, _ => {}
                }
                if self.m(t).status == FRZ && h.ty == FIRE { self.mm(t).status = 0; }
                if self.ab(t) == Ab::Berserk && before[i] * 2 > self.m(t).stats[0] && self.m(t).hp * 2 <= self.m(t).stats[0] { self.boost1(t, 2, 1); }
                if self.m(t).item == It::EjectButton && self.bench(side(t)).next().is_some() && !self.flag.iter().any(|&x| x) && !self.m(t).v.commanded { self.lose_item(t); self.flag[t] = true; }
                self.emergency(t, before[i]);
                if m.force_switch && self.bench(side(t)).next().is_some() && !self.m(t).v.commanded && self.up(p) { let b: Vec<u8> = self.bench(side(t)).collect(); let to = b[self.roll(K::Pick, p, t, 0, b.len() as u32) as usize]; self.switch(t, to, false); let mut w = [false; 4]; w[t] = true; self.entry(w); }
            }
        }
        if m.fx == Fx::SteelRoller || m.fx == Fx::IceSpinner { self.terrain = Terrain::None; }
        if !self.up(p) { self.emergency(p, hp0); return; }
        if m.self_once { if let Some(b) = m.self_boosts { self.boost(p, b, p); } }
        for (fx, i) in [(Fx::StoneAxe, 0), (Fx::CeaselessEdge, 1)] { if m.fx == fx { let s = &mut self.sides[1 - sd]; if i == 0 { s.rocks = true; } else { s.spikes = (s.spikes + 1).min(3); } } }
        match m.fx {
            Fx::HyperBeam | Fx::GigaImpact => self.mm(p).v.recharge = true, Fx::GlaiveRush => self.mm(p).v.glaive = true,
            Fx::OrderUp if self.m(p).v.commanded => { let i = dex().species[self.m(ally(p)).sp as usize].id.as_str(); let k = if i.contains("droopy") { 1 } else if i.contains("stretchy") { 4 } else { 0 }; self.boost1(p, k, 1); }
            Fx::DoubleShock => { let v = &mut self.mm(p).v; for t in v.types.iter_mut() { if *t == ELECTRIC { *t = NOTYPE; } } }
            Fx::RapidSpin | Fx::MortalSpin => { let s = &mut self.sides[sd]; s.tspikes = 0; s.spikes = 0; s.rocks = false; s.web = false; let v = &mut self.mm(p).v; v.seed = NONE; v.trap.0 = 0; } _ => {}
        }
        if m.has(flag::RECHARGE) { self.mm(p).v.recharge = true; }
        if h.ty == ELECTRIC { self.mm(p).v.charge = false; }
        if total > 0 { match self.m(p).item { It::LifeOrb if !h.sheer => { let x = self.m(p).stats[0] as u32 / 10; self.chip(p, x); } It::ShellBell => { self.heal(p, total / 8); } _ => {} } }
        // KO boosts
        let kos = ts.iter().filter(|&&t| !self.up(t) && t != p).count() as i8;
        if kos > 0 && self.up(p) { match ab { Ab::Moxie => { self.boost1(p, 0, kos); } Ab::BattleBond => { self.boost(p, [1, 0, 1, 0, 1, 0, 0], p); } Ab::Eelevate => { let s = self.m(p).stats; let i = (1..6).rev().max_by_key(|&i| s[i]).unwrap(); self.boost1(p, i - 1, kos); } _ => {} } }
        self.update();
        self.emergency(p, hp0);
        if m.self_switch && done > 0 && self.up(p) && self.bench(sd).next().is_some() && !self.m(p).v.commanded { self.flag[p] = true; }
    }
    fn emergency(&mut self, t: usize, before: u16) {
        if self.up(t) && self.ab(t) == Ab::EmergencyExit { let m = self.m(t); if before * 2 > m.stats[0] && m.hp * 2 <= m.stats[0] && self.bench(side(t)).next().is_some() && !self.flag[t] { self.flag[t] = true; } }
    }
    /// The target's (and its item's) answers to a hit
    fn on_hit(&mut self, p: usize, t: usize, m: &'static Move, h: &Hit, contact: bool, crit: bool) {
        let up = self.up(t); let ab = self.ab(t); let phys = m.cat == Cat::Physical; let max = self.m(p).stats[0] as u32; let _ = crit;
        match ab {
            Ab::RoughSkin if contact => { self.chip(p, max / 8); } Ab::ToxicDebris if phys => { let s = &mut self.sides[1 - side(t)]; s.tspikes = (s.tspikes + 1).min(2); }
            Ab::CursedBody if self.up(p) && self.m(p).v.disable.0 == 0 && self.m(p).v.last < 4 && self.chance(K::Abil, t, p, 1, 3, 10) => { let l = self.m(p).v.last; self.mm(p).v.disable = (4, l); }
            Ab::FlameBody if contact && self.chance(K::Abil, t, p, 2, 3, 10) => { self.set_status(p, BRN, t, false); } Ab::Static if contact && self.chance(K::Abil, t, p, 2, 3, 10) => { self.set_status(p, PAR, t, false); }
            Ab::PoisonPoint if contact && self.chance(K::Abil, t, p, 2, 3, 10) => { self.set_status(p, PSN, t, false); }
            Ab::SpicySpray => { self.set_status(p, BRN, t, false); } Ab::SandSpit => { self.set_weather(Weather::Sand, t); } Ab::SeedSower => { self.set_terrain(Terrain::Grassy, t); } Ab::Gooey if contact => { self.boost(p, [0, 0, 0, 0, -1, 0, 0], t); }
            Ab::EffectSpore if contact && !self.m(p).has_type(GRASS) => { let r = self.roll(K::Abil, t, p, 3, 100); if r < 30 { self.set_status(p, if r < 11 { SLP } else if r < 21 { PAR } else { PSN }, t, false); } }
            _ => {}
        }
        if up {
            match ab {
                Ab::Stamina => { self.boost1(t, 1, 1); } Ab::Justified if h.ty == DARK => { self.boost1(t, 0, 1); } Ab::ThermalExchange if h.ty == FIRE => { self.boost1(t, 0, 1); }
                Ab::WeakArmor if phys => { self.boost(t, [0, -1, 0, 0, 2, 0, 0], t); } Ab::WaterCompaction if h.ty == WATER => { self.boost1(t, 1, 2); } Ab::Rattled if matches!(h.ty, DARK | BUG | GHOST) => { self.boost1(t, 4, 1); }
                Ab::ElectricMotor => self.mm(t).v.charge = true, _ => {}
            }
            if self.eff(h.ty, t) > 0 && self.m(t).item == It::WeaknessPolicy { self.lose_item(t); self.boost(t, [2, 0, 2, 0, 0, 0, 0], t); }
            if self.ab(p) == Ab::PoisonTouch && contact && self.chance(K::Abil, p, t, 4, 3, 10) { self.set_status(t, PSN, p, false); }
            if self.m(p).item == It::KingsRock && m.sec.iter().all(|s| s.vol != 1) && self.chance(K::Abil, p, t, 5, 1, 10) { self.mm(t).v.flinch = true; }
        }
        if m.fx == Fx::BugBite && self.up(p) && self.m(t).item_ix != u16::MAX && dex().items[self.m(t).item_ix as usize].id.ends_with("berry") {
            let it = self.m(t).item; self.lose_item(t);
            match it { It::SitrusBerry => { self.heal(p, max / 4); } It::LumBerry => { self.mm(p).status = 0; self.mm(p).v.conf = 0; } _ => {} }
        }
        if contact && !self.done[t] && matches!(self.queue[t], Act::Move { slot, .. } if self.mv(t, slot).fx == Fx::BeakBlast) { self.set_status(p, BRN, t, false); }
        match self.m(t).item { It::RockyHelmet if contact => { self.chip(p, max / 6); } It::AirBalloon => self.lose_item(t), _ => {} }
        if !self.up(t) && self.m(t).v.dbond && self.up(p) && side(p) != side(t) { let x = self.m(p).hp as u32; self.hurt(p, x); }
    }
    /// Moves on the user, its side or the field
    fn status_field(&mut self, p: usize, m: &'static Move) -> bool {
        let s = side(p); let a = ally(p); let max = self.m(p).stats[0] as u32; let clay = self.m(p).item == It::LightClay; let long = if clay { 8 } else { 5 };
        match m.fx {
            Fx::Protect | Fx::Detect | Fx::SpikyShield | Fx::BanefulBunker | Fx::KingsShield => { self.mm(p).v.protect = m.fx; true } Fx::Endure => { self.mm(p).v.endure = true; true }
            Fx::WideGuard => { let x = &mut self.sides[s].wide; !std::mem::replace(x, true) } Fx::QuickGuard => { let x = &mut self.sides[s].quick; !std::mem::replace(x, true) }
            Fx::Tailwind => { let x = &mut self.sides[s].tailwind; if *x > 0 { false } else { *x = 4; true } }
            Fx::Reflect => { let x = &mut self.sides[s].reflect; if *x > 0 { false } else { *x = long; true } } Fx::LightScreen => { let x = &mut self.sides[s].lscreen; if *x > 0 { false } else { *x = long; true } }
            Fx::AuroraVeil => { let x = &mut self.sides[s].veil; if *x > 0 { false } else { *x = long; true } }
            Fx::TrickRoom => { self.tr = if self.tr > 0 { 0 } else { 5 }; true }
            Fx::FollowMe | Fx::RagePowder => { self.mm(p).v.follow = m.fx; true }
            Fx::Haze => { for q in 0..4 { if self.up(q) { self.mm(q).v.boosts = [0; 7]; } } true }
            Fx::Substitute => { let q = max / 4; let mm = self.mm(p); if mm.v.sub > 0 || (mm.hp as u32) <= q || q == 0 { return false; } mm.hp -= q as u16; mm.v.sub = q as u16; mm.v.trap.0 = 0; self.update(); true }
            Fx::PerishSong => { let mut any = false; for q in 0..4 { if self.up(q) && self.m(q).v.perish == 0 && (q == p || !matches!(self.ab(q), Ab::Soundproof | Ab::GoodAsGold)) { self.mm(q).v.perish = 4; any = true; } } any }
            Fx::ClangorousSoul => { if self.m(p).hp as u32 * 100 <= max * 33 || !self.boost(p, [1, 1, 1, 1, 1, 0, 0], p) { return false; } self.hurt(p, max * 33 / 100); true }
            Fx::Roost => { if self.heal(p, (max + 1) / 2) == 0 { return false; } self.mm(p).v.roost = true; true }
            Fx::Moonlight | Fx::MorningSun | Fx::Synthesis => { let w = self.user_weather(p); let x = match w { Weather::None => max / 2, Weather::Sun => modify(max, 2732), _ => max / 4 }; self.heal(p, x) > 0 }
            Fx::ShoreUp => { let x = if self.weather() == Weather::Sand { modify(max, 2732) } else { max / 2 }; self.heal(p, x) > 0 }
            Fx::LifeDew => { let mut ok = self.heal(p, (max + 2) / 4) > 0; if self.up(a) { let y = self.m(a).stats[0] as u32; ok |= self.heal(a, (y + 2) / 4) > 0; } ok }
            Fx::Rest => { let mm = self.mm(p); if mm.hp as u32 == max || mm.status == SLP || matches!(mm.v.ab, Ab::Insomnia | Ab::VitalSpirit | Ab::PurifyingSalt) { return false; } mm.status = 0; if !self.can_status(p, SLP, p, false) { return false; } let mm = self.mm(p); mm.status = SLP; mm.ctr = 3; mm.hp = max as u16; true }
            Fx::BellyDrum => { if self.m(p).hp as u32 <= max / 2 || self.m(p).v.boosts[0] >= 6 { return false; } self.hurt(p, max / 2); self.boost1(p, 0, 12); true }
            Fx::Imprison => { let v = &mut self.mm(p).v; !std::mem::replace(&mut v.imprison, true) } Fx::DestinyBond => { let v = &mut self.mm(p).v; !std::mem::replace(&mut v.dbond, true) }
            Fx::AllySwitch => { if !self.up(a) { return false; } let t = self.turn; let v = &mut self.mm(p).v; let c = if v.aswitch.1 + 1 >= t && v.aswitch.1 > 0 { v.aswitch.0 } else { 1 }; if !self.chance(K::Stall, p, p, 1, 1, c as u32) { self.mm(p).v.aswitch = (1, 0); return false; } self.mm(p).v.aswitch = (c.min(81) * 3, t); self.sides[s].act.swap(0, 1); self.queue.swap(p, a); self.done.swap(p, a); self.flag.swap(p, a); true }
            Fx::SunnyDay => self.set_weather(Weather::Sun, p), Fx::RainDance => self.set_weather(Weather::Rain, p), Fx::SandStorm => self.set_weather(Weather::Sand, p), Fx::SnowScape => self.set_weather(Weather::Snow, p),
            Fx::ChillyReception => { self.set_weather(Weather::Snow, p); if self.bench(s).next().is_some() { self.flag[p] = true; } true }
            Fx::GrassyTerrain => self.set_terrain(Terrain::Grassy, p), Fx::ElectricTerrain => self.set_terrain(Terrain::Electric, p),
            Fx::PsychicTerrain => self.set_terrain(Terrain::Psychic, p), Fx::MistyTerrain => self.set_terrain(Terrain::Misty, p),
            Fx::NoRetreat => { if self.m(p).v.trapped { return false; } self.mm(p).v.trapped = true; self.boost(p, [1, 1, 1, 1, 1, 0, 0], p) }
            Fx::Growth => { let x = if self.user_weather(p) == Weather::Sun { 2 } else { 1 }; self.boost(p, [x, 0, x, 0, 0, 0, 0], p) }
            Fx::Curse => self.boost(p, [1, 1, 0, 0, -1, 0, 0], p),
            Fx::ToxicSpikes => { let x = &mut self.sides[1 - s].tspikes; if *x >= 2 { false } else { *x += 1; true } } Fx::Spikes => { let x = &mut self.sides[1 - s].spikes; if *x >= 3 { false } else { *x += 1; true } }
            Fx::StealthRock => !std::mem::replace(&mut self.sides[1 - s].rocks, true), Fx::StickyWeb => !std::mem::replace(&mut self.sides[1 - s].web, true),
            Fx::BatonPass => { if self.bench(s).next().is_none() { return false; } self.flag[p] = true; true } Fx::Charge => { self.mm(p).v.charge = true; self.boost1(p, 3, 1); true }
            Fx::Counter | Fx::MirrorCoat => { let (by, special, x) = self.m(p).v.hurt_by; if by == NONE || self.m(p).v.hurt == 0 || special != (m.fx == Fx::MirrorCoat) || !self.up(by as usize) || side(by as usize) == s { return false; } self.hurt(by as usize, x as u32 * 2); true }
            _ => {
                let mut ok = false;
                if let Some(b) = m.boosts { ok |= self.boost(p, b, p); if m.target == Target::Allies && self.up(a) { ok |= self.boost(a, b, p); } }
                if let Some([x, y]) = m.heal { ok |= self.heal(p, (max * x as u32 + y as u32 / 2) / y as u32) > 0; }
                ok
            }
        }
    }
    /// Status moves aimed at one Pokémon
    fn status_target(&mut self, p: usize, t: usize, m: &'static Move, h: &Hit) -> bool {
        let sub = t != p && self.m(t).v.sub > 0 && !m.has(flag::BYPASSSUB) && self.ab(p) != Ab::Infiltrator;
        if sub { return false; }
        let moved = self.done[t] || !matches!(self.queue[t], Act::Move { .. }); let max = self.m(t).stats[0] as u32;
        match m.fx {
            Fx::HelpingHand => { if self.done[t] && !self.m(t).v.fresh { return false; } self.mm(t).v.help += 1; true }
            Fx::Encore => {
                let v = self.m(t).v; if v.encore.0 > 0 || v.last >= 4 || self.mv(t, v.last).has(flag::FAILENCORE) || self.aroma(t) { return false; }
                self.mm(t).v.encore = (if moved { 4 } else { 3 }, v.last);
                if !moved && self.m(t).item != It::MentalHerb { if let Act::Move { slot, mega, .. } = self.queue[t] { if slot != v.last { let f = foes(t); let q = f[self.roll(K::Target, t, t, 2, 2) as usize]; self.queue[t] = Act::Move { slot: v.last, target: q as u8, mega }; } } }
                true
            }
            Fx::Taunt => { let v = self.m(t).v; if v.taunt > 0 || v.ab == Ab::Oblivious { return false; } self.mm(t).v.taunt = if moved && !v.fresh { 4 } else { 3 }; true }
            Fx::Disable => { let v = self.m(t).v; if v.disable.0 > 0 || v.last >= 4 { return false; } self.mm(t).v.disable = (if moved { 5 } else { 4 }, v.last); true }
            Fx::Yawn => { if self.m(t).v.yawn > 0 || !self.can_status(t, SLP, p, h.mold) { return false; } self.mm(t).v.yawn = 2; true }
            Fx::StrengthSap => { if self.m(t).v.boosts[0] == -6 { return false; } let x = boosted(self.m(t).stats[1] as u32, self.m(t).v.boosts[0]); self.boost(t, [-1, 0, 0, 0, 0, 0, 0], p); self.heal(p, x); true }
            Fx::Trick => { let (x, y) = (self.m(t), self.m(p)); if x.item == It::Stone || y.item == It::Stone || (x.item_ix == u16::MAX && y.item_ix == u16::MAX) { return false; } let (i, j) = ((x.item, x.item_ix), (y.item, y.item_ix)); self.lose_item(t); self.lose_item(p); { let q = self.mm(t); q.item = j.0; q.item_ix = j.1; } { let q = self.mm(p); q.item = i.0; q.item_ix = i.1; } self.update(); true }
            Fx::PartingShot => { let ok = self.boost(t, [-1, 0, -1, 0, 0, 0, 0], p); if (ok || self.ab(t) == Ab::MirrorArmor) && self.bench(side(p)).next().is_some() && !self.m(p).v.commanded { self.flag[p] = true; } ok }
            Fx::HealPulse => self.heal(t, (max + 1) / 2) > 0,
            Fx::LeechSeed => { if self.m(t).has_type(GRASS) || self.m(t).v.seed != NONE { return false; } self.mm(t).v.seed = p as u8; true }
            Fx::SkillSwap => { let (x, y) = (self.ab(t), self.ab(p)); if [x, y].iter().any(|z| matches!(z, Ab::Commander | Ab::Disguise | Ab::StanceChange | Ab::ZeroToHero | Ab::BattleBond)) { return false; } self.mm(t).v.ab = y; self.mm(p).v.ab = x; self.ability_start(p, false); self.ability_start(t, false); true }
            Fx::PsychUp => { self.mm(p).v.boosts = self.m(t).v.boosts; true } Fx::Soak => { self.mm(t).v.types = [WATER, NOTYPE]; true } Fx::WorrySeed => { self.mm(t).v.ab = Ab::Insomnia; self.update(); true }
            Fx::PainSplit => { let x = (self.m(t).hp as u32 + self.m(p).hp as u32) / 2; for q in [p, t] { let mm = self.mm(q); mm.hp = (x as u16).min(mm.stats[0]).max(1); } true }
            Fx::Memento => { self.boost(t, [-2, 0, -2, 0, 0, 0, 0], p); let x = self.m(p).hp as u32; self.hurt(p, x); true } Fx::Defog => { self.boost(t, [0, 0, 0, 0, 0, 0, -1], p); let s = &mut self.sides[side(t)]; s.reflect = 0; s.lscreen = 0; s.veil = 0; self.terrain = Terrain::None; true }
            Fx::Curse => { let f = if side(t) == side(p) { let f = foes(p)[self.roll(K::Target, p, p, 1, 2) as usize]; if self.up(f) { f } else { ally(f) } } else { t }; if !self.up(f) || self.m(f).v.curse { return false; } let x = self.m(p).stats[0] as u32 / 2; self.hurt(p, x); self.mm(f).v.curse = true; self.update(); true }
            Fx::AfterYou | Fx::Quash => false,
            _ => {
                let mut ok = false;
                if let Some(b) = m.boosts { ok |= self.boost(t, b, p); }
                if m.status > 0 { ok |= !(m.ty == ELECTRIC && self.immune(ELECTRIC, p, t)) && self.set_status(t, m.status, p, h.mold); }
                if m.confuses { ok |= self.confuse(t, p); }
                if let Some([x, y]) = m.heal { ok |= self.heal(t, (max * x as u32 + y as u32 / 2) / y as u32) > 0; }
                if m.force_switch && self.bench(side(t)).next().is_some() && !self.m(t).v.commanded { let b: Vec<u8> = self.bench(side(t)).collect(); let to = b[self.roll(K::Pick, p, t, 0, b.len() as u32) as usize]; self.switch(t, to, false); let mut w = [false; 4]; w[t] = true; self.entry(w); ok = true; }
                ok
            }
        }
    }
    fn aroma(&self, _t: usize) -> bool { false }

    // ---- a turn

    fn check_win(&mut self) -> bool {
        if self.over() { return true; }
        let out = [0, 1].map(|s| self.sides[s].mons[..self.sides[s].n as usize].iter().all(|m| m.hp == 0));
        if out[0] && out[1] { self.winner = self.last_faint; } else if out[0] { self.winner = 1; } else if out[1] { self.winner = 0; }
        self.over()
    }
    /// Pivots and forced exits, once the action that caused them is over
    fn after_action(&mut self, r: &mut dyn Replacer) {
        self.white_herb();
        if self.check_win() { return; }
        while let Some(p) = (0..4).find(|&p| self.flag[p]) {
            self.flag[p] = false;
            if !self.up(p) || self.bench(side(p)).next().is_none() { continue; }
            let pass = matches!(self.queue[p], Act::Move { slot, .. } if self.mv(p, slot).fx == Fx::BatonPass);
            let to = r.replace(self, p); if to == NONE { continue; }
            self.switch(p, to, pass); let mut w = [false; 4]; w[p] = true; self.entry(w);
            if self.check_win() { return; }
        }
    }
    /// A switch in the middle of a turn: these moves are still to come after it (`Pass`: that Pokémon has had its turn)
    pub fn still_to_come(&mut self, acts: [Act; 4]) { self.queue = acts; self.done = acts.map(|a| a == Act::Pass); self.mid = true; }
    /// The same, from inside a turn (what a `Replacer` is shown)
    pub fn halfway(&mut self) { self.mid = true; }
    /// The Pokémon named come in for slots that wait for one, the turn is played out if it was under way, and the next is ready to be chosen
    pub fn send(&mut self, picks: [u8; 4], r: &mut dyn Replacer) {
        self.flag = [false; 4]; let mut w = [false; 4]; for p in 0..4 { if picks[p] != NONE { self.switch(p, picks[p], false); w[p] = true; } } let mid = std::mem::take(&mut self.mid);
        if !mid { for p in 0..4 { if self.id(p) != NONE && !self.up(p) { self.sides[p >> 1].act[p & 1] = NONE; } } }
        self.entry(w); self.after_action(r); if self.over() { return; } if mid { self.moves(r); } else { self.fill(r); }
    }
    pub fn play_turn(&mut self, acts: [Act; 4], r: &mut dyn Replacer) {
        self.queue = acts; self.flag = [false; 4]; self.round = false;
        for p in 0..4 { self.done[p] = !self.up(p) || acts[p] == Act::Pass; }
        // switches, fastest first
        loop {
            let next = (0..4).filter(|&p| !self.done[p] && matches!(self.queue[p], Act::Switch(_))).max_by_key(|&p| self.aspeed(p) * 8 + self.roll(K::Tie, p, p, 0, 4) as i32);
            let Some(p) = next else { break };
            if let Act::Switch(to) = self.queue[p] { self.done[p] = true; if self.sides[side(p)].mons[to as usize].hp > 0 && !self.sides[side(p)].act.contains(&to) { self.switch(p, to, false); let mut w = [false; 4]; w[p] = true; self.entry(w); self.after_action(r); if self.over() { return; } } }
        }
        // Mega Evolutions
        let mut megas: Vec<usize> = (0..4).filter(|&p| !self.done[p] && matches!(self.queue[p], Act::Move { mega: true, .. }) && self.can_mega(p)).collect();
        megas.sort_by_key(|&p| -(self.aspeed(p) * 8 + self.roll(K::Tie, p, p, 0, 4) as i32));
        for p in megas { if self.can_mega(p) { self.mega(p); } }
        self.moves(r);
    }
    /// The moves of a turn and its end; the order is worked out again after each move
    fn moves(&mut self, r: &mut dyn Replacer) {
        loop {
            let mut best: Option<((i32, i32), usize)> = None;
            for p in 0..4 {
                if self.done[p] || !self.up(p) { continue; }
                if let Act::Move { slot, .. } = self.queue[p] { let k = (self.priority(p, self.mv(p, slot)), self.aspeed(p) * 8 + self.roll(K::Tie, p, p, 2, 4) as i32); if best.map_or(false, |b| k == b.0) { self.ties += 1; } if best.map_or(true, |b| k > b.0) { best = Some((k, p)); } }
            }
            let Some((_, p)) = best else { break };
            self.done[p] = true;
            if let Act::Move { slot, target, .. } = self.queue[p] { self.run_move(p, slot, target); }
            self.update(); self.after_action(r);
            if self.over() { return; }
        }
        let sp = [0, 1, 2, 3].map(|p| if self.up(p) { self.aspeed(p) } else { i32::MIN + p as i32 }); if (0..4).any(|a| (0..a).any(|b| sp[a] == sp[b])) { self.ties += 1; }
        self.residual(r);
        if self.over() { return; }
        // replacements come in together
        let mut w = [false; 4];
        for s in 0..2 { for i in 0..2 { let p = s * 2 + i; if !self.up(p) { if self.id(p) != NONE && self.bench(s).next().is_some() { let to = r.replace(self, p); if to != NONE { self.switch(p, to, false); w[p] = true; } else { self.sides[s].act[i] = NONE; } } else { self.sides[s].act[i] = NONE; } } } }
        self.turn += 1;
        if w.iter().any(|&x| x) { self.entry(w); self.after_action(r); if !self.over() { self.fill(r); } }
        for p in 0..4 { if self.id(p) != NONE { let v = &mut self.mm(p).v; if !w[p] { v.fresh = false; } v.protect = Fx::None; v.endure = false; v.flinch = false; v.help = 0; v.follow = Fx::None; v.roost = false; v.hurt = 0; v.hurt_by = (NONE, false, 0); v.failed = v.failed_now; v.failed_now = false; } }
        for s in &mut self.sides { s.wide = false; s.quick = false; }
    }
    /// Slots that hazards emptied again
    fn fill(&mut self, r: &mut dyn Replacer) {
        for _ in 0..4 {
            let mut w = [false; 4];
            for p in 0..4 { if self.id(p) != NONE && !self.up(p) { if self.bench(side(p)).next().is_some() { let to = r.replace(self, p); self.switch(p, to, false); w[p] = true; } else { self.sides[side(p)].act[p & 1] = NONE; } } }
            if !w.iter().any(|&x| x) { return; }
            self.entry(w); if self.check_win() { return; }
        }
    }
    fn residual(&mut self, r: &mut dyn Replacer) {
        let (o, n) = self.order(); let o = &o[..n];
        let mut hp0 = [0u16; 4]; for &p in o { hp0[p] = self.m(p).hp; }
        // weather
        if self.wt > 0 { self.wt -= 1; if self.wt == 0 { self.weather = Weather::None; } }
        let w = self.weather();
        for &p in o { if !self.up(p) { continue; } let m = self.m(p); let max = m.stats[0] as u32;
            match (w, m.v.ab) {
                (Weather::Sand, ab) if !m.has_type(ROCK) && !m.has_type(GROUND) && !m.has_type(STEEL) && !matches!(ab, Ab::SandRush | Ab::SandForce | Ab::SandVeil | Ab::Overcoat) && m.item != It::SafetyGoggles => { self.chip(p, max / 16); }
                (Weather::Rain, Ab::RainDish) | (Weather::Snow, Ab::IceBody) => { self.heal(p, max / 16); } (Weather::Rain, Ab::DrySkin) => { self.heal(p, max / 8); } (Weather::Sun, Ab::SolarPower | Ab::DrySkin) => { self.chip(p, max / 8); } _ => {}
            } }
        self.update(); if self.check_win() { return; }
        for &p in o { if self.up(p) { if self.terrain == Terrain::Grassy && self.grounded(p) && !self.m(p).v.hidden { let x = self.m(p).stats[0] as u32 / 16; self.heal(p, x); }
            if self.ab(p) == Ab::ShedSkin && self.m(p).status > 0 && self.chance(K::Abil, p, p, 8, 33, 100) { self.mm(p).status = 0; }
            if self.ab(p) == Ab::Healer { let a = ally(p); if self.up(a) && self.m(a).status > 0 && self.chance(K::Abil, p, p, 9, 1, 2) { self.mm(a).status = 0; } }
            let x = self.m(p).stats[0] as u32 / 16; if self.m(p).item == It::Leftovers || (self.m(p).item == It::BlackSludge && self.m(p).has_type(POISON)) { self.heal(p, x); } } }
        for &p in o { if self.up(p) && self.m(p).v.seed != NONE { let q = self.m(p).v.seed as usize; if self.up(q) { let x = self.m(p).stats[0] as u32 / 8; let d = self.chip(p, x); if d > 0 { self.heal(q, d as u32); } } } }
        self.update(); if self.check_win() { return; }
        for &p in o { if !self.up(p) { continue; } let m = self.m(p); let max = m.stats[0] as u32;
            match m.status { PSN | TOX if m.v.ab == Ab::PoisonHeal => { self.heal(p, max / 8); } PSN => { self.chip(p, max / 8); } TOX => { let c = (m.ctr + 1).min(15); self.mm(p).ctr = c; self.chip(p, (max / 16).max(1) * c as u32); } BRN => { self.chip(p, max / 16); } _ => {} } }
        for &p in o { if self.up(p) && self.m(p).v.curse { let x = self.m(p).stats[0] as u32 / 4; self.chip(p, x); } }
        for &p in o { if self.up(p) && self.m(p).v.trap.0 > 0 { let v = &mut self.mm(p).v; v.trap.0 -= 1; if v.trap.0 > 0 { let x = self.m(p).stats[0] as u32 / 8; self.chip(p, x); } } }
        for &p in o { if self.up(p) && self.m(p).v.salt { let m = self.m(p); let x = m.stats[0] as u32 / if m.has_type(WATER) || m.has_type(STEEL) { 8 } else { 16 }; self.chip(p, x); } }
        self.update(); if self.check_win() { return; }
        for &p in o { if self.up(p) { let v = &mut self.mm(p).v; v.taunt = v.taunt.saturating_sub(1); v.encore.0 = v.encore.0.saturating_sub(1); v.disable.0 = v.disable.0.saturating_sub(1); v.healblock = v.healblock.saturating_sub(1); v.throat = v.throat.saturating_sub(1); v.slow = v.slow.saturating_sub(1);
            if v.yawn > 0 { v.yawn -= 1; if v.yawn == 0 { self.set_status(p, SLP, p, false); } } } }
        for &p in o { if self.up(p) && self.m(p).v.perish > 0 { let v = &mut self.mm(p).v; v.perish -= 1; if v.perish == 0 { let x = self.m(p).hp as u32; self.hurt(p, x); } } }
        if self.check_win() { return; }
        for s in &mut self.sides { s.reflect = s.reflect.saturating_sub(1); s.lscreen = s.lscreen.saturating_sub(1); s.tailwind = s.tailwind.saturating_sub(1); s.veil = s.veil.saturating_sub(1); }
        self.tr = self.tr.saturating_sub(1); if self.tt > 0 { self.tt -= 1; if self.tt == 0 { self.terrain = Terrain::None; } }
        for &p in o { if !self.up(p) { continue; }
            match self.ab(p) { Ab::SpeedBoost if self.m(p).v.acts > 0 || !self.m(p).v.fresh => { self.boost1(p, 4, 1); }
                Ab::Moody => { let b = self.m(p).v.boosts; let ups: Vec<usize> = (0..5).filter(|&i| b[i] < 6).collect(); let mut x = [0i8; 7]; let mut up = 9; if !ups.is_empty() { up = ups[self.roll(K::Abil, p, p, 6, ups.len() as u32) as usize]; x[up] = 2; } let dn: Vec<usize> = (0..5).filter(|&i| b[i] > -6 && i != up).collect(); if !dn.is_empty() { x[dn[self.roll(K::Abil, p, p, 7, dn.len() as u32) as usize]] = -1; } self.boost(p, x, p); } _ => {} }
            match self.m(p).item { It::ToxicOrb => { self.set_status(p, TOX, p, false); } It::FlameOrb => { self.set_status(p, BRN, p, false); } _ => {} } }
        self.update();
        for &p in o { self.emergency(p, hp0[p]); }
        self.after_action(r);
    }
}
fn type_item(i: It) -> u8 {
    match i { It::DragonFang => DRAGON, It::FairyFeather => FAIRY, It::MiracleSeed => GRASS, It::MysticWater => WATER, It::Magnet => ELECTRIC, It::Charcoal => FIRE, It::BlackGlasses => DARK, It::SharpBeak => FLYING, It::MetalCoat => STEEL,
        It::NeverMeltIce => ICE, It::SoftSand => GROUND, It::SilkScarf => NORMAL, It::SpellTag => GHOST, It::TwistedSpoon => PSYCHIC, It::PoisonBarb => POISON, It::HardStone => ROCK, It::SilverPowder => BUG, It::BlackBelt => FIGHTING, _ => 254 }
}
fn resist_type(i: It) -> u8 {
    match i { It::ShucaBerry => GROUND, It::ChopleBerry => FIGHTING, It::ColburBerry => DARK, It::OccaBerry => FIRE, It::RindoBerry => GRASS, It::KasibBerry => GHOST, It::HabanBerry => DRAGON, It::PasshoBerry => WATER, It::RoseliBerry => FAIRY,
        It::BabiriBerry => STEEL, It::ChartiBerry => ROCK, It::WacanBerry => ELECTRIC, It::YacheBerry => ICE, It::KebiaBerry => POISON, It::CobaBerry => FLYING, It::PayapaBerry => PSYCHIC, It::TangaBerry => BUG, It::ChilanBerry => NORMAL, _ => 254 }
}
