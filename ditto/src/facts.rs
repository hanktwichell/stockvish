//! What a set can do, worked out once per set (`Card`), and quick live estimates from it: damage, Speed, who moves
//! first. The search calls these tens of thousands of times a second, so everything static is in the card.
use std::sync::OnceLock;
use vgc::dex::*;
use vgc::ids::ids;
use vgc::sim::damage::{resist_berry, type_boost_item};
use vgc::state::*;

#[derive(Copy, Clone, Debug, PartialEq)]
pub enum Var { No, UserHp, LowHp, Weight, WeightRatio, SpeedUp, SpeedDown, Boosts, FoeHp, Hex, Acro, KnockOff, Facade, Weather, Faint, Terrain(u8), RageFist, Fixed(u16), HalfHp, FoulPlay, BodyPress, Quake, Solar, Pulse, Expand, Tantrum, Endeavor, Darkest, Gambit, FreezeDry }

/// One attack or status move of a set, with everything the set itself does to its power.
#[derive(Copy, Clone, Debug)]
pub struct Atk {
    pub id: MoveId,
    pub damaging: bool,
    pub typ: u8,
    pub phys: bool,
    /// Which defence it hits.
    pub vs_def: bool,
    pub power: f32,
    pub fin: f32,
    pub spread: bool,
    pub hits_ally: bool,
    pub priority: i8,
    pub acc: f32,
    pub var: Var,
    pub contact: bool,
    pub sound: bool,
    pub bullet: bool,
    pub tinted: bool,
    pub se_boost: f32,
    pub multi: bool,
    pub ignores_ability: bool,
    pub scrappy: bool,
    pub gale: bool,
    pub crit: bool,
}
impl Atk {
    const NONE: Atk = Atk { id: 0, damaging: false, typ: 0, phys: false, vs_def: false, power: 0.0, fin: 1.0, spread: false, hits_ally: false, priority: 0, acc: 1.0, var: Var::No, contact: false, sound: false, bullet: false, tinted: false, se_boost: 1.0, multi: false, ignores_ability: false, scrappy: false, gale: false, crit: false };
}

/// What a set can do, apart from the battle's state.
#[derive(Clone, Debug)]
pub struct Card {
    pub key: u64,
    pub atk: [Atk; 4],
    pub n: u8,
    /// Damage multiplier by attacking type (type chart, immunities by ability, resist berry); the raw chart too.
    pub eff: [f32; 20],
    pub chart: [f32; 20],
    pub berry: Option<u8>,
    pub def_mult: [f32; 2],
    pub atk_mult: [f32; 2],
    pub ground: bool,
    pub full_half: bool,
    pub contact_mult: f32,
    pub sound_mult: f32,
    pub se_cut: f32,
    pub soundproof: bool,
    pub bulletproof: bool,
    pub wall: bool,
    pub unaware: bool,
    pub friend_guard: bool,
    pub guts: bool,
    pub one_hit: bool,
    pub weight: f32,
    pub ability: AbilityId,
    pub item: ItemId,
    pub prankster: bool,
    pub aura: u8,
    pub pinch: Option<u8>,
    pub sand_spd: bool,
    pub snow_def: bool,
    pub protean: bool,
}

struct Names { ab: Vec<String>, it: Vec<String> }
fn names() -> &'static Names {
    static N: OnceLock<Names> = OnceLock::new();
    N.get_or_init(|| { let d = dex(); Names { ab: d.abilities.iter().map(|a| a.id.clone()).collect(), it: d.items.iter().map(|a| a.id.clone()).collect() } })
}

#[inline]
fn mix(h: u64, x: u64) -> u64 { (h ^ x).wrapping_mul(0x9E3779B97F4A7C15).rotate_left(29) }
/// A set's key as it stands now (its item may be gone, its forme changed).
#[inline]
pub fn key(m: &Mon) -> u64 {
    let mut h = mix(0x51A3, m.species as u64 | (m.item as u64) << 16 | (m.ability as u64) << 32 | (m.nmoves as u64) << 48);
    h = mix(h, m.moves[0] as u64 | (m.moves[1] as u64) << 16 | (m.moves[2] as u64) << 32 | (m.moves[3] as u64) << 48);
    h = mix(h, m.stats[1] as u64 | (m.stats[2] as u64) << 10 | (m.stats[3] as u64) << 20 | (m.stats[4] as u64) << 30 | (m.stats[5] as u64) << 40 | (m.maxhp as u64) << 50);
    mix(h, m.types[0] as u64 | (m.types[1] as u64) << 8 | (m.added_type as u64) << 16 | (m.can_mega.is_some() as u64) << 24 | (m.weight_hg as u64) << 32)
}

fn var_of(id: &str) -> Var {
    match id {
        "eruption" | "waterspout" | "dragonenergy" => Var::UserHp,
        "flail" | "reversal" => Var::LowHp,
        "grassknot" | "lowkick" => Var::Weight,
        "heatcrash" | "heavyslam" => Var::WeightRatio,
        "electroball" => Var::SpeedUp,
        "gyroball" => Var::SpeedDown,
        "storedpower" | "powertrip" => Var::Boosts,
        "crushgrip" | "hardpress" => Var::FoeHp,
        "hex" | "infernalparade" => Var::Hex,
        "acrobatics" => Var::Acro,
        "knockoff" => Var::KnockOff,
        "facade" => Var::Facade,
        "weatherball" => Var::Weather,
        "lastrespects" => Var::Faint,
        "risingvoltage" => Var::Terrain(1),
        "ragefist" => Var::RageFist,
        "superfang" | "naturesmadness" | "ruination" => Var::HalfHp,
        "foulplay" => Var::FoulPlay,
        "bodypress" => Var::BodyPress,
        "earthquake" | "bulldoze" => Var::Quake,
        "solarbeam" | "solarblade" => Var::Solar,
        "terrainpulse" => Var::Pulse,
        "expandingforce" => Var::Expand,
        "stompingtantrum" | "temperflare" => Var::Tantrum,
        "endeavor" => Var::Endeavor,
        "finalgambit" => Var::Gambit,
        "freezedry" => Var::FreezeDry,
        "darkestlariat" | "sacredsword" | "chipaway" => Var::Darkest,
        _ => Var::No,
    }
}

impl Card {
    pub fn new(m: &Mon) -> Card {
        let d = dex();
        let nm = names();
        let ab = if m.vol.ability_suppressed { "" } else { nm.ab[m.ability as usize].as_str() };
        let it = if ab == "klutz" { "" } else { nm.it[m.item as usize].as_str() };
        let mut c = Card {
            key: key(m), atk: [Atk::NONE; 4], n: m.nmoves, eff: [1.0; 20], chart: [1.0; 20], berry: resist_berry(m.item).map(|t| t as u8),
            def_mult: [1.0; 2], atk_mult: [1.0; 2], ground: false, full_half: matches!(ab, "multiscale" | "shadowshield"), contact_mult: if matches!(ab, "fluffy" | "auraguard") { 0.5 } else { 1.0 },
            sound_mult: if ab == "punkrock" { 0.5 } else { 1.0 },
            se_cut: if matches!(ab, "filter" | "solidrock" | "prismarmor") { 0.75 } else { 1.0 }, soundproof: ab == "soundproof", bulletproof: ab == "bulletproof",
            wall: matches!(ab, "armortail" | "queenlymajesty" | "dazzling"), unaware: ab == "unaware", friend_guard: ab == "friendguard", guts: ab == "guts",
            one_hit: it == "focussash" || ab == "sturdy" || ab == "disguise", weight: m.weight_hg as f32 / 10.0, ability: m.ability, item: m.item, prankster: ab == "prankster",
            aura: if ab == "fairyaura" { 1 } else { 0 },
            pinch: match ab { "blaze" => Some(Type::Fire as u8), "torrent" => Some(Type::Water as u8), "overgrow" => Some(Type::Grass as u8), "swarm" => Some(Type::Bug as u8), _ => None },
            sand_spd: m.types.contains(&Type::Rock), snow_def: m.types.contains(&Type::Ice), protean: matches!(ab, "protean" | "libero"),
        };
        let all = all_types();
        for t in all {
            let mut x = 1.0f32;
            for dt in m.cur_types() { if dt == Type::Typeless { continue; } match d.type_mod(t, dt) { None => x = 0.0, Some(k) => x *= 2f32.powi(k as i32) } }
            c.chart[t as usize] = x;
            use Type::*;
            let k = match (ab, t) {
                ("levitate", Ground) | ("eelevate", Ground) | ("eartheater", Ground) | ("flashfire", Fire) | ("waterabsorb", Water) | ("dryskin", Water) | ("stormdrain", Water) | ("voltabsorb", Electric) | ("lightningrod", Electric) | ("motordrive", Electric) | ("sapsipper", Grass) => 0.0,
                ("thickfat", Fire) | ("thickfat", Ice) | ("heatproof", Fire) | ("waterbubble", Fire) | ("purifyingsalt", Ghost) => 0.5,
                ("dryskin", Fire) => 1.25, ("fluffy", Fire) => 2.0, _ => 1.0,
            };
            let k = if it == "airballoon" && t == Ground { 0.0 } else { k };
            c.eff[t as usize] = x * k;
        }
        c.ground = !m.has_type(Type::Flying) && !matches!(ab, "levitate" | "eelevate") && it != "airballoon";
        if ab == "furcoat" { c.def_mult[0] *= 2.0 }
        if ab == "icescales" { c.def_mult[1] *= 2.0 }
        if it == "assaultvest" { c.def_mult[1] *= 1.5 }
        if ab == "hugepower" || ab == "purepower" { c.atk_mult[0] *= 2.0 }
        if ab == "hustle" { c.atk_mult[0] *= 1.5 }
        if it == "choiceband" { c.atk_mult[0] *= 1.5 }
        if it == "choicespecs" { c.atk_mult[1] *= 1.5 }
        if it == "lightball" { c.atk_mult = c.atk_mult.map(|x| x * 2.0) }
        for i in 0..m.nmoves as usize { c.atk[i] = attack(m, m.moves[i], ab, it) }
        c
    }
}

pub fn all_types() -> [Type; 20] {
    use Type::*;
    [Normal, Fire, Water, Electric, Grass, Ice, Fighting, Poison, Ground, Flying, Psychic, Bug, Rock, Ghost, Dragon, Dark, Steel, Fairy, Stellar, Typeless]
}

fn attack(m: &Mon, id: MoveId, ab: &str, it: &str) -> Atk {
    let mv = dex().mv(id);
    let mut a = Atk { id, damaging: !mv.is_status(), typ: mv.typ as u8, phys: mv.category == Category::Physical, vs_def: mv.category == Category::Physical, priority: mv.priority, var: var_of(&mv.id), ..Atk::NONE };
    a.acc = mv.accuracy.map_or(1.0, |x| x as f32 / 100.0);
    if ab == "noguard" { a.acc = 1.0 }
    if it == "widelens" { a.acc = (a.acc * 1.1).min(1.0) }
    if ab == "compoundeyes" { a.acc = (a.acc * 1.3).min(1.0) }
    if ab == "hustle" && a.phys { a.acc *= 0.8 }
    if !a.damaging { if ab == "prankster" { a.priority += 1 } return a; }
    if mv.override_defensive_stat == Some(DEF) { a.vs_def = true }
    a.spread = matches!(mv.target, Target::AllAdjacent | Target::AllAdjacentFoes);
    a.hits_ally = mv.target == Target::AllAdjacent;
    a.contact = mv.has(flags::CONTACT) && ab != "longreach";
    a.sound = mv.has(flags::SOUND);
    a.bullet = mv.has(flags::BULLET);
    a.tinted = ab == "tintedlens";
    a.ignores_ability = matches!(ab, "moldbreaker" | "teravolt" | "turboblaze") || mv.ignore_ability;
    a.scrappy = matches!(ab, "scrappy" | "mindseye");
    a.gale = ab == "galewings" && mv.typ == Type::Flying;
    let mut p = mv.base_power as f32;
    if mv.level_damage { a.var = Var::Fixed(m.level as u16) } else if let Some(x) = mv.fixed_damage { a.var = Var::Fixed(x) }
    match a.var { Var::UserHp => p = 150.0, Var::Faint | Var::RageFist => p = 50.0, _ => {} }
    match mv.id.as_str() { "assurance" | "avalanche" | "payback" => p *= 1.1, "beatup" => p = 40.0, "tripleaxel" => p = 108.0 * 0.95, "watershuriken" => p = 15.0 * 3.0, "firstimpression" => {} "fling" => p = 30.0, _ => {} }
    if let Some((lo, hi)) = mv.multihit { if !matches!(mv.id.as_str(), "tripleaxel" | "watershuriken" | "beatup") { a.multi = true; p *= if lo == hi { lo as f32 } else if ab == "skilllink" { hi as f32 } else if it == "loadeddice" { 4.5 } else { 3.1 }; } }
    let mut t = mv.typ;
    if mv.id == "aurawheel" && dex().sp(m.species).id == "morpekohangry" { t = Type::Dark }
    let mut ate = false;
    if t == Type::Normal && !matches!(a.var, Var::Weather) { let n = match ab { "pixilate" => Type::Fairy, "aerilate" => Type::Flying, "refrigerate" => Type::Ice, "galvanize" => Type::Electric, "dragonize" => Type::Dragon, _ => t }; if n != t { t = n; ate = true; p *= 1.2; } }
    if ab == "liquidvoice" && a.sound { t = Type::Water }
    let _ = ate;
    a.typ = t as u8;
    if ab == "technician" && mv.base_power <= 60 && mv.base_power > 0 { p *= 1.5 }
    let sheer = ab == "sheerforce" && (!mv.secondaries.is_empty() || mv.has_sheer_force);
    p *= match ab {
        "toughclaws" if a.contact => 1.3, "ironfist" if mv.has(flags::PUNCH) => 1.2, "sharpness" if mv.has(flags::SLICING) => 1.5,
        "megalauncher" if mv.has(flags::PULSE) => 1.5, "strongjaw" if mv.has(flags::BITE) => 1.5, "reckless" if mv.recoil.is_some() || mv.has_crash_damage => 1.2,
        "punkrock" if a.sound => 1.3, "sheerforce" if sheer => 1.3, "transistor" if t == Type::Electric => 1.3, "dragonsmaw" if t == Type::Dragon => 1.5,
        "steelworker" | "steelyspirit" if t == Type::Steel => 1.5, "waterbubble" if t == Type::Water => 2.0, "firemane" if t == Type::Fire => 1.5, "rockypayload" if t == Type::Rock => 1.5,
        "parentalbond" if !a.spread && mv.multihit.is_none() => 1.25, "analytic" => 1.1, "stakeout" => 1.1, _ => 1.0 };
    if let Some(bt) = type_boost_item(m.item) { if bt == t && !it.is_empty() { p *= 1.2 } }
    p *= match it { "muscleband" if a.phys => 1.1, "wiseglasses" if !a.phys => 1.1, _ => 1.0 };
    let stab = m.has_type(t) || matches!(ab, "protean" | "libero");
    a.fin = if stab { if ab == "adaptability" { 2.0 } else { 1.5 } } else { 1.0 };
    if it == "lifeorb" { a.fin *= 1.3 }
    a.se_boost = if it == "expertbelt" { 1.2 } else { 1.0 };
    // moves that always land a critical hit, and those that do with what the set adds (a Leek and Leaf Blade)
    let ratio = mv.crit_ratio as i32 + (ab == "superluck") as i32 + (it == "scopelens") as i32 + if it == "leek" && matches!(dex().sp(m.species).base_species.as_str(), "farfetchd" | "sirfetchd") { 2 } else { 0 };
    a.crit = mv.will_crit || ratio >= 4;
    let more = if ab == "sniper" { 2.25 } else { 1.5 };
    if a.crit { a.fin *= more } else if ratio == 3 { a.fin *= (1.0 + more) / 2.0 }
    a.power = p;
    a
}

/// The battle as the estimates need it.
pub struct Live {
    pub weather: Weather,
    pub terrain: Terrain,
    pub fairy_aura: bool,
}
impl Live {
    pub fn new(b: &Battle) -> Live {
        let k = ids();
        Live { weather: b.weather(), terrain: b.field.terrain, fairy_aura: b.active_alive().any(|p| b.ability(p) == k.a_fairyaura) }
    }
}

#[inline]
pub fn boosted(x: f32, b: i8) -> f32 { if b >= 0 { x * (2.0 + b as f32) / 2.0 } else { x * 2.0 / (2.0 - b as f32) } }

/// Mean damage of a hit (no crit, no miss) as a share of the target's maximum HP, uncapped. `two`: it is spread over
/// more than one target. Speeds are only read by Electro Ball and Gyro Ball.
pub fn damage(b: &Battle, l: &Live, a: &Atk, ac: &Card, am: &Mon, tc: &Card, tm: &Mon, ts: usize, two: bool, spd: (f32, f32)) -> f32 {
    if !a.damaging { return 0.0; }
    let mut typ = a.typ as usize;
    let mut p = a.power;
    let mut fin = a.fin;
    let k = ids();
    // (a Mega Sol user's moves act as in sun)
    let w = if am.ability == k.a_megasol { Weather::Sun } else { l.weather };
    match a.var {
        Var::No => {}
        Var::Fixed(x) => return if tc.chart[typ] == 0.0 { 0.0 } else { x as f32 / tm.maxhp as f32 },
        Var::HalfHp => return if tc.chart[typ] == 0.0 { 0.0 } else { 0.5 * tm.hp as f32 / tm.maxhp as f32 },
        Var::UserHp => p *= am.hp_fraction(),
        Var::LowHp => { let r = am.hp_fraction() * 48.0; p = if r < 2.0 { 200.0 } else if r < 5.0 { 150.0 } else if r < 10.0 { 100.0 } else if r < 17.0 { 80.0 } else if r < 33.0 { 40.0 } else { 20.0 } }
        Var::Weight => { let w = tc.weight; p = if w >= 200.0 { 120.0 } else if w >= 100.0 { 100.0 } else if w >= 50.0 { 80.0 } else if w >= 25.0 { 60.0 } else if w >= 10.0 { 40.0 } else { 20.0 } }
        Var::WeightRatio => { let r = ac.weight / tc.weight.max(0.1); p = if r >= 5.0 { 120.0 } else if r >= 4.0 { 100.0 } else if r >= 3.0 { 80.0 } else if r >= 2.0 { 60.0 } else { 40.0 } }
        Var::SpeedUp => { let r = spd.0 / spd.1.max(1.0); p = if r >= 4.0 { 150.0 } else if r >= 3.0 { 120.0 } else if r >= 2.0 { 80.0 } else if r >= 1.0 { 60.0 } else { 40.0 } }
        Var::SpeedDown => p = (25.0 * spd.1 / spd.0.max(1.0) + 1.0).min(150.0),
        Var::Boosts => p = 20.0 + 20.0 * am.boosts.iter().filter(|x| **x > 0).map(|x| *x as f32).sum::<f32>(),
        Var::FoeHp => p = (100.0 * tm.hp_fraction()).max(1.0),
        Var::Hex => if tm.status != Status::None { p *= 2.0 },
        Var::Acro => if am.item == NO_ITEM { p *= 2.0 },
        Var::KnockOff => if tm.item != NO_ITEM && tm.can_mega.is_none() && !(dex().sp(tm.species).is_mega) { p *= 1.5 },
        Var::Facade => if am.status != Status::None { p *= 2.0 },
        Var::Faint => p = 50.0 * (1.0 + b.sides[1 - ts].fainted_total as f32),
        Var::RageFist => p = 50.0 * (1.0 + am.times_attacked as f32).min(7.0),
        Var::Terrain(_) => if l.terrain == Terrain::Electric && tc.ground { p *= 2.0 },
        Var::Weather => {
            let t = match w { Weather::Sun => Type::Fire, Weather::Rain => Type::Water, Weather::Sand => Type::Rock, Weather::Snow => Type::Ice, Weather::None => Type::Normal };
            if t != Type::Normal { p *= 2.0; if type_boost_item(am.item) == Some(t) { p *= 1.2 } }
            typ = t as usize;
            if am.has_type(t) { fin = fin.max(1.5) }
        }
        Var::Quake => if l.terrain == Terrain::Grassy && tc.ground { p *= 0.5 },
        Var::Solar => if matches!(w, Weather::Rain | Weather::Sand | Weather::Snow) { p *= 0.5 },
        Var::Pulse => if ac.ground { let t = match l.terrain { Terrain::Electric => Type::Electric, Terrain::Grassy => Type::Grass, Terrain::Misty => Type::Fairy, Terrain::Psychic => Type::Psychic, Terrain::None => Type::Normal }; if t != Type::Normal { p *= 2.0; typ = t as usize; if am.has_type(t) { fin = fin.max(1.5) } } },
        Var::Expand => if l.terrain == Terrain::Psychic && ac.ground { p *= 1.5; if b.foes_alive(Pos::new(ts, 0)).count() > 0 && b.sides[ts].active.iter().filter(|i| **i != NONE && b.sides[ts].mons[**i as usize].alive()).count() > 1 { fin *= 0.75 } },
        Var::Tantrum => if am.move_last_turn_failed { p *= 2.0 },
        Var::Endeavor => return if tc.chart[typ] == 0.0 { 0.0 } else { (tm.hp as f32 - am.hp as f32).max(0.0) / tm.maxhp as f32 },
        // the user's whole HP, and it faints
        Var::Gambit => return if tc.chart[typ] == 0.0 { 0.0 } else { am.hp as f32 / tm.maxhp as f32 },
        Var::FoulPlay | Var::BodyPress | Var::Darkest | Var::FreezeDry => {}
    }
    if am.vol.protean_used && a.fin >= 1.5 && ac.protean && !am.has_type(all_types()[typ]) { fin /= 1.5 }
    let e = if a.ignores_ability { tc.chart[typ] } else { tc.eff[typ] };
    // Freeze-Dry hits Water for double, not for half
    let e = if a.var == Var::FreezeDry && tm.has_type(Type::Water) { e * 4.0 } else { e };
    let e = if e == 0.0 && a.scrappy && (typ == Type::Normal as usize || typ == Type::Fighting as usize) { 1.0 } else { e };
    if e == 0.0 || p <= 0.0 { return 0.0; }
    if !a.ignores_ability && ((a.sound && tc.soundproof) || (a.bullet && tc.bulletproof)) { return 0.0; }
    // stats
    let (ai, ab_i) = if a.phys { (ATK, 0) } else { (SPA, 2) };
    let (mut s, mut sb) = (am.stats[ai] as f32, am.boosts[ab_i]);
    if a.var == Var::FoulPlay { s = tm.stats[ATK] as f32; sb = tm.boosts[0] }
    if a.var == Var::BodyPress { s = am.stats[DEF] as f32; sb = am.boosts[1] }
    if tc.unaware && !a.ignores_ability { sb = 0 }
    if a.crit { sb = sb.max(0) }
    let mut s = boosted(s, sb);
    s *= ac.atk_mult[if a.phys { 0 } else { 1 }];
    if ac.guts && a.phys && am.status != Status::None { s *= 1.5 }
    if a.phys { if am.vol.slow_start > 0 { s *= 0.5 } if am.ability == k.a_toxicboost && matches!(am.status, Status::Psn | Status::Tox) { p *= 2.0 } } else if am.ability == k.a_flareboost && am.status == Status::Brn { p *= 1.5 }
    if am.ability == k.a_defeatist && am.hp as u32 * 2 <= am.maxhp as u32 { s *= 0.5 }
    let (di, dbi) = if a.vs_def { (DEF, 1) } else { (SPD, 3) };
    let db = if ac.unaware || a.var == Var::Darkest { 0 } else if a.crit { tm.boosts[dbi].min(0) } else { tm.boosts[dbi] };
    let mut d = boosted(tm.stats[di] as f32, db) * if a.ignores_ability { 1.0 } else { tc.def_mult[if a.vs_def { 0 } else { 1 }] };
    if w == Weather::Sand && !a.vs_def && tc.sand_spd { d *= 1.5 }
    if w == Weather::Snow && a.vs_def && tc.snow_def { d *= 1.5 }
    if a.vs_def && tm.ability == k.a_marvelscale && tm.status != Status::None && !a.ignores_ability { d *= 1.5 }
    let tt = typ as u8;
    // field
    match w {
        Weather::Sun => { if tt == Type::Fire as u8 { fin *= 1.5 } else if tt == Type::Water as u8 { fin *= 0.5 } if am.ability == k.a_solarpower && !a.phys { s *= 1.5 } }
        Weather::Rain => if tt == Type::Water as u8 { fin *= 1.5 } else if tt == Type::Fire as u8 { fin *= 0.5 },
        Weather::Sand => if am.ability == k.a_sandforce && (tt == Type::Rock as u8 || tt == Type::Ground as u8 || tt == Type::Steel as u8) { p *= 1.3 },
        _ => {}
    }
    match l.terrain {
        Terrain::Electric if tt == Type::Electric as u8 && ac.ground => p *= 1.3,
        Terrain::Grassy if tt == Type::Grass as u8 && ac.ground => p *= 1.3,
        Terrain::Psychic if tt == Type::Psychic as u8 && ac.ground => p *= 1.3,
        Terrain::Misty if tt == Type::Dragon as u8 && tc.ground => p *= 0.5,
        _ => {}
    }
    if am.ability == k.a_supremeoverlord && !am.vol.ability_suppressed {
        // counted as it comes in: one on the bench would come in with today's count
        let n = if am.active { am.vol.fallen } else { b.sides[1 - ts].fainted_total };
        p *= 1.0 + 0.1 * n.min(5) as f32;
    }
    if l.fairy_aura && tt == Type::Fairy as u8 { p *= 1.33 }
    if ac.pinch == Some(tt) && am.hp as u32 * 3 <= am.maxhp as u32 { s *= 1.5 }
    if am.vol.flash_fire && tt == Type::Fire as u8 { s *= 1.5 }
    if am.vol.charge && tt == Type::Electric as u8 { p *= 2.0 }
    let mut dmg = (2 * am.level as u32 / 5 + 2) as f32 * p * s / d.max(1.0) / 50.0 + 2.0;
    if two && a.spread { dmg *= 0.75 }
    dmg *= 0.925 * fin * e;
    if e > 1.0 { dmg *= a.se_boost * tc.se_cut; if tc.berry == Some(tt) { dmg *= 0.5 } } else if e < 1.0 && a.tinted { dmg *= 2.0 }
    if tc.berry == Some(tt) && tt == Type::Normal as u8 { dmg *= 0.5 }
    if a.phys && am.status == Status::Brn && !ac.guts && a.var != Var::Facade { dmg *= 0.5 }
    if tc.full_half && tm.hp == tm.maxhp && !a.ignores_ability { dmg *= 0.5 }
    if a.contact && !a.ignores_ability { dmg *= tc.contact_mult }
    if a.sound && !a.ignores_ability { dmg *= tc.sound_mult }
    if tm.vol.glaive_rush > 0 { dmg *= 2.0 }
    let c = &b.sides[ts].cond;
    if (c.aurora_veil > 0 || (a.phys && c.reflect > 0) || (!a.phys && c.light_screen > 0)) && am.ability != k.a_infiltrator && !a.crit { dmg *= 0.667 }
    if tm.active && !a.ignores_ability {
        let guard = b.sides[ts].active.iter().any(|i| *i != NONE && { let x = &b.sides[ts].mons[*i as usize]; x.alive() && x.ability == k.a_friendguard && !x.vol.ability_suppressed && !std::ptr::eq(x, tm) && x.species != tm.species });
        if guard { dmg *= 0.75 }
    }
    dmg / tm.maxhp as f32
}

/// Speed as it counts for the order now; for one on the bench, as it would be on the field.
pub fn speed(b: &Battle, side: usize, i: usize) -> f32 {
    let m = &b.sides[side].mons[i];
    for slot in 0..2 { if b.sides[side].active[slot] == i as u8 && m.alive() { return b.speed(Pos::new(side, slot)) as f32; } }
    let k = ids();
    let mut s = m.stats[SPE] as f32;
    if m.item == k.i_choicescarf { s *= 1.5 }
    if m.item == k.i_ironball { s *= 0.5 }
    if b.sides[side].cond.tailwind > 0 { s *= 2.0 }
    let w = b.weather();
    if (m.ability == k.a_swiftswim && w == Weather::Rain) || (m.ability == k.a_chlorophyll && w == Weather::Sun) || (m.ability == k.a_sandrush && w == Weather::Sand) || (m.ability == k.a_slushrush && w == Weather::Snow) { s *= 2.0 }
    if m.status == Status::Par { s *= 0.5 }
    s
}
