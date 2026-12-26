//! How hard each Pokémon hits each foe, and how fast it is: the value network's second encoding (`vnet::Enc::V2`).
//!
//! The first encoding's estimates knew only stats, boosts, STAB, the type chart, burn, Tailwind and Trick Room. These
//! also know items, abilities, weather, terrain, screens, moves whose power varies, and a Mega Evolution still to
//! come (it happens before anyone moves, so a Pokémon that can still Mega Evolve is read as its Mega form). The
//! sim's own calculation stays the reference (`tests/matchup.rs` compares them); this one works for benched Pokémon
//! too and costs a fraction of it.

use crate::dex::*;
use crate::ids::ids;
use crate::sim::damage::{resist_berry, type_boost_item};
use crate::state::*;

/// Pokémon on a side at most: four in VGC, all six in the random formats.
pub const SIDE: usize = 6;

/// What `estimate` gives, by side and Pokémon.
#[derive(Clone, Copy, Default)]
pub struct Matchup {
    /// `hit[s][i][j]`: the best attack of side s's Pokémon i on the other side's j, as a share of the target's
    /// current HP (mid roll, at most 1; just under 1 where Focus Sash or Sturdy saves it).
    pub hit: [[[f32; SIDE]; SIDE]; 2],
    /// The best attack with priority, the same way.
    pub prio: [[[f32; SIDE]; SIDE]; 2],
    /// Speed as the turn order reads it (negative in Trick Room).
    pub speed: [[f32; SIDE]; 2],
}

fn stage(b: i8) -> f32 {
    if b >= 0 {
        (2 + b as i32) as f32 / 2.0
    } else {
        2.0 / (2 - b as i32) as f32
    }
}

/// The Pokémon as it will be once it has Mega Evolved, or as it is.
fn to_come(m: &Mon, mega_used: bool) -> Mon {
    let mut m = *m;
    if let (Some(forme), false) = (m.can_mega, mega_used) {
        let d = dex();
        let sp = d.sp(forme);
        let st = crate::team::calc_stats_at(sp, &m.sp, &d.natures[m.nature as usize], m.level);
        m.species = forme;
        m.types = sp.types;
        m.stats = [m.stats[HP], st[ATK], st[DEF], st[SPA], st[SPD], st[SPE]];
        m.ability = sp.abilities.first().copied().unwrap_or(m.ability);
        m.weight_hg = sp.weight_hg;
    }
    m
}

fn ability(m: &Mon) -> AbilityId {
    if m.vol.ability_suppressed {
        NO_ABILITY
    } else {
        m.ability
    }
}

fn grounded(b: &Battle, m: &Mon, ab: AbilityId) -> bool {
    let k = ids();
    if b.field.gravity > 0 || m.vol.smack_down || m.item == k.i_ironball {
        return true;
    }
    !(m.has_type(Type::Flying) || ab == k.a_levitate || ab == k.a_eelevate || m.item == k.i_airballoon || m.vol.magnet_rise > 0)
}

/// The weather this Pokémon's own moves will meet: its ability's, if it sets one as it comes in or Mega Evolves.
fn own_weather(now: Weather, m: &Mon, ab: AbilityId, arrives: bool) -> Weather {
    let k = ids();
    if ab == k.a_megasol {
        return Weather::Sun;
    }
    if arrives {
        if ab == k.a_drought || ab == k.a_orichalcumpulse {
            return Weather::Sun;
        }
        if ab == k.a_drizzle {
            return Weather::Rain;
        }
        if ab == k.a_sandstream {
            return Weather::Sand;
        }
        if ab == k.a_snowwarning {
            return Weather::Snow;
        }
    }
    if m.item == k.i_utilityumbrella && matches!(now, Weather::Sun | Weather::Rain) {
        return Weather::None;
    }
    now
}

fn own_terrain(now: Terrain, ab: AbilityId, arrives: bool) -> Terrain {
    let k = ids();
    if arrives {
        if ab == k.a_electricsurge || ab == k.a_hadronengine {
            return Terrain::Electric;
        }
        if ab == k.a_grassysurge {
            return Terrain::Grassy;
        }
        if ab == k.a_mistysurge {
            return Terrain::Misty;
        }
        if ab == k.a_psychicsurge {
            return Terrain::Psychic;
        }
    }
    now
}

/// One attack, worked out as far as the target allows.
#[derive(Clone, Copy)]
struct Attack {
    id: MoveId,
    typ: Type,
    physical: bool,
    /// The target's stat it is measured against.
    vs_def: bool,
    /// Power with the attacker's own modifiers, times 2 / 5 of its level plus 2 (22 at 50), / 50 and the attacking stat.
    power: f32,
    /// STAB, weather, Life Orb and the rest of the final modifiers.
    fin: f32,
    flags: u32,
    spread: bool,
    priority: bool,
    /// A share of the target's HP, or fixed damage, instead of the calculation.
    fixed: Fixed,
    multi: bool,
}

#[derive(Clone, Copy, PartialEq)]
enum Fixed {
    No,
    Hp(f32),
    Half,
    /// Endeavor: down to the user's HP.
    DownTo(f32),
}

fn speed_of(b: &Battle, s: usize, m: &Mon, w: Weather, t: Terrain) -> f32 {
    let k = ids();
    let ab = ability(m);
    let mut v = m.stats[SPE] as f32 * stage(m.boosts[B_SPE]);
    if b.sides[s].cond.tailwind > 0 {
        v *= 2.0;
    }
    if (ab == k.a_swiftswim && w == Weather::Rain)
        || (ab == k.a_chlorophyll && w == Weather::Sun)
        || (ab == k.a_sandrush && w == Weather::Sand)
        || (ab == k.a_slushrush && w == Weather::Snow)
        || (ab == k.a_surgesurfer && t == Terrain::Electric)
        || (ab == k.a_unburden && m.item_lost && m.item == NO_ITEM)
    {
        v *= 2.0;
    }
    if ab == k.a_slowstart && m.vol.slow_start > 0 {
        v *= 0.5;
    }
    if ab == k.a_quickfeet && m.status != Status::None {
        v *= 1.5;
    }
    if m.item == k.i_choicescarf {
        v *= 1.5;
    }
    if m.item == k.i_ironball {
        v *= 0.5;
    }
    if m.status == Status::Par && ab != k.a_quickfeet {
        v *= 0.5;
    }
    if b.field.trick_room > 0 {
        -v
    } else {
        v
    }
}

/// The attacks of one Pokémon, up to four; returns how many.
fn attacks(b: &Battle, s: usize, m: &Mon, weather: Weather, terrain: Terrain, auras: (bool, bool), out: &mut [Attack; 4]) -> usize {
    let k = ids();
    let d = dex();
    let ab = ability(m);
    let on_ground = grounded(b, m, ab);
    let boost_item = if m.item == NO_ITEM { None } else { type_boost_item(m.item) };
    let hp_share = m.hp as f32 / m.maxhp.max(1) as f32;
    let low = m.hp as u32 * 3 <= m.maxhp as u32;
    let mut n = 0;
    for i in 0..m.nmoves as usize {
        let id = m.moves[i];
        let mv = d.mv(id);
        if mv.is_status() || m.pp[i] == 0 {
            continue;
        }
        if m.active {
            if m.vol.choice_lock.map_or(false, |l| l != id)
                || (m.vol.encore_turns > 0 && m.vol.encore_move as usize != i)
                || (m.vol.disable_turns > 0 && m.vol.disable_move == id)
                || ((id == k.m_fakeout || id == k.m_firstimpression) && m.move_actions > 0)
            {
                continue;
            }
        }
        let physical = mv.category == Category::Physical;
        let mut bp = mv.base_power as f32;
        let mut typ = mv.typ;
        let mut fixed = Fixed::No;
        let mut mult = 1f32;
        if id == k.m_weatherball {
            typ = match weather {
                Weather::Sun => Type::Fire,
                Weather::Rain => Type::Water,
                Weather::Sand => Type::Rock,
                Weather::Snow => Type::Ice,
                Weather::None => Type::Normal,
            };
            bp = if weather == Weather::None { 50.0 } else { 100.0 };
        } else if id == k.m_terrainpulse && on_ground && terrain != Terrain::None {
            typ = match terrain {
                Terrain::Electric => Type::Electric,
                Terrain::Grassy => Type::Grass,
                Terrain::Misty => Type::Fairy,
                _ => Type::Psychic,
            };
            bp = 100.0;
        } else if mv.bp_callback {
            if id == k.m_eruption || id == k.m_waterspout || id == k.m_dragonenergy {
                bp = (bp * hp_share).max(1.0);
            } else if id == k.m_lastrespects {
                bp = 50.0 + 50.0 * b.sides[s].fainted_total as f32;
            } else if id == k.m_acrobatics && m.item == NO_ITEM {
                bp *= 2.0;
            } else if id == k.m_ragefist {
                bp = (50.0 + 50.0 * m.times_attacked as f32).min(350.0);
            } else if id == k.m_storedpower || id == k.m_powertrip {
                bp += 20.0 * m.boosts.iter().filter(|&&x| x > 0).map(|&x| x as f32).sum::<f32>();
            } else if id == k.m_tripleaxel {
                bp = 120.0;
            } else if id == k.m_reversal || id == k.m_flail {
                bp = if hp_share < 0.1 { 150.0 } else if hp_share < 0.35 { 90.0 } else { 30.0 };
            } else if bp == 0.0 {
                bp = 60.0;
            }
        } else if mv.level_damage || id == k.m_seismictoss || id == k.m_nightshade {
            fixed = Fixed::Hp(m.level as f32);
        } else if let Some(f) = mv.fixed_damage {
            fixed = Fixed::Hp(f as f32);
        } else if id == k.m_superfang || id == k.m_ruination || id == k.m_naturesmadness {
            fixed = Fixed::Half;
        } else if id == k.m_endeavor {
            fixed = Fixed::DownTo(m.hp as f32);
        } else if mv.ohko {
            fixed = Fixed::Half;
        } else if bp == 0.0 {
            bp = 60.0;
        }
        // the type an ability gives it
        if typ == Type::Normal && id != k.m_weatherball && id != k.m_terrainpulse {
            let to = if ab == k.a_pixilate {
                Some(Type::Fairy)
            } else if ab == k.a_aerilate {
                Some(Type::Flying)
            } else if ab == k.a_refrigerate {
                Some(Type::Ice)
            } else if ab == k.a_galvanize {
                Some(Type::Electric)
            } else if ab == k.a_dragonize {
                Some(Type::Dragon)
            } else {
                None
            };
            if let Some(t) = to {
                typ = t;
                mult *= 1.2;
            }
        }
        if ab == k.a_liquidvoice && mv.has(flags::SOUND) {
            typ = Type::Water;
        }
        // hits
        let mut multi = false;
        if let Some((lo, hi)) = mv.multihit {
            multi = true;
            if id != k.m_tripleaxel && id != k.m_triplekick {
                mult *= if ab == k.a_skilllink || lo == hi { hi as f32 } else { 3.1 };
            }
        } else if ab == k.a_parentalbond && !mv.target.is_spread() {
            multi = true;
            mult *= 1.25;
        }
        // power: the attacker's ability and item, terrain, the move's own conditions
        if ab == k.a_technician && bp <= 60.0 {
            mult *= 1.5;
        }
        if (ab == k.a_ironfist && mv.has(flags::PUNCH)) || (ab == k.a_reckless && (mv.recoil.is_some() || mv.has_crash_damage)) {
            mult *= 1.2;
        }
        if (ab == k.a_toughclaws && mv.has(flags::CONTACT))
            || (ab == k.a_sheerforce && (mv.has_sheer_force || !mv.secondaries.is_empty()))
            || (ab == k.a_punkrock && mv.has(flags::SOUND))
            || (ab == k.a_sandforce && weather == Weather::Sand && matches!(typ, Type::Rock | Type::Ground | Type::Steel))
        {
            mult *= 1.3;
        }
        if (ab == k.a_strongjaw && mv.has(flags::BITE))
            || (ab == k.a_megalauncher && mv.has(flags::PULSE))
            || (ab == k.a_sharpness && mv.has(flags::SLICING))
            || (ab == k.a_steelyspirit && typ == Type::Steel)
        {
            mult *= 1.5;
        }
        if ab == k.a_supremeoverlord {
            mult *= 1.0 + 0.1 * (b.sides[s].fainted_total as f32).min(5.0);
        }
        if (typ == Type::Fairy && (ab == k.a_fairyaura || auras.0)) || (typ == Type::Dark && (ab == k.a_darkaura || auras.1)) {
            mult *= 1.33;
        }
        if boost_item == Some(typ) {
            mult *= 1.2;
        }
        if on_ground {
            mult *= match terrain {
                Terrain::Electric if typ == Type::Electric => 1.3,
                Terrain::Grassy if typ == Type::Grass => 1.3,
                Terrain::Psychic if typ == Type::Psychic => 1.3,
                _ => 1.0,
            };
        }
        let mut spread = mv.target.is_spread();
        if id == k.m_expandingforce && terrain == Terrain::Psychic && on_ground {
            mult *= 1.5;
            spread = true;
        }
        if (id == k.m_facade && m.status != Status::None && m.status != Status::Slp)
            || (ab == k.a_toxicboost && physical && matches!(m.status, Status::Psn | Status::Tox))
        {
            mult *= 2.0;
        }
        if id == k.m_solarbeam || id == k.m_solarblade {
            // a turn to charge outside the sun, unless Power Herb skips it
            if weather != Weather::Sun {
                mult *= if weather == Weather::None { 0.5 } else { 0.25 };
            }
        } else if mv.has(flags::CHARGE) && m.item != k.i_powerherb && !(id == k.m_electroshot && weather == Weather::Rain) {
            mult *= 0.5;
        }
        // the attacking stat
        let (st, bo) = if let Some(o) = mv.override_offensive_stat {
            (o, o - 1)
        } else if physical {
            (ATK, ATK - 1)
        } else {
            (SPA, SPA - 1)
        };
        let boost = m.boosts[bo];
        let mut atk = m.stats[st] as f32 * stage(if mv.will_crit { boost.max(0) } else { boost });
        if physical {
            if ab == k.a_hugepower || ab == k.a_purepower {
                atk *= 2.0;
            }
            if (ab == k.a_guts && m.status != Status::None) || ab == k.a_hustle || ab == k.a_gorillatactics {
                atk *= 1.5;
            }
            if ab == k.a_slowstart && m.vol.slow_start > 0 {
                atk *= 0.5;
            }
            if m.item == k.i_choiceband {
                atk *= 1.5;
            }
            if ab == k.a_orichalcumpulse && weather == Weather::Sun {
                atk *= 1.33;
            }
        } else {
            if m.item == k.i_choicespecs {
                atk *= 1.5;
            }
            if ab == k.a_solarpower && weather == Weather::Sun {
                atk *= 1.5;
            }
            if ab == k.a_hadronengine && terrain == Terrain::Electric {
                atk *= 1.33;
            }
        }
        if low
            && ((ab == k.a_blaze && typ == Type::Fire)
                || (ab == k.a_torrent && typ == Type::Water)
                || (ab == k.a_overgrow && typ == Type::Grass)
                || (ab == k.a_swarm && typ == Type::Bug))
        {
            atk *= 1.5;
        }
        if ((m.vol.flash_fire || ab == k.a_firemane) && typ == Type::Fire)
            || (ab == k.a_steelworker && typ == Type::Steel)
            || (ab == k.a_dragonsmaw && typ == Type::Dragon)
            || (ab == k.a_rockypayload && typ == Type::Rock)
        {
            atk *= 1.5;
        }
        if ab == k.a_transistor && typ == Type::Electric {
            atk *= 1.3;
        }
        if ab == k.a_waterbubble && typ == Type::Water {
            atk *= 2.0;
        }
        if ab == k.a_defeatist && hp_share <= 0.5 {
            atk *= 0.5;
        }
        // the final modifiers that don't depend on the target
        let mut fin = 0.925;
        fin *= match weather {
            Weather::Sun if typ == Type::Fire || id == k.m_hydrosteam => 1.5,
            Weather::Sun if typ == Type::Water => 0.5,
            Weather::Rain if typ == Type::Water => 1.5,
            Weather::Rain if typ == Type::Fire => 0.5,
            _ => 1.0,
        };
        if m.has_type(typ) || ab == k.a_protean || ab == k.a_libero {
            fin *= if ab == k.a_adaptability { 2.0 } else { 1.5 };
        }
        if m.status == Status::Brn && physical && ab != k.a_guts && id != k.m_facade {
            fin *= 0.5;
        }
        if m.item == k.i_lifeorb {
            fin *= 1.3;
        }
        if mv.will_crit {
            fin *= 1.5;
        }
        let vs_def = mv.override_defensive_stat.map_or(physical, |x| x == DEF);
        out[n] = Attack {
            id,
            typ,
            physical,
            vs_def,
            power: (2 * m.level as u32 / 5 + 2) as f32 * bp * mult * atk / 50.0,
            fin,
            flags: mv.flags,
            spread,
            priority: mv.priority > 0 || (id == k.m_grassyglide && terrain == Terrain::Grassy && on_ground),
            fixed,
            multi,
        };
        n += 1;
    }
    n
}

/// A defender, with what doesn't depend on the attack.
#[derive(Clone, Copy)]
struct Guard {
    types: [Type; 2],
    def: f32,
    spd: f32,
    def_stage: f32,
    spd_stage: f32,
    ab: AbilityId,
    grounded: bool,
    full: bool,
    berry: Option<Type>,
    friend_guard: bool,
}

fn guard(b: &Battle, s: usize, i: usize, m: &Mon) -> Guard {
    let k = ids();
    let ab = ability(m);
    let w = b.field.weather;
    let mut def = m.stats[DEF] as f32;
    let mut spd = m.stats[SPD] as f32;
    if w == Weather::Snow && m.has_type(Type::Ice) {
        def *= 1.5;
    }
    if w == Weather::Sand && m.has_type(Type::Rock) {
        spd *= 1.5;
    }
    if m.item == k.i_assaultvest {
        spd *= 1.5;
    }
    if ab == k.a_furcoat {
        def *= 2.0;
    }
    if ab == k.a_marvelscale && m.status != Status::None {
        def *= 1.5;
    }
    let side = &b.sides[s];
    let friend_guard = m.active
        && (0..side.n as usize).any(|j| j != i && side.mons[j].active && side.mons[j].alive() && ability(&side.mons[j]) == k.a_friendguard);
    Guard {
        types: m.types,
        def,
        spd,
        def_stage: stage(m.boosts[B_DEF]),
        spd_stage: stage(m.boosts[B_SPD]),
        ab,
        grounded: grounded(b, m, ab),
        full: m.hp == m.maxhp,
        berry: if m.item == NO_ITEM { None } else { resist_berry(m.item) },
        friend_guard,
    }
}

/// The share of `t`'s current HP one attack takes (uncapped).
fn damage(b: &Battle, a: &Attack, m: &Mon, mab: AbilityId, breaks: bool, t: &Mon, g: &Guard, ts: usize, two: bool) -> f32 {
    let k = ids();
    let d = dex();
    let thp = t.hp.max(1) as f32;
    let tab = if breaks { NO_ABILITY } else { g.ab };
    let mut tm = 0i8;
    if a.typ == Type::Ground {
        let up = !g.grounded && !(breaks && !t.has_type(Type::Flying) && t.item != k.i_airballoon && t.vol.magnet_rise == 0);
        if up && a.id != k.m_thousandarrows {
            return 0.0;
        }
    }
    for ty in g.types {
        if ty == Type::Typeless {
            continue;
        }
        match d.type_mod(a.typ, ty) {
            Some(x) => tm += x,
            None if a.typ == Type::Ground => {}
            None if ty == Type::Ghost && (mab == k.a_scrappy || mab == k.a_mindseye) => {}
            None => return 0.0,
        }
    }
    if a.id == k.m_freezedry && t.has_type(Type::Water) {
        tm += 2;
    }
    if tab != NO_ABILITY {
        let immune = match a.typ {
            Type::Water => tab == k.a_waterabsorb || tab == k.a_stormdrain || tab == k.a_dryskin,
            Type::Electric => tab == k.a_voltabsorb || tab == k.a_lightningrod || tab == k.a_motordrive,
            Type::Fire => tab == k.a_flashfire || tab == k.a_wellbakedbody,
            Type::Grass => tab == k.a_sapsipper,
            Type::Ground => tab == k.a_eartheater,
            _ => false,
        };
        if immune
            || (tab == k.a_soundproof && a.flags & flags::SOUND != 0)
            || (tab == k.a_bulletproof && a.flags & flags::BULLET != 0)
            || (tab == k.a_windrider && a.flags & flags::WIND != 0)
            || (tab == k.a_wonderguard && tm <= 0)
        {
            return 0.0;
        }
    }
    match a.fixed {
        Fixed::Hp(x) => return x / thp,
        Fixed::Half => return 0.5,
        Fixed::DownTo(x) => return (1.0 - x / thp).max(0.0),
        Fixed::No => {}
    }
    let mut power = a.power;
    let mut fin = a.fin;
    if a.id == k.m_lowkick || a.id == k.m_grassknot {
        let w = t.weight_hg;
        power *= if w >= 2000 { 120.0 } else if w >= 1000 { 100.0 } else if w >= 500 { 80.0 } else if w >= 250 { 60.0 } else if w >= 100 { 40.0 } else { 20.0 } / 60.0;
    } else if a.id == k.m_heavyslam || a.id == k.m_heatcrash {
        let r = m.weight_hg / t.weight_hg.max(1);
        power *= if r >= 5 { 120.0 } else if r >= 4 { 100.0 } else if r >= 3 { 80.0 } else if r >= 2 { 60.0 } else { 40.0 } / 60.0;
    } else if a.id == k.m_foulplay {
        power *= t.stats[ATK] as f32 * stage(t.boosts[B_ATK]) / (m.stats[ATK] as f32 * stage(m.boosts[B_ATK])).max(1.0);
    } else if (a.id == k.m_hex || a.id == k.m_infernalparade) && t.status != Status::None {
        power *= 2.0;
    } else if a.id == k.m_knockoff && t.item != NO_ITEM && t.can_mega.is_none() && t.species == t.base_species {
        power *= 1.5;
    } else if (a.id == k.m_collisioncourse || a.id == k.m_electrodrift) && tm > 0 {
        power *= 1.33;
    }
    if b.field.terrain == Terrain::Misty && a.typ == Type::Dragon && g.grounded {
        power *= 0.5;
    }
    if b.field.terrain == Terrain::Grassy && (a.id == k.m_earthquake || a.id == k.m_bulldoze) && g.grounded {
        power *= 0.5;
    }
    let flat = mab == k.a_unaware || dex().mv(a.id).ignore_defensive;
    let mut def = if a.vs_def {
        g.def * if flat { 1.0 } else { g.def_stage }
    } else {
        g.spd * if flat { 1.0 } else { g.spd_stage }
    };
    if tab != NO_ABILITY {
        if (tab == k.a_thickfat && matches!(a.typ, Type::Fire | Type::Ice))
            || ((tab == k.a_heatproof || tab == k.a_waterbubble) && a.typ == Type::Fire)
            || (tab == k.a_purifyingsalt && a.typ == Type::Ghost)
            || (tab == k.a_icescales && !a.physical)
            || (tab == k.a_punkrock && a.flags & flags::SOUND != 0)
            || ((tab == k.a_fluffy || tab == k.a_auraguard) && a.flags & flags::CONTACT != 0)
            || ((tab == k.a_multiscale || tab == k.a_shadowshield) && g.full)
        {
            fin *= 0.5;
        }
        if tab == k.a_dryskin && a.typ == Type::Fire {
            fin *= 1.25;
        }
        if tab == k.a_fluffy && a.typ == Type::Fire {
            fin *= 2.0;
        }
        if (tab == k.a_filter || tab == k.a_solidrock || tab == k.a_prismarmor) && tm > 0 {
            fin *= 0.75;
        }
        if tab == k.a_unaware {
            power /= stage(m.boosts[if a.physical { B_ATK } else { B_SPA }]);
        }
    }
    if mab == k.a_tintedlens && tm < 0 {
        fin *= 2.0;
    }
    if m.item == k.i_expertbelt && tm > 0 {
        fin *= 1.2;
    }
    if g.berry == Some(a.typ) && (tm > 0 || a.typ == Type::Normal) && mab != k.a_unnerve {
        fin *= 0.5;
    }
    if g.friend_guard {
        fin *= 0.75;
    }
    if t.vol.glaive_rush > 0 {
        fin *= 2.0;
    }
    let c = &b.sides[ts].cond;
    if (c.aurora_veil > 0 || (a.physical && c.reflect > 0) || (!a.physical && c.light_screen > 0))
        && mab != k.a_infiltrator
        && a.id != k.m_brickbreak
        && a.id != k.m_psychicfangs
        && !dex().mv(a.id).will_crit
    {
        fin *= 0.667;
    }
    if a.spread && two {
        fin *= 0.75;
    }
    def = def.max(1.0);
    let mut x = (power / def + 2.0) * fin * 2f32.powi(tm as i32) / thp;
    if t.species == k.s_mimikyu && tab == k.a_disguise && !t.vol.disguise_busted {
        x = 0.125 * t.maxhp as f32 / thp;
    }
    if x >= 1.0 && g.full && !a.multi && (t.item == k.i_focussash || tab == k.a_sturdy) {
        x = 0.99;
    }
    x
}

/// Every Pokémon's best attack on every foe, and its Speed.
pub fn estimate(b: &Battle) -> Matchup {
    let k = ids();
    let mut out = Matchup::default();
    let mut mons = [[None::<Mon>; SIDE]; 2];
    let mut guards = [[None::<Guard>; SIDE]; 2];
    let mut alive = [0usize; 2];
    // no priority move gets through: Psychic Terrain (per target), Armor Tail and its like (the whole side)
    let mut wall = [false; 2];
    for s in 0..2 {
        let side = &b.sides[s];
        for i in 0..side.n as usize {
            if !side.mons[i].alive() {
                continue;
            }
            let m = to_come(&side.mons[i], side.mega_used);
            alive[s] += 1;
            let ab = ability(&m);
            wall[s] |= m.active && (ab == k.a_armortail || ab == k.a_queenlymajesty || ab == k.a_dazzling);
            guards[s][i] = Some(guard(b, s, i, &m));
            mons[s][i] = Some(m);
        }
    }
    let weather = b.weather();
    let on = |a: AbilityId| mons.iter().flatten().flatten().any(|m| m.active && ability(m) == a);
    let auras = (on(k.a_fairyaura), on(k.a_darkaura));
    for s in 0..2 {
        let o = 1 - s;
        for i in 0..b.sides[s].n as usize {
            let Some(m) = &mons[s][i] else { continue };
            let ab = ability(m);
            let arrives = !m.active || m.species != b.sides[s].mons[i].species;
            let w = own_weather(weather, m, ab, arrives);
            let t = own_terrain(b.field.terrain, ab, arrives);
            out.speed[s][i] = speed_of(b, s, m, w, t);
            let mut at = [Attack {
                id: 0,
                typ: Type::Typeless,
                physical: false,
                vs_def: false,
                power: 0.0,
                fin: 0.0,
                flags: 0,
                spread: false,
                priority: false,
                fixed: Fixed::No,
                multi: false,
            }; 4];
            // Stance Change: Aegislash attacks as a Blade
            let blade = (ab == k.a_stancechange && m.species == k.s_aegislash && m.transformed.is_none()).then(|| {
                let mut x = *m;
                let d = dex();
                x.stats = crate::team::calc_stats_at(d.sp(k.s_aegislashblade), &m.sp, &d.natures[m.nature as usize], m.level);
                x
            });
            let n = attacks(b, s, blade.as_ref().unwrap_or(m), w, t, auras, &mut at);
            let breaks = ab == k.a_moldbreaker || ab == k.a_teravolt || ab == k.a_turboblaze;
            for j in 0..b.sides[o].n as usize {
                let (Some(f), Some(g)) = (&mons[o][j], &guards[o][j]) else { continue };
                let (mut best, mut prio) = (0f32, 0f32);
                for a in &at[..n] {
                    if a.priority && ((wall[o] && !breaks) || (t == Terrain::Psychic && g.grounded)) {
                        continue;
                    }
                    let x = damage(b, a, m, ab, breaks, f, g, o, alive[o] > 1).min(1.0);
                    best = best.max(x);
                    if a.priority {
                        prio = prio.max(x);
                    }
                }
                out.hit[s][i][j] = best;
                out.prio[s][i][j] = prio;
            }
        }
    }
    out
}
