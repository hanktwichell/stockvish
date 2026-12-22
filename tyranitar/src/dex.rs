//! Showdown's data for the format (data/dex.json, written by tools/extract.js), with the moves, abilities and items the
//! simulator has special rules for resolved to enums once, at load.
use serde::Deserialize;
use std::collections::HashMap;
use std::sync::OnceLock;

macro_rules! ids {
    ($name:ident { $($v:ident),* $(,)? }) => {
        #[derive(Clone, Copy, PartialEq, Eq, Debug, Hash)]
        #[repr(u8)]
        pub enum $name { None, $($v),* }
        impl $name {
            pub fn from_id(id: &str) -> $name {
                $(if id.eq_ignore_ascii_case(stringify!($v)) { return $name::$v; })*
                $name::None
            }
            pub const ALL: &'static [&'static str] = &[$(stringify!($v)),*];
        }
    };
}

// Abilities with a rule in the simulator
ids!(Ab {
    Intimidate, GrassySurge, ElectricSurge, PsychicSurge, MistySurge, Drizzle, Drought, SandStream, SnowWarning, Unburden,
    FlashFire, Prankster, LiquidVoice, Adaptability, LightningRod, ArmorTail, QueenlyMajesty, DragonsMaw, Defiant,
    Transistor, CursedBody, RoughSkin, Blaze, Torrent, Overgrow, Swarm, Levitate, FlowerVeil, ClearBody, WhiteSmoke,
    GoodAsGold, Stamina, Hospitality, Commander, Unaware, SandRush, SwiftSwim, Chlorophyll, SlushRush, SurgeSurfer,
    Competitive, SnowCloak, SandVeil, EmergencyExit, ToxicDebris, Pixilate, Aerilate, Refrigerate, Dragonize, Justified,
    SolidRock, Filter, InnerFocus, FlameBody, GaleWings, Oblivious, OwnTempo, Static, Scrappy, PoisonTouch, PoisonPoint,
    SpeedBoost, ToxicBoost, StormDrain, WeakArmor, Synchronize, RockHead, Regenerator, SolarPower, Technician, Multiscale,
    Protean, Unnerve, SlowStart, IronFist, HyperCutter, MagmaArmor, ThermalExchange, FriendGuard, IceBody, RainDish,
    Moody, Sharpness, MirrorArmor, Guts, Sturdy, MoldBreaker, CloudNine, Soundproof, Infiltrator, Telepathy,
    MagicBounce, Damp, Costar, ThickFat, PoisonHeal, WaterBubble, Contrary, Bulletproof, Limber, Insomnia, VitalSpirit,
    SweetVeil, CompoundEyes, NaturalCure, HugePower, PurePower, Moxie, ToughClaws, Reckless, VoltAbsorb, WaterAbsorb, DrySkin,
    MotorDrive, SapSipper, EarthEater, NoGuard, MegaLauncher, StrongJaw, FairyAura, SheerForce, SandForce, SkillLink,
    ParentalBond, ShadowTag, SpecialOrder, SpicySpray, FireMane, MegaSol, AuraGuard, PiercingDrill, UnseenFist, Eelevate,
    WaterCompaction, ShellArmor, BattleArmor, Berserk, TintedLens, Sniper, SuperLuck, Immunity, WaterVeil, PurifyingSalt,
    Fluffy, FurCoat, MarvelScale, Heatproof, Overcoat, MagicGuard, Stakeout, SupremeOverlord, Trace, Disguise, StanceChange,
    ShieldDust, ScreenCleaner, Pickpocket, EffectSpore, Gooey, Healer, ShedSkin, Hustle, Analytic, LongReach, Opportunist,
    GuardDog, Rattled, BigPecks, KeenEye, SeedSower, SandSpit, ElectricMotor, Steadfast, PunkRock, BattleBond, ZeroToHero, Stalwart,
});

// Items with a rule in the simulator. Mega Stones have none: Pokémon hold them as `Item::Stone`.
ids!(It {
    Stone, AssaultVest, FocusSash, LifeOrb, SitrusBerry, Leftovers, ChoiceScarf, ChoiceBand, ChoiceSpecs, WhiteHerb, GrassySeed,
    PsychicSeed, ElectricSeed, MistySeed, RockyHelmet, LightClay, WeaknessPolicy, ToxicOrb, FlameOrb, MentalHerb, EjectButton,
    WideLens, ExpertBelt, AirBalloon, BrightPowder, LumBerry, ScopeLens, RazorClaw, KingsRock, MirrorHerb, SafetyGoggles, CovertCloak,
    ClearAmulet, ProtectivePads, HeavyDutyBoots, ShellBell, BlackSludge, MuscleBand, WiseGlasses, Eviolite, PowerHerb,
    DampRock, HeatRock, SmoothRock, IcyRock, TerrainExtender, IronBall, LightBall, LoadedDice, OranBerry, FocusBand,
    // power +20% for one type
    DragonFang, FairyFeather, MiracleSeed, MysticWater, Magnet, Charcoal, BlackGlasses, SharpBeak, MetalCoat, NeverMeltIce,
    SoftSand, SilkScarf, SpellTag, TwistedSpoon, PoisonBarb, HardStone, SilverPowder, BlackBelt,
    // damage halved once from a super effective hit
    ShucaBerry, ChopleBerry, ColburBerry, OccaBerry, RindoBerry, KasibBerry, HabanBerry, PasshoBerry, RoseliBerry, BabiriBerry,
    ChartiBerry, WacanBerry, YacheBerry, KebiaBerry, CobaBerry, PayapaBerry, TangaBerry, ChilanBerry,
});

// Moves with a rule beyond their data
ids!(Fx {
    Struggle, FakeOut, FirstImpression, SuckerPunch, UpperHand, Protect, Detect, SpikyShield, BanefulBunker, KingsShield, Endure,
    WideGuard, QuickGuard, Tailwind, TrickRoom, Reflect, LightScreen, AuroraVeil, HelpingHand, FollowMe, RagePowder,
    Encore, Taunt, Disable, Haze, Substitute, PerishSong, Yawn, StrengthSap, Trick, PartingShot, LastRespects,
    DragonEnergy, Eruption, WaterSpout, ElectroShot, SolarBeam, PhantomForce, WeatherBall, TerrainPulse, ExpandingForce, RisingVoltage,
    GrassyGlide, StompingTantrum, KnockOff, HeavySlam, HeatCrash, LowKick, GrassKnot, Acrobatics, Facade, Feint, FreezeDry, RageFist,
    FoulPlay, Poltergeist, Thunder, Hurricane, Blizzard, GlaiveRush, BodyPress, Round, SuperFang, GyroBall, ElectroBall, StoredPower,
    Endeavor, ClangorousSoul, DireClaw, MagmaStorm, ThunderCage, Infestation, Whirlpool, FireSpin, SteelRoller, BrickBreak, PsychicFangs,
    OrderUp, BeatUp, Assurance, ThroatChop, PsychicNoise, Roost, Recover, Moonlight, MorningSun, Synthesis, LifeDew, HealPulse,
    LeechSeed, Curse, Rest, BellyDrum, Imprison, DestinyBond, AllySwitch, SkillSwap, PsychUp, Soak, WorrySeed, IceSpinner,
    HyperBeam, GigaImpact, TripleAxel, PopulationBomb, Outrage, DragonDarts, SunnyDay, RainDance, SnowScape, SandStorm, ChillyReception,
    NoRetreat, Growth, Counter, MirrorCoat, ToxicSpikes, StealthRock, Spikes, StickyWeb, Hex, InfernalParade, BitterMalice, AfterYou, Quash,
    BatonPass, BugBite, BeakBlast, Memento, EarthPower, Earthquake, Bulldoze, Toxic, ShoreUp, PainSplit, Venoshock, LashOut, Dig, Fly, DoubleShock, GrassyTerrain,
    Charge, Psyblade, TriAttack, AxeKick, WaterShuriken, SkyAttack, Clangingscales, SteelBeam, MindBlown, AlluringVoice, SaltCure, Defog, RapidSpin, MortalSpin, CrushGrip, HardPress, Fling, StoneAxe, CeaselessEdge, ElectricTerrain, PsychicTerrain, MistyTerrain,
});

pub const NORMAL: u8 = 0; pub const FIRE: u8 = 1; pub const WATER: u8 = 2; pub const ELECTRIC: u8 = 3; pub const GRASS: u8 = 4;
pub const ICE: u8 = 5; pub const FIGHTING: u8 = 6; pub const POISON: u8 = 7; pub const GROUND: u8 = 8; pub const FLYING: u8 = 9;
pub const PSYCHIC: u8 = 10; pub const BUG: u8 = 11; pub const ROCK: u8 = 12; pub const GHOST: u8 = 13; pub const DRAGON: u8 = 14;
pub const DARK: u8 = 15; pub const STEEL: u8 = 16; pub const FAIRY: u8 = 17; pub const NOTYPE: u8 = 255;

pub mod flag {
    pub const CONTACT: u32 = 1; pub const PROTECT: u32 = 2; pub const SOUND: u32 = 4; pub const POWDER: u32 = 8;
    pub const PUNCH: u32 = 16; pub const BITE: u32 = 32; pub const SLICING: u32 = 64; pub const PULSE: u32 = 128;
    pub const BULLET: u32 = 256; pub const HEAL: u32 = 512; pub const CHARGE: u32 = 1024; pub const RECHARGE: u32 = 2048;
    pub const REFLECTABLE: u32 = 4096; pub const BYPASSSUB: u32 = 8192; pub const WIND: u32 = 1 << 14; pub const DEFROST: u32 = 1 << 15;
    pub const FAILENCORE: u32 = 1 << 16; pub const CANTUSETWICE: u32 = 1 << 17; pub const DANCE: u32 = 1 << 18;
    pub const NAMES: [&str; 19] = ["contact", "protect", "sound", "powder", "punch", "bite", "slicing", "pulse", "bullet", "heal", "charge",
        "recharge", "reflectable", "bypasssub", "wind", "defrost", "failencore", "cantusetwice", "dance"];
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Cat { Physical, Special, Status }
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Target { Normal, SelfT, Ally, AllyOrSelf, Allies, AllAdjacent, Foes, FoeSide, AllySide, All, Random, Scripted }

#[derive(Deserialize, Clone, Default, Debug)]
#[serde(default)]
pub struct Sec { pub chance: u8, pub status: u8, pub vol: u8, pub boosts: Option<[i8; 7]>, #[serde(rename = "selfBoosts")] pub self_boosts: Option<[i8; 7]> }

#[derive(Deserialize, Default)]
#[serde(default)]
struct RawMove {
    id: String, name: String, #[serde(rename = "type")] ty: i32, cat: usize, bp: u16, acc: u8, prio: i8, target: String, flags: Vec<String>,
    sec: Vec<Sec>, #[serde(rename = "selfBoosts")] self_boosts: Option<[i8; 7]>, #[serde(rename = "selfOnce")] self_once: bool,
    boosts: Option<[i8; 7]>, status: u8, drain: Option<[u16; 2]>, recoil: Option<[u16; 2]>, heal: Option<[u16; 2]>,
    multihit: Option<[u8; 2]>, multiacc: bool, crit: u8, #[serde(rename = "willCrit")] will_crit: bool,
    #[serde(rename = "selfSwitch")] self_switch: bool, #[serde(rename = "forceSwitch")] force_switch: bool,
    #[serde(rename = "breaksProtect")] breaks_protect: bool, boom: bool, #[serde(rename = "ignoreDef")] ignore_def: bool,
    #[serde(rename = "ignoreAbility")] ignore_ability: bool, #[serde(rename = "hitsDef")] hits_def: bool,
    #[serde(rename = "mindBlown")] mind_blown: bool, crash: bool, stall: bool, smart: bool, vol: String,
}
pub struct Move {
    pub id: String, pub name: String, pub ty: u8, pub cat: Cat, pub bp: u16, pub acc: u8, pub prio: i8, pub target: Target, pub flags: u32,
    pub fx: Fx, pub sec: Vec<Sec>, pub self_boosts: Option<[i8; 7]>, pub self_once: bool, pub boosts: Option<[i8; 7]>, pub status: u8,
    pub drain: Option<[u16; 2]>, pub recoil: Option<[u16; 2]>, pub heal: Option<[u16; 2]>, pub multihit: Option<[u8; 2]>, pub multiacc: bool,
    pub crit: u8, pub will_crit: bool, pub self_switch: bool, pub force_switch: bool, pub breaks_protect: bool, pub boom: bool,
    pub ignore_def: bool, pub ignore_ability: bool, pub hits_def: bool, pub mind_blown: bool, pub crash: bool, pub stall: bool, pub smart: bool,
    pub confuses: bool,
    /// the simulator plays every part of the move that matters (false: a status move with no rule, or a partial one)
    pub known: bool,
}
impl Move { #[inline] pub fn has(&self, f: u32) -> bool { self.flags & f != 0 } }

#[derive(Deserialize)]
struct RawSpecies { id: String, name: String, base: String, types: Vec<u8>, stats: [u16; 6], abilities: Vec<String>, weight: u32, mega: bool, megas: HashMap<String, String> }
pub struct Species {
    pub id: String, pub name: String, pub base: String, pub types: [u8; 2], pub stats: [u16; 6], pub abilities: Vec<(String, Ab)>, pub weight: u32,
    pub mega: bool, pub megas: HashMap<String, u16>,
}
#[derive(Deserialize)]
struct RawItem { id: String, name: String, stone: bool, berry: bool, choice: bool, #[serde(default)] fling: u8 }
pub struct Item { pub id: String, pub name: String, pub kind: It, pub stone: bool, pub berry: bool, pub choice: bool, pub fling: u8 }
#[derive(Deserialize)]
struct RawAbility { id: String, name: String, breakable: bool }
#[derive(Deserialize, Clone)]
pub struct Nature { pub id: String, pub name: String, pub plus: usize, pub minus: usize }
#[derive(Deserialize)]
struct Raw { format: String, types: Vec<String>, chart: Vec<Vec<u8>>, natures: Vec<Nature>, species: Vec<RawSpecies>, items: Vec<RawItem>, abilities: Vec<RawAbility>, moves: Vec<RawMove> }

pub struct Dex {
    pub format: String, pub types: Vec<String>, pub chart: [[u8; 18]; 18], pub natures: Vec<Nature>, pub species: Vec<Species>, pub items: Vec<Item>,
    pub ability_names: HashMap<String, String>, pub moves: Vec<Move>, pub breakable: [bool; 256], pub berry: [bool; 256],
    species_ix: HashMap<String, u16>, moves_ix: HashMap<String, u16>, items_ix: HashMap<String, u16>, nature_ix: HashMap<String, u8>,
}

pub fn to_id(s: &str) -> String { s.chars().filter(|c| c.is_ascii_alphanumeric()).map(|c| c.to_ascii_lowercase()).collect() }

impl Dex {
    fn load() -> Dex {
        let raw: Raw = serde_json::from_str(include_str!("../data/dex.json")).expect("data/dex.json");
        let mut chart = [[0u8; 18]; 18];
        for a in 0..18 { for d in 0..18 { chart[a][d] = raw.chart[a][d]; } }
        let species_ix: HashMap<String, u16> = raw.species.iter().enumerate().map(|(i, s)| (s.id.clone(), i as u16)).collect();
        let species = raw.species.into_iter().map(|s| Species {
            types: [s.types[0], *s.types.get(1).unwrap_or(&NOTYPE)],
            abilities: s.abilities.iter().map(|a| (a.clone(), Ab::from_id(a))).collect(),
            megas: s.megas.iter().filter_map(|(i, m)| species_ix.get(m).map(|&x| (i.clone(), x))).collect(),
            id: s.id, name: s.name, base: s.base, stats: s.stats, weight: s.weight, mega: s.mega,
        }).collect();
        let (mut breakable, mut berry) = ([false; 256], [false; 256]);
        let mut ability_names = HashMap::new();
        for a in raw.abilities {
            let k = Ab::from_id(&a.id);
            if k != Ab::None { breakable[k as usize] = a.breakable; }
            ability_names.insert(a.id, a.name);
        }
        let items: Vec<Item> = raw.items.into_iter().map(|i| {
            let kind = if i.stone { It::Stone } else { It::from_id(&i.id) };
            if kind != It::None { berry[kind as usize] = i.berry; }
            Item { kind, id: i.id, name: i.name, stone: i.stone, berry: i.berry, choice: i.choice, fling: i.fling }
        }).collect();
        let moves: Vec<Move> = raw.moves.into_iter().map(|m| {
            let fx = Fx::from_id(&m.id);
            let cat = [Cat::Physical, Cat::Special, Cat::Status][m.cat];
            let flags = m.flags.iter().map(|f| 1u32 << flag::NAMES.iter().position(|n| n == f).unwrap()).sum();
            let plain = m.boosts.is_some() || m.status > 0 || m.vol == "confusion" || m.heal.is_some() || m.force_switch;
            Move {
                known: cat != Cat::Status || fx != Fx::None || plain,
                ty: if m.ty < 0 { NOTYPE } else { m.ty as u8 }, cat, bp: m.bp, acc: m.acc, prio: m.prio, flags, fx, sec: m.sec,
                target: match m.target.as_str() {
                    "self" => Target::SelfT, "adjacentAlly" => Target::Ally, "adjacentAllyOrSelf" => Target::AllyOrSelf, "allies" => Target::Allies,
                    "allAdjacent" => Target::AllAdjacent, "allAdjacentFoes" => Target::Foes, "foeSide" => Target::FoeSide,
                    "allySide" | "allyTeam" => Target::AllySide, "all" => Target::All, "randomNormal" => Target::Random, "scripted" => Target::Scripted,
                    _ => Target::Normal,
                },
                self_boosts: m.self_boosts, self_once: m.self_once, boosts: m.boosts, status: m.status, drain: m.drain, recoil: m.recoil, heal: m.heal,
                multihit: m.multihit, multiacc: m.multiacc, crit: m.crit.max(1), will_crit: m.will_crit, self_switch: m.self_switch,
                force_switch: m.force_switch, breaks_protect: m.breaks_protect, boom: m.boom, ignore_def: m.ignore_def, ignore_ability: m.ignore_ability,
                hits_def: m.hits_def, mind_blown: m.mind_blown, crash: m.crash, stall: m.stall, smart: m.smart, confuses: m.vol == "confusion",
                id: m.id, name: m.name,
            }
        }).collect();
        Dex {
            moves_ix: moves.iter().enumerate().map(|(i, m)| (m.id.clone(), i as u16)).collect(),
            items_ix: items.iter().enumerate().map(|(i, m)| (m.id.clone(), i as u16)).collect(),
            nature_ix: raw.natures.iter().enumerate().map(|(i, m)| (m.id.clone(), i as u8)).collect(),
            format: raw.format, types: raw.types, chart, natures: raw.natures, species, items, ability_names, moves, breakable, berry, species_ix,
        }
    }
    /// A species by name or id. Cosmetic formes the data leaves out (Gastrodon-East...) resolve to their base.
    pub fn species(&self, name: &str) -> Option<u16> {
        if let Some(&i) = self.species_ix.get(&to_id(name)) { return Some(i); }
        let base = name.rsplit_once('-').map(|x| x.0)?;
        self.species(base)
    }
    pub fn mv(&self, name: &str) -> Option<u16> { self.moves_ix.get(&to_id(name)).copied() }
    pub fn item(&self, name: &str) -> Option<u16> { self.items_ix.get(&to_id(name)).copied() }
    pub fn nature(&self, name: &str) -> Option<u8> { self.nature_ix.get(&to_id(name)).copied() }
}

pub fn dex() -> &'static Dex { static D: OnceLock<Dex> = OnceLock::new(); D.get_or_init(Dex::load) }
