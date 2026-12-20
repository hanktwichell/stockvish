//! poke-env's two scripted reference players, as other VGC agents report their results against them
//! (VGC-Bench, "One Agent, Many Teams", Nolelle's pokemon-vgc-ai): `MaxBasePowerPlayer` (spec `mbp`) and
//! `SimpleHeuristicsPlayer` (spec `sh`), ported from poke-env's `player/baselines.py` (master, Dec 2026), doubles
//! branch, rule for rule: no Mega Evolution, random team preview, poke-env's ties (the first maximum) and its quirks
//! (SH picks between the two opponents by the score before its spread multiplier; any side condition of ours, not
//! only hazards, lets it use Defog or Rapid Spin). They see only what poke-env's players see: species, types, base
//! stats, boosts, HP fractions, their own moves.
use super::player::{random_preview, Player};
use crate::dex::{dex, Category, Target, Type};
use crate::rng::{Rng, Xoshiro};
use crate::sim::choice::{Choice, SlotChoice};
use crate::state::{Battle, Mon, Pos, RequestKind};

fn type_mult(atk: Type, def: &[Type; 2]) -> f32 {
    let d = dex();
    let mut m = 1.0;
    for (i, &t) in def.iter().enumerate() {
        if i == 1 && t == def[0] {
            continue;
        }
        m *= match d.type_mod(atk, t) {
            None => 0.0,
            Some(1) => 2.0,
            Some(-1) => 0.5,
            _ => 1.0,
        };
    }
    m
}

fn mon_types(m: &Mon) -> Vec<Type> {
    let mut v = vec![m.types[0]];
    if m.types[1] != m.types[0] {
        v.push(m.types[1]);
    }
    v.retain(|&t| t != Type::Typeless);
    v
}

/// The move options of a slot for one move slot, without Mega Evolution.
fn move_opts(opts: &[SlotChoice], ms: u8) -> Vec<SlotChoice> {
    opts.iter().copied().filter(|o| matches!(o, SlotChoice::Move { slot, mega: false, .. } if *slot == ms)).collect()
}

fn usable_move_slots(opts: &[SlotChoice]) -> Vec<u8> {
    let mut v = vec![];
    for o in opts {
        if let SlotChoice::Move { slot, mega: false, .. } = *o {
            if !v.contains(&slot) {
                v.push(slot);
            }
        }
    }
    v
}

fn switches(opts: &[SlotChoice], taken: Option<u8>) -> Vec<u8> {
    opts.iter()
        .filter_map(|o| match *o {
            SlotChoice::Switch(i) if Some(i) != taken => Some(i),
            _ => None,
        })
        .collect()
}

fn move_id(b: &Battle, p: Pos, ms: u8) -> crate::dex::MoveId {
    if ms >= 4 {
        crate::ids::ids().m_struggle
    } else {
        b.m(p).moves[ms as usize]
    }
}

/// The first legal move (Showdown's `default`).
fn default_move(opts: &[SlotChoice]) -> SlotChoice {
    opts.iter().copied().find(|o| matches!(o, SlotChoice::Move { mega: false, .. })).unwrap_or(opts[0])
}

/// A switch request: each slot that must switch, by `pick` (avoiding the same Pokémon twice).
fn switch_request(b: &Battle, side: usize, rng: &mut Xoshiro, mut pick: impl FnMut(&Battle, usize, &[u8], &mut Xoshiro) -> u8) -> Choice {
    let legal = b.legal_choices(side, false);
    let mut c = Choice::PASS;
    let mut taken = None;
    for k in 0..2 {
        let opts: Vec<u8> = legal
            .iter()
            .filter_map(|x| match x.slots[k] {
                SlotChoice::Switch(i) if Some(i) != taken => Some(i),
                _ => None,
            })
            .collect();
        if opts.is_empty() {
            continue;
        }
        let i = pick(b, k, &opts, rng);
        c.slots[k] = SlotChoice::Switch(i);
        taken = Some(i);
    }
    if legal.contains(&c) {
        c
    } else {
        legal[rng.random(legal.len() as u32) as usize]
    }
}

pub struct MaxBasePowerPlayer {
    pub rng: Xoshiro,
}

impl Player for MaxBasePowerPlayer {
    fn name(&self) -> String {
        "mbp".into()
    }
    fn rng(&mut self) -> &mut Xoshiro {
        &mut self.rng
    }
    fn team_preview(&mut self, b: &Battle, side: usize) -> crate::sim::choice::TeamChoice {
        random_preview(b.sides[side].n as usize, &mut self.rng)
    }
    fn choose(&mut self, b: &Battle, side: usize) -> Choice {
        if b.request != RequestKind::Move {
            // poke-env: a forced switch is a random doubles move
            let c = b.legal_choices(side, false);
            return c[self.rng.random(c.len() as u32) as usize];
        }
        let d = dex();
        let double_target = (0..2).all(|k| b.is_active_alive(Pos::new(1 - side, k)));
        let mut c = Choice::PASS;
        let mut taken: Option<u8> = None;
        for k in 0..2 {
            let p = Pos::new(side, k);
            if !b.is_active_alive(p) {
                continue;
            }
            let opts = b.slot_options(side, k, false);
            let moves = usable_move_slots(&opts);
            let sw = switches(&opts, taken);
            if moves.is_empty() {
                if !sw.is_empty() {
                    let i = sw[self.rng.random(sw.len() as u32) as usize];
                    c.slots[k] = SlotChoice::Switch(i);
                    taken = Some(i);
                } else {
                    c.slots[k] = opts[0];
                }
                continue;
            }
            let power = |ms: u8| {
                let mv = d.mv(move_id(b, p, ms));
                let bp = mv.base_power as f32;
                if matches!(mv.target, Target::Normal | Target::Any) || !double_target {
                    bp
                } else {
                    bp * 1.5
                }
            };
            let mut best = moves[0];
            for &ms in &moves[1..] {
                if power(ms) > power(best) {
                    best = ms;
                }
            }
            let mo = move_opts(&opts, best);
            let foes: Vec<SlotChoice> =
                mo.iter().copied().filter(|o| matches!(o, SlotChoice::Move { target, .. } if *target > 0)).collect();
            let pool = if foes.is_empty() { &mo } else { &foes };
            c.slots[k] = pool[self.rng.random(pool.len() as u32) as usize];
        }
        let legal = b.legal_choices(side, false);
        if legal.contains(&c) {
            c
        } else {
            legal[self.rng.random(legal.len() as u32) as usize]
        }
    }
}

pub struct SimpleHeuristicsPlayer {
    pub rng: Xoshiro,
}

const SPEED_TIER_COEFICIENT: f32 = 0.1;
const HP_FRACTION_COEFICIENT: f32 = 0.4;
const SWITCH_OUT_MATCHUP_THRESHOLD: f32 = -2.0;

fn base_stat(m: &Mon, i: usize) -> f32 {
    dex().sp(m.species).base[i] as f32
}

fn estimate_matchup(mon: &Mon, opp: &Mon) -> f32 {
    let mut score = mon_types(mon).iter().map(|&t| type_mult(t, &opp.types)).fold(f32::MIN, f32::max);
    score -= mon_types(opp).iter().map(|&t| type_mult(t, &mon.types)).fold(f32::MIN, f32::max);
    let (s1, s2) = (base_stat(mon, 5), base_stat(opp, 5));
    if s1 > s2 {
        score += SPEED_TIER_COEFICIENT;
    } else if s2 > s1 {
        score -= SPEED_TIER_COEFICIENT;
    }
    score += mon.hp_fraction() * HP_FRACTION_COEFICIENT;
    score -= opp.hp_fraction() * HP_FRACTION_COEFICIENT;
    score
}

/// `_stat_estimation`: stat index 1..=5 (atk, def, spa, spd, spe), boosts index one less.
fn stat_estimation(m: &Mon, stat: usize) -> f32 {
    let bo = m.boosts[stat - 1] as f32;
    let boost = if bo > 1.0 { (2.0 + bo) / 2.0 } else { 2.0 / (2.0 - bo) };
    ((2.0 * base_stat(m, stat) + 31.0) + 5.0) * boost
}

fn should_switch_out(active: &Mon, opp: &Mon, bench: &[&Mon]) -> bool {
    if !bench.iter().any(|m| estimate_matchup(m, opp) > 0.0) {
        return false;
    }
    let bo = &active.boosts;
    if bo[1] <= -3 || bo[3] <= -3 {
        return true;
    }
    if bo[0] <= -3 && active.stats[1] >= active.stats[3] {
        return true;
    }
    if bo[2] <= -3 && active.stats[1] <= active.stats[3] {
        return true;
    }
    estimate_matchup(active, opp) < SWITCH_OUT_MATCHUP_THRESHOLD
}

fn expected_hits(mv: &crate::dex::MoveData) -> f32 {
    match mv.multihit {
        Some((2, 5)) => (2.0 + 3.0) / 3.0 + (4.0 + 5.0) / 6.0,
        Some((lo, _)) => lo as f32,
        None => 1.0,
    }
}

fn any_side_condition(b: &Battle, side: usize) -> bool {
    let c = &b.sides[side].cond;
    c.tailwind > 0
        || c.reflect > 0
        || c.light_screen > 0
        || c.aurora_veil > 0
        || c.safeguard > 0
        || c.mist > 0
        || c.spikes > 0
        || c.toxic_spikes > 0
        || c.stealth_rock
        || c.sticky_web
        || c.lucky_chant > 0
}

enum Pick {
    Move(u8),
    Switch(u8),
    Random,
}

impl SimpleHeuristicsPlayer {
    /// `choose_singles_move` on the pseudo-battle of our slot `k` against the opponent in slot `o`.
    fn singles(&self, b: &Battle, side: usize, k: usize, o: usize, opts: &[SlotChoice], taken: Option<u8>) -> (Pick, f32) {
        let d = dex();
        let p = Pos::new(side, k);
        let op = Pos::new(1 - side, o);
        if !b.is_active_alive(p) || !b.is_active_alive(op) {
            return (Pick::Random, 0.0);
        }
        let (active, opp) = (b.m(p), b.m(op));
        let moves = usable_move_slots(opts);
        let sw = switches(opts, taken);
        let bench: Vec<&Mon> = sw.iter().map(|&i| &b.sides[side].mons[i as usize]).collect();
        let physical_ratio = stat_estimation(active, 1) / stat_estimation(opp, 2);
        let special_ratio = stat_estimation(active, 3) / stat_estimation(opp, 4);
        if !moves.is_empty() && (!should_switch_out(active, opp, &bench) || sw.is_empty()) {
            let s = &b.sides[side];
            let n_remaining = (0..s.n as usize).filter(|&i| !s.mons[i].fainted).count();
            let os = &b.sides[1 - side];
            let n_opp_remaining = 6 - (0..os.n as usize).filter(|&i| os.mons[i].fainted).count();
            let oc = &os.cond;
            for &ms in &moves {
                let mv = d.mv(move_id(b, p, ms));
                let hazard_set = match mv.id.as_str() {
                    "spikes" => Some(oc.spikes > 0),
                    "stealthrock" => Some(oc.stealth_rock),
                    "stickyweb" => Some(oc.sticky_web),
                    "toxicspikes" => Some(oc.toxic_spikes > 0),
                    _ => None,
                };
                if n_opp_remaining >= 3 && hazard_set == Some(false) {
                    return (Pick::Move(ms), 0.0);
                } else if any_side_condition(b, side) && (mv.id == "rapidspin" || mv.id == "defog") && n_remaining >= 2 {
                    return (Pick::Move(ms), 0.0);
                }
            }
            if active.hp == active.maxhp && estimate_matchup(active, opp) > 0.0 {
                for &ms in &moves {
                    let mv = d.mv(move_id(b, p, ms));
                    if let (Some(bo), Target::User) = (mv.boosts, mv.target) {
                        let total: i32 = bo.iter().map(|&x| x as i32).sum();
                        let low = bo.iter().enumerate().filter(|(_, &v)| v > 0).map(|(i, _)| active.boosts[i]).min();
                        if total >= 2 && low.map_or(false, |l| l < 6) {
                            return (Pick::Move(ms), 0.0);
                        }
                    }
                }
            }
            let mut best = (Pick::Move(moves[0]), f32::MIN);
            for &ms in &moves {
                let mv = d.mv(move_id(b, p, ms));
                let stab = if mon_types(active).contains(&mv.typ) { 1.5 } else { 1.0 };
                let ratio = if mv.category == Category::Physical { physical_ratio } else { special_ratio };
                let acc = mv.accuracy.map_or(1.0, |a| a as f32 / 100.0);
                let score = mv.base_power as f32 * stab * ratio * acc * expected_hits(mv) * type_mult(mv.typ, &opp.types);
                if score > best.1 {
                    best = (Pick::Move(ms), score);
                }
            }
            return best;
        }
        if !sw.is_empty() {
            let mut bi = sw[0];
            for &i in &sw[1..] {
                if estimate_matchup(&b.sides[side].mons[i as usize], opp) > estimate_matchup(&b.sides[side].mons[bi as usize], opp) {
                    bi = i;
                }
            }
            return (Pick::Switch(bi), 0.0);
        }
        (Pick::Random, 0.0)
    }
}

impl Player for SimpleHeuristicsPlayer {
    fn name(&self) -> String {
        "sh".into()
    }
    fn rng(&mut self) -> &mut Xoshiro {
        &mut self.rng
    }
    fn team_preview(&mut self, b: &Battle, side: usize) -> crate::sim::choice::TeamChoice {
        random_preview(b.sides[side].n as usize, &mut self.rng)
    }
    fn choose(&mut self, b: &Battle, side: usize) -> Choice {
        if b.request != RequestKind::Move {
            // no moves: the best switch-in against the first opponent (a random one if it's gone)
            return switch_request(b, side, &mut self.rng, |b, _k, opts, rng| {
                let op = Pos::new(1 - side, 0);
                if !b.is_active_alive(op) {
                    return opts[rng.random(opts.len() as u32) as usize];
                }
                let opp = b.m(op);
                let mut bi = opts[0];
                for &i in &opts[1..] {
                    if estimate_matchup(&b.sides[side].mons[i as usize], opp) > estimate_matchup(&b.sides[side].mons[bi as usize], opp) {
                        bi = i;
                    }
                }
                bi
            });
        }
        let mut c = Choice::PASS;
        let mut taken: Option<u8> = None;
        for k in 0..2 {
            let p = Pos::new(side, k);
            if !b.is_active_alive(p) || b.m(p).vol.commanding {
                continue;
            }
            let opts = b.slot_options(side, k, false);
            let r0 = self.singles(b, side, k, 0, &opts, taken);
            let r1 = self.singles(b, side, k, 1, &opts, taken);
            let (pick, o) = if r1.1 > r0.1 { (r1.0, 1) } else { (r0.0, 0) };
            c.slots[k] = match pick {
                Pick::Switch(i) => {
                    taken = Some(i);
                    SlotChoice::Switch(i)
                }
                Pick::Move(ms) => {
                    let mo = move_opts(&opts, ms);
                    let want = (o + 1) as i8;
                    mo.iter().copied().find(|x| matches!(x, SlotChoice::Move { target, .. } if *target == want)).unwrap_or(mo[0])
                }
                Pick::Random => {
                    let pool: Vec<SlotChoice> = opts
                        .iter()
                        .copied()
                        .filter(|x| !matches!(x, SlotChoice::Move { mega: true, .. }) && !matches!(x, SlotChoice::Switch(i) if Some(*i) == taken))
                        .collect();
                    let x = pool[self.rng.random(pool.len() as u32) as usize];
                    if let SlotChoice::Switch(i) = x {
                        taken = Some(i);
                    }
                    x
                }
            };
        }
        let legal = b.legal_choices(side, false);
        if legal.contains(&c) {
            return c;
        }
        // as poke-env's join_orders falling back: the second slot plays Showdown's default
        let mut c2 = c;
        c2.slots[1] = default_move(&b.slot_options(side, 1, false));
        if legal.contains(&c2) {
            c2
        } else {
            legal[self.rng.random(legal.len() as u32) as usize]
        }
    }
}
