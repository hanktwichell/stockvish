//! Game data for one format, loaded from `data/dex.json` (made by `tools/extract_dex.js` from Showdown).
//! Everything is indexed by small integers; names are Showdown IDs.

use serde_json::Value;
use std::collections::HashMap;
use std::sync::OnceLock;

pub type SpeciesId = u16;
pub type MoveId = u16;
pub type ItemId = u16;
pub type AbilityId = u16;

pub const NO_ITEM: ItemId = 0;
pub const NO_ABILITY: AbilityId = 0;

#[repr(u8)]
#[derive(Copy, Clone, Debug, PartialEq, Eq, Hash, PartialOrd, Ord)]
pub enum Type {
    Normal = 0,
    Fire,
    Water,
    Electric,
    Grass,
    Ice,
    Fighting,
    Poison,
    Ground,
    Flying,
    Psychic,
    Bug,
    Rock,
    Ghost,
    Dragon,
    Dark,
    Steel,
    Fairy,
    Stellar,
    Typeless,
}

pub const TYPE_NAMES: [&str; 20] = [
    "Normal", "Fire", "Water", "Electric", "Grass", "Ice", "Fighting", "Poison", "Ground", "Flying", "Psychic", "Bug",
    "Rock", "Ghost", "Dragon", "Dark", "Steel", "Fairy", "Stellar", "???",
];

impl Type {
    pub fn from_name(s: &str) -> Type {
        for (i, n) in TYPE_NAMES.iter().enumerate() {
            if n.eq_ignore_ascii_case(s) {
                return unsafe { std::mem::transmute(i as u8) };
            }
        }
        Type::Typeless
    }
    pub fn from_index(i: u8) -> Type {
        assert!(i < 20);
        unsafe { std::mem::transmute(i) }
    }
    pub fn name(self) -> &'static str {
        TYPE_NAMES[self as usize]
    }
}

#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub enum Category {
    Physical,
    Special,
    Status,
}

#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub enum Target {
    Normal,
    AdjacentFoe,
    AdjacentAlly,
    AdjacentAllyOrSelf,
    Any,
    User,
    AllAdjacent,
    AllAdjacentFoes,
    Allies,
    AllySide,
    AllyTeam,
    FoeSide,
    All,
    RandomNormal,
    Scripted,
}

impl Target {
    fn parse(s: &str) -> Target {
        match s {
            "normal" => Target::Normal,
            "adjacentFoe" => Target::AdjacentFoe,
            "adjacentAlly" => Target::AdjacentAlly,
            "adjacentAllyOrSelf" => Target::AdjacentAllyOrSelf,
            "any" => Target::Any,
            "self" => Target::User,
            "allAdjacent" => Target::AllAdjacent,
            "allAdjacentFoes" => Target::AllAdjacentFoes,
            "allies" => Target::Allies,
            "allySide" => Target::AllySide,
            "allyTeam" => Target::AllyTeam,
            "foeSide" => Target::FoeSide,
            "all" => Target::All,
            "randomNormal" => Target::RandomNormal,
            "scripted" => Target::Scripted,
            _ => panic!("unknown target {s}"),
        }
    }
    /// Whether the player picks a target for this move in doubles.
    pub fn needs_choice(self) -> bool {
        matches!(self, Target::Normal | Target::AdjacentFoe | Target::AdjacentAlly | Target::AdjacentAllyOrSelf | Target::Any)
    }
    pub fn is_spread(self) -> bool {
        matches!(self, Target::AllAdjacent | Target::AllAdjacentFoes)
    }
}

pub mod flags {
    pub const CONTACT: u32 = 1 << 0;
    pub const PROTECT: u32 = 1 << 1;
    pub const MIRROR: u32 = 1 << 2;
    pub const SOUND: u32 = 1 << 3;
    pub const PUNCH: u32 = 1 << 4;
    pub const BITE: u32 = 1 << 5;
    pub const SLICING: u32 = 1 << 6;
    pub const PULSE: u32 = 1 << 7;
    pub const WIND: u32 = 1 << 8;
    pub const BULLET: u32 = 1 << 9;
    pub const POWDER: u32 = 1 << 10;
    pub const DANCE: u32 = 1 << 11;
    pub const HEAL: u32 = 1 << 12;
    pub const GRAVITY: u32 = 1 << 13;
    pub const DEFROST: u32 = 1 << 14;
    pub const CHARGE: u32 = 1 << 15;
    pub const RECHARGE: u32 = 1 << 16;
    pub const BYPASSSUB: u32 = 1 << 17;
    pub const REFLECTABLE: u32 = 1 << 18;
    pub const SNATCH: u32 = 1 << 19;
    pub const NONSKY: u32 = 1 << 20;
    pub const CANTUSETWICE: u32 = 1 << 21;
    pub const FUTUREMOVE: u32 = 1 << 22;
    pub const ALLYANIM: u32 = 1 << 23;
    pub const METRONOME: u32 = 1 << 24;
    pub const NOSLEEPTALK: u32 = 1 << 25;
    pub const FAILENCORE: u32 = 1 << 26;
    pub const FAILINSTRUCT: u32 = 1 << 27;
    pub const MUSTPRESSURE: u32 = 1 << 28;
    pub const NOPARENTALBOND: u32 = 1 << 29;
    pub const PLEDGECOMBO: u32 = 1 << 30;
    pub const FAILCOPYCAT: u32 = 1 << 31;

    pub fn parse(name: &str) -> u32 {
        match name {
            "contact" => CONTACT,
            "protect" => PROTECT,
            "mirror" => MIRROR,
            "sound" => SOUND,
            "punch" => PUNCH,
            "bite" => BITE,
            "slicing" => SLICING,
            "pulse" => PULSE,
            "wind" => WIND,
            "bullet" => BULLET,
            "powder" => POWDER,
            "dance" => DANCE,
            "heal" => HEAL,
            "gravity" => GRAVITY,
            "defrost" => DEFROST,
            "charge" => CHARGE,
            "recharge" => RECHARGE,
            "bypasssub" => BYPASSSUB,
            "reflectable" => REFLECTABLE,
            "snatch" => SNATCH,
            "nonsky" => NONSKY,
            "cantusetwice" => CANTUSETWICE,
            "futuremove" => FUTUREMOVE,
            "allyanim" => ALLYANIM,
            "metronome" => METRONOME,
            "nosleeptalk" => NOSLEEPTALK,
            "failencore" => FAILENCORE,
            "failinstruct" => FAILINSTRUCT,
            "mustpressure" => MUSTPRESSURE,
            "noparentalbond" => NOPARENTALBOND,
            "pledgecombo" => PLEDGECOMBO,
            "failcopycat" => FAILCOPYCAT,
            _ => 0,
        }
    }
}

/// Stat indices. Boost arrays use 0..5 for atk..spe, 5 accuracy, 6 evasion.
pub const HP: usize = 0;
pub const ATK: usize = 1;
pub const DEF: usize = 2;
pub const SPA: usize = 3;
pub const SPD: usize = 4;
pub const SPE: usize = 5;
pub const STAT_NAMES: [&str; 6] = ["hp", "atk", "def", "spa", "spd", "spe"];
/// Boost slots: atk def spa spd spe accuracy evasion.
pub const B_ATK: usize = 0;
pub const B_DEF: usize = 1;
pub const B_SPA: usize = 2;
pub const B_SPD: usize = 3;
pub const B_SPE: usize = 4;
pub const B_ACC: usize = 5;
pub const B_EVA: usize = 6;
pub const BOOST_NAMES: [&str; 7] = ["atk", "def", "spa", "spd", "spe", "accuracy", "evasion"];

pub type Boosts = [i8; 7];

pub fn parse_boosts(v: &Value) -> Option<Boosts> {
    let o = v.as_object()?;
    let mut b = [0i8; 7];
    for (k, x) in o {
        if let Some(i) = BOOST_NAMES.iter().position(|n| n == k) {
            b[i] = x.as_i64().unwrap_or(0) as i8;
        }
    }
    Some(b)
}

#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub enum Status {
    None,
    Brn,
    Par,
    Slp,
    Frz,
    Psn,
    Tox,
}

impl Status {
    pub fn parse(s: &str) -> Status {
        match s {
            "brn" => Status::Brn,
            "par" => Status::Par,
            "slp" => Status::Slp,
            "frz" => Status::Frz,
            "psn" => Status::Psn,
            "tox" => Status::Tox,
            _ => Status::None,
        }
    }
    pub fn id(self) -> &'static str {
        match self {
            Status::None => "",
            Status::Brn => "brn",
            Status::Par => "par",
            Status::Slp => "slp",
            Status::Frz => "frz",
            Status::Psn => "psn",
            Status::Tox => "tox",
        }
    }
}

/// A secondary effect (or a `self` effect): what happens with `chance`% after a hit.
#[derive(Clone, Debug, Default)]
pub struct Secondary {
    pub chance: Option<u8>,
    pub status: Option<Status>,
    pub volatile: Option<String>,
    pub boosts: Option<Boosts>,
    /// Boosts applied to the user (`secondary.self.boosts`).
    pub self_boosts: Option<Boosts>,
}

fn parse_secondary(v: &Value) -> Secondary {
    Secondary {
        chance: v.get("chance").and_then(|c| c.as_u64()).map(|c| c.min(100) as u8),
        status: v.get("status").and_then(|s| s.as_str()).map(Status::parse),
        volatile: v.get("volatileStatus").and_then(|s| s.as_str()).map(|s| s.to_string()),
        boosts: v.get("boosts").and_then(parse_boosts),
        self_boosts: v.get("self").and_then(|s| s.get("boosts")).and_then(parse_boosts),
    }
}

#[derive(Clone, Debug)]
pub struct MoveData {
    pub id: String,
    pub name: String,
    pub num: i32,
    pub typ: Type,
    pub category: Category,
    pub base_power: u16,
    /// None = never misses.
    pub accuracy: Option<u8>,
    pub pp: u8,
    /// noPPBoosts (Revival Blessing): Champions keeps the move's own PP.
    pub no_pp_boosts: bool,
    pub priority: i8,
    pub target: Target,
    pub flags: u32,
    pub secondaries: Vec<Secondary>,
    /// `self` effect after a successful hit (stat drops like Close Combat, or `self.volatileStatus`).
    pub self_boosts: Option<Boosts>,
    pub self_volatile: Option<String>,
    pub self_chance: Option<u8>,
    /// `selfBoost`: boosts the user gets once after the move succeeds (Clanging Scales, Scale Shot).
    pub self_boost: Option<Boosts>,
    pub drain: Option<(u16, u16)>,
    pub recoil: Option<(u16, u16)>,
    pub heal: Option<(u16, u16)>,
    pub multihit: Option<(u8, u8)>,
    pub multiaccuracy: bool,
    pub crit_ratio: u8,
    pub will_crit: bool,
    pub boosts: Option<Boosts>,
    pub status: Option<Status>,
    pub volatile: Option<String>,
    pub side_condition: Option<String>,
    pub weather: Option<String>,
    pub terrain: Option<String>,
    pub pseudo_weather: Option<String>,
    pub self_switch: bool,
    pub force_switch: bool,
    pub breaks_protect: bool,
    pub selfdestruct: bool,
    pub override_offensive_stat: Option<usize>,
    pub override_offensive_target: bool,
    pub override_defensive_stat: Option<usize>,
    pub ignore_defensive: bool,
    pub ignore_evasion: bool,
    pub ignore_ability: bool,
    pub ohko: bool,
    /// Sheer Cold: Ice types are immune, and only Ice-type users get 30% accuracy.
    pub ohko_ice: bool,
    pub fixed_damage: Option<u16>,
    pub level_damage: bool,
    pub has_crash_damage: bool,
    pub mind_blown_recoil: bool,
    pub sleep_usable: bool,
    pub stalling: bool,
    pub has_sheer_force: bool,
    pub bp_callback: bool,
    pub thaws_target: bool,
    /// Showdown's ignoreImmunity: None = default (status moves ignore type immunity, others don't).
    pub ignore_immunity: Option<bool>,
    pub handlers: Vec<String>,
}

impl MoveData {
    pub fn has(&self, f: u32) -> bool {
        self.flags & f != 0
    }
    pub fn is_status(&self) -> bool {
        self.category == Category::Status
    }
}

#[derive(Clone, Debug)]
pub struct SpeciesData {
    pub id: String,
    pub name: String,
    pub num: i32,
    pub types: [Type; 2],
    pub base: [u16; 6],
    pub abilities: Vec<AbilityId>,
    pub weight_hg: u32,
    pub base_species: String,
    pub forme: String,
    pub is_mega: bool,
    pub required_item: Option<ItemId>,
    /// Mega formes this species can turn into: (item, forme).
    pub megas: Vec<(ItemId, SpeciesId)>,
    pub learnset: Vec<MoveId>,
    pub gender: String,
}

impl SpeciesData {
    pub fn has_type(&self, t: Type) -> bool {
        self.types[0] == t || self.types[1] == t
    }
}

#[derive(Clone, Debug)]
pub struct ItemData {
    pub id: String,
    pub name: String,
    pub is_berry: bool,
    pub is_choice: bool,
    pub mega_stone: Vec<(String, String)>,
    pub fling_bp: u16,
    /// Fling's effect on the target: a status (Flame Orb, Toxic Orb, Light Ball, Poison Barb) or a flinch (King's
    /// Rock, Razor Fang).
    pub fling_status: Option<Status>,
    pub fling_flinch: bool,
}

#[derive(Clone, Debug)]
pub struct AbilityData {
    pub id: String,
    pub name: String,
    pub breakable: bool,
    pub cant_suppress: bool,
    /// Can't be swapped (Skill Swap, Wandering Spirit): Commander, Disguise, Illusion...
    pub fail_skill_swap: bool,
    /// Can't be copied by Role Play / Doodle.
    pub fail_role_play: bool,
    /// Can't be passed on by Entrainment.
    pub no_entrain: bool,
    /// Can't be taken over by Receiver / Power of Alchemy.
    pub no_receiver: bool,
    /// Can't be copied by Trace.
    pub no_trace: bool,
    /// Ignored while its holder is transformed (Hunger Switch, Disguise, Protosynthesis...).
    pub no_transform: bool,
}

#[derive(Clone, Debug)]
pub struct Nature {
    pub name: String,
    pub plus: Option<usize>,
    pub minus: Option<usize>,
}

pub struct Dex {
    pub format_id: String,
    pub format_name: String,
    pub species: Vec<SpeciesData>,
    pub moves: Vec<MoveData>,
    pub items: Vec<ItemData>,
    pub abilities: Vec<AbilityData>,
    pub natures: Vec<Nature>,
    /// type_chart[attacking][defending]: 0 normal, 1 weak (2x), 2 resist, 3 immune.
    pub type_chart: [[u8; 20]; 20],
    species_by_id: HashMap<String, SpeciesId>,
    moves_by_id: HashMap<String, MoveId>,
    items_by_id: HashMap<String, ItemId>,
    abilities_by_id: HashMap<String, AbilityId>,
}

pub fn to_id(s: &str) -> String {
    s.chars().filter(|c| c.is_ascii_alphanumeric()).map(|c| c.to_ascii_lowercase()).collect()
}

static DEX: OnceLock<Dex> = OnceLock::new();
static DEX_JSON: &str = include_str!("../data/dex.json");

/// The format's data, parsed once.
pub fn dex() -> &'static Dex {
    DEX.get_or_init(|| Dex::from_json(DEX_JSON))
}

fn stat_index(s: &str) -> Option<usize> {
    STAT_NAMES.iter().position(|n| *n == s)
}

impl Dex {
    pub fn from_json(src: &str) -> Dex {
        let v: Value = serde_json::from_str(src).expect("dex.json");
        let fmt = &v["format"];
        let mut d = Dex {
            format_id: fmt["id"].as_str().unwrap_or("").to_string(),
            format_name: fmt["name"].as_str().unwrap_or("").to_string(),
            species: vec![],
            moves: vec![],
            items: vec![],
            abilities: vec![],
            natures: vec![],
            type_chart: [[0; 20]; 20],
            species_by_id: HashMap::new(),
            moves_by_id: HashMap::new(),
            items_by_id: HashMap::new(),
            abilities_by_id: HashMap::new(),
        };
        // index 0 of items/abilities is "none"
        d.items.push(ItemData { id: String::new(), name: "(none)".into(), is_berry: false, is_choice: false, mega_stone: vec![], fling_bp: 0, fling_status: None, fling_flinch: false });
        d.abilities.push(AbilityData { id: String::new(), name: "(none)".into(), breakable: false, cant_suppress: false, fail_skill_swap: false, fail_role_play: false, no_entrain: false, no_receiver: false, no_trace: false, no_transform: false });
        for it in v["items"].as_array().unwrap() {
            let id = it["id"].as_str().unwrap().to_string();
            let mut mega_stone = vec![];
            if let Some(m) = it["megaStone"].as_object() {
                for (k, x) in m {
                    mega_stone.push((to_id(k), to_id(x.as_str().unwrap_or(""))));
                }
            }
            d.items_by_id.insert(id.clone(), d.items.len() as ItemId);
            d.items.push(ItemData {
                id,
                name: it["name"].as_str().unwrap().to_string(),
                is_berry: it["isBerry"].as_bool().unwrap_or(false),
                is_choice: it["isChoice"].as_bool().unwrap_or(false),
                mega_stone,
                fling_bp: it["fling"]["basePower"].as_u64().unwrap_or(0) as u16,
                fling_status: it["fling"]["status"].as_str().map(Status::parse),
                fling_flinch: it["fling"]["volatileStatus"].as_str() == Some("flinch"),
            });
        }
        for a in v["abilities"].as_array().unwrap() {
            let id = a["id"].as_str().unwrap().to_string();
            d.abilities_by_id.insert(id.clone(), d.abilities.len() as AbilityId);
            d.abilities.push(AbilityData {
                id,
                name: a["name"].as_str().unwrap().to_string(),
                breakable: a["flags"]["breakable"].as_u64().unwrap_or(0) != 0,
                cant_suppress: a["flags"]["cantsuppress"].as_u64().unwrap_or(0) != 0,
                fail_skill_swap: a["flags"]["failskillswap"].as_u64().unwrap_or(0) != 0,
                fail_role_play: a["flags"]["failroleplay"].as_u64().unwrap_or(0) != 0,
                no_entrain: a["flags"]["noentrain"].as_u64().unwrap_or(0) != 0,
                no_receiver: a["flags"]["noreceiver"].as_u64().unwrap_or(0) != 0,
                no_trace: a["flags"]["notrace"].as_u64().unwrap_or(0) != 0,
                no_transform: a["flags"]["notransform"].as_u64().unwrap_or(0) != 0,
            });
        }
        for m in v["moves"].as_array().unwrap() {
            let id = m["id"].as_str().unwrap().to_string();
            d.moves_by_id.insert(id.clone(), d.moves.len() as MoveId);
            d.moves.push(parse_move(m));
        }
        for n in v["natures"].as_array().unwrap() {
            d.natures.push(Nature {
                name: n["name"].as_str().unwrap().to_string(),
                plus: n["plus"].as_str().and_then(stat_index),
                minus: n["minus"].as_str().and_then(stat_index),
            });
        }
        if let Some(tc) = v["typeChart"].as_object() {
            for (def_name, taken) in tc {
                let def = Type::from_name(def_name) as usize;
                for (atk_name, x) in taken.as_object().unwrap() {
                    let atk = Type::from_name(atk_name);
                    if atk == Type::Typeless && atk_name != "???" {
                        continue; // status immunities like "brn", "par", "sandstorm"
                    }
                    d.type_chart[atk as usize][def] = x.as_u64().unwrap() as u8;
                }
            }
        }
        let learnsets = v["learnsets"].as_object().unwrap();
        let species = v["species"].as_array().unwrap();
        for s in species {
            let id = s["id"].as_str().unwrap().to_string();
            d.species_by_id.insert(id, d.species.len() as SpeciesId);
            d.species.push(SpeciesData {
                id: String::new(),
                name: String::new(),
                num: 0,
                types: [Type::Typeless; 2],
                base: [0; 6],
                abilities: vec![],
                weight_hg: 0,
                base_species: String::new(),
                forme: String::new(),
                is_mega: false,
                required_item: None,
                megas: vec![],
                learnset: vec![],
                gender: String::new(),
            });
        }
        for (i, s) in species.iter().enumerate() {
            let id = s["id"].as_str().unwrap().to_string();
            let types: Vec<Type> = s["types"].as_array().unwrap().iter().map(|t| Type::from_name(t.as_str().unwrap())).collect();
            let mut base = [0u16; 6];
            for (k, x) in s["baseStats"].as_object().unwrap() {
                if let Some(j) = stat_index(k) {
                    base[j] = x.as_u64().unwrap() as u16;
                }
            }
            let abilities = s["abilities"]
                .as_array()
                .unwrap()
                .iter()
                .filter_map(|a| d.abilities_by_id.get(&to_id(a.as_str().unwrap())).copied())
                .collect();
            let learnset = learnsets
                .get(&id)
                .and_then(|l| l.as_array())
                .map(|l| l.iter().filter_map(|m| d.moves_by_id.get(m.as_str().unwrap()).copied()).collect())
                .unwrap_or_default();
            let required_item = s["requiredItem"].as_str().and_then(|it| d.items_by_id.get(&to_id(it)).copied());
            let sp = &mut d.species[i];
            sp.id = id;
            sp.name = s["name"].as_str().unwrap().to_string();
            sp.num = s["num"].as_i64().unwrap_or(0) as i32;
            sp.types = [types[0], *types.get(1).unwrap_or(&Type::Typeless)];
            sp.base = base;
            sp.abilities = abilities;
            sp.weight_hg = (s["weightkg"].as_f64().unwrap_or(1.0) * 10.0).round() as u32;
            sp.base_species = to_id(s["baseSpecies"].as_str().unwrap_or(""));
            sp.forme = s["forme"].as_str().unwrap_or("").to_string();
            sp.is_mega = s["isMega"].as_bool().unwrap_or(false);
            sp.required_item = required_item;
            sp.learnset = learnset;
            sp.gender = s["gender"].as_str().unwrap_or("").to_string();
        }
        // mega links: each mega stone maps base species name -> mega forme name
        for (iid, item) in d.items.iter().enumerate() {
            for (base, mega) in &item.mega_stone {
                if let (Some(&b), Some(&m)) = (d.species_by_id.get(base), d.species_by_id.get(mega)) {
                    d.species[b as usize].megas.push((iid as ItemId, m));
                }
            }
        }
        // Megas learn what their base learns.
        for i in 0..d.species.len() {
            if d.species[i].learnset.is_empty() {
                if let Some(&b) = d.species_by_id.get(&d.species[i].base_species) {
                    d.species[i].learnset = d.species[b as usize].learnset.clone();
                }
            }
        }
        d
    }

    pub fn species_id(&self, name: &str) -> Option<SpeciesId> {
        self.species_by_id.get(&to_id(name)).copied()
    }
    pub fn move_id(&self, name: &str) -> Option<MoveId> {
        self.moves_by_id.get(&to_id(name)).copied()
    }
    pub fn item_id(&self, name: &str) -> Option<ItemId> {
        let id = to_id(name);
        if id.is_empty() || id == "none" || id == "nothing" {
            return Some(NO_ITEM);
        }
        self.items_by_id.get(&id).copied()
    }
    pub fn ability_id(&self, name: &str) -> Option<AbilityId> {
        let id = to_id(name);
        if id.is_empty() {
            return Some(NO_ABILITY);
        }
        self.abilities_by_id.get(&id).copied()
    }
    pub fn nature_index(&self, name: &str) -> Option<usize> {
        let id = to_id(name);
        self.natures.iter().position(|n| to_id(&n.name) == id)
    }
    pub fn mv(&self, id: MoveId) -> &MoveData {
        &self.moves[id as usize]
    }
    pub fn sp(&self, id: SpeciesId) -> &SpeciesData {
        &self.species[id as usize]
    }
    pub fn item(&self, id: ItemId) -> &ItemData {
        &self.items[id as usize]
    }
    pub fn ability(&self, id: AbilityId) -> &AbilityData {
        &self.abilities[id as usize]
    }
    /// Showdown's typeMod for one attacking type against one defending type: +1, 0, -1, or None if immune.
    pub fn type_mod(&self, atk: Type, def: Type) -> Option<i8> {
        if def == Type::Typeless {
            return Some(0);
        }
        match self.type_chart[atk as usize][def as usize] {
            1 => Some(1),
            2 => Some(-1),
            3 => None,
            _ => Some(0),
        }
    }
}

fn parse_move(m: &Value) -> MoveData {
    let mut flags = 0u32;
    if let Some(f) = m["flags"].as_object() {
        for k in f.keys() {
            flags |= flags::parse(k);
        }
    }
    let pair = |v: &Value| -> Option<(u16, u16)> {
        let a = v.as_array()?;
        Some((a[0].as_u64()? as u16, a[1].as_u64()? as u16))
    };
    let secondaries = m["secondaries"].as_array().map(|a| a.iter().map(parse_secondary).collect()).unwrap_or_default();
    let selfv = &m["self"];
    let multihit = match &m["multihit"] {
        Value::Number(n) => Some((n.as_u64().unwrap() as u8, n.as_u64().unwrap() as u8)),
        Value::Array(a) => Some((a[0].as_u64().unwrap() as u8, a[1].as_u64().unwrap() as u8)),
        _ => None,
    };
    let s = |k: &str| m[k].as_str().map(|x| x.to_string());
    let pp_raw = m["pp"].as_u64().unwrap_or(5) as u8;
    MoveData {
        id: m["id"].as_str().unwrap().to_string(),
        name: m["name"].as_str().unwrap().to_string(),
        num: m["num"].as_i64().unwrap_or(0) as i32,
        typ: Type::from_name(m["type"].as_str().unwrap_or("???")),
        category: match m["category"].as_str().unwrap_or("Status") {
            "Physical" => Category::Physical,
            "Special" => Category::Special,
            _ => Category::Status,
        },
        base_power: m["basePower"].as_u64().unwrap_or(0) as u16,
        accuracy: match &m["accuracy"] {
            Value::Number(n) => Some(n.as_u64().unwrap() as u8),
            _ => None,
        },
        pp: pp_raw,
        no_pp_boosts: m["noPPBoosts"].as_bool().unwrap_or(false),
        priority: m["priority"].as_i64().unwrap_or(0) as i8,
        target: Target::parse(m["target"].as_str().unwrap_or("normal")),
        flags,
        secondaries,
        self_boosts: selfv.get("boosts").and_then(parse_boosts),
        self_volatile: selfv.get("volatileStatus").and_then(|x| x.as_str()).map(|x| x.to_string()),
        self_chance: selfv.get("chance").and_then(|x| x.as_u64()).map(|x| x as u8),
        self_boost: m["selfBoost"].get("boosts").and_then(parse_boosts),
        drain: pair(&m["drain"]),
        recoil: pair(&m["recoil"]),
        heal: pair(&m["heal"]),
        multihit,
        multiaccuracy: m["multiaccuracy"].as_bool().unwrap_or(false),
        crit_ratio: m["critRatio"].as_u64().unwrap_or(1) as u8,
        will_crit: m["willCrit"].as_bool().unwrap_or(false),
        boosts: m.get("boosts").and_then(parse_boosts),
        status: m["status"].as_str().map(Status::parse),
        volatile: s("volatileStatus"),
        side_condition: s("sideCondition"),
        weather: s("weather"),
        terrain: s("terrain"),
        pseudo_weather: s("pseudoWeather"),
        self_switch: !m["selfSwitch"].is_null(),
        force_switch: m["forceSwitch"].as_bool().unwrap_or(false),
        breaks_protect: m["breaksProtect"].as_bool().unwrap_or(false),
        selfdestruct: !m["selfdestruct"].is_null(),
        override_offensive_stat: m["overrideOffensiveStat"].as_str().and_then(stat_index),
        override_offensive_target: m["overrideOffensivePokemon"].as_str() == Some("target"),
        override_defensive_stat: m["overrideDefensiveStat"].as_str().and_then(stat_index),
        ignore_defensive: m["ignoreDefensive"].as_bool().unwrap_or(false),
        ignore_evasion: m["ignoreEvasion"].as_bool().unwrap_or(false),
        ignore_ability: m["ignoreAbility"].as_bool().unwrap_or(false),
        ohko: !m["ohko"].is_null(),
        ohko_ice: m["ohko"] == "Ice",
        fixed_damage: m["damage"].as_u64().map(|x| x as u16),
        level_damage: m["damage"].as_str() == Some("level"),
        has_crash_damage: m["hasCrashDamage"].as_bool().unwrap_or(false),
        mind_blown_recoil: m["mindBlownRecoil"].as_bool().unwrap_or(false),
        sleep_usable: m["sleepUsable"].as_bool().unwrap_or(false),
        stalling: m["stallingMove"].as_bool().unwrap_or(false),
        has_sheer_force: m["hasSheerForce"].as_bool().unwrap_or(false),
        bp_callback: m["basePowerCallback"].as_bool().unwrap_or(false),
        thaws_target: m["thawsTarget"].as_bool().unwrap_or(false),
        ignore_immunity: if m["ignoreImmunity"].is_object() { Some(true) } else { m["ignoreImmunity"].as_bool() },
        handlers: m["handlers"].as_array().map(|a| a.iter().map(|x| x.as_str().unwrap().to_string()).collect()).unwrap_or_default(),
    }
}

/// Champions PP: moves above 20 PP are capped at 20; PP Ups then give (pp / 5 + 1) * 4.
pub fn max_pp(m: &MoveData) -> u8 {
    if m.no_pp_boosts {
        return m.pp;
    }
    let pp = m.pp.min(20) as u32;
    ((pp / 5 + 1) * 4).min(255) as u8
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn loads() {
        let d = dex();
        assert!(d.species.len() > 300);
        let inc = d.sp(d.species_id("Incineroar").unwrap());
        assert_eq!(inc.types, [Type::Fire, Type::Dark]);
        let charz = d.sp(d.species_id("charizard").unwrap());
        assert_eq!(charz.megas.len(), 2);
        assert_eq!(d.type_mod(Type::Water, Type::Fire), Some(1));
        assert_eq!(d.type_mod(Type::Normal, Type::Ghost), None);
        assert_eq!(d.type_mod(Type::Fire, Type::Water), Some(-1));
        let fo = d.mv(d.move_id("fakeout").unwrap());
        assert_eq!(fo.priority, 3);
        assert!(fo.has(flags::CONTACT));
        assert!(!inc.learnset.is_empty());
        let my = d.sp(d.species_id("charizardmegay").unwrap());
        assert!(!my.learnset.is_empty());
    }
}
