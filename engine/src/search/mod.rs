//! Search: each decision is a simultaneous-move matrix game. Both sides' joint choices are enumerated (pruned of
//! choices that can't help), each pair is simulated several times with fresh randomness and scored by the
//! evaluation, and the game is solved for a Nash mixed strategy. Samples are spent where the equilibrium puts
//! weight.

pub mod baselines;
pub mod eval;
pub mod matchup;
pub mod mcts;
pub mod features;
pub mod human;
pub mod vnet;
pub mod mlp;
pub mod nash;
pub mod player;
pub mod preview;
pub mod referee;
pub mod reply;
pub mod salnet;
pub mod style;

use crate::dex::*;
use crate::ids::ids;
use crate::rng::{Rng, Xoshiro};
use crate::sim::choice::{Choice, SlotChoice};
use crate::sim::damage::ActiveMove;
use crate::sim::Ctx;
use crate::state::*;
use crate::clock::Instant;

/// The move's type as the user's ability makes it (-ate abilities), for pruning.
fn move_type_for(b: &Battle, p: Pos, mid: MoveId) -> Type {
    let k = ids();
    let mv = dex().mv(mid);
    if mv.typ == Type::Normal && !mv.is_status() {
        let a = b.ability(p);
        if a == k.a_pixilate {
            return Type::Fairy;
        } else if a == k.a_aerilate {
            return Type::Flying;
        } else if a == k.a_refrigerate {
            return Type::Ice;
        } else if a == k.a_galvanize {
            return Type::Electric;
        } else if a == k.a_dragonize {
            return Type::Dragon;
        }
    }
    mv.typ
}

/// Whether it could be snowing by the time a side's Pokémon moves, though it isn't yet: a Mega Evolution that brings
/// it (Mega Froslass, whose Aurora Veil on the turn it evolves is the point of its teams), one of ours that brings it in
/// from the bench, or a move of the partner's.
fn snow_may_come(b: &Battle, p: Pos) -> bool {
    let k = ids();
    let d = dex();
    let brings = |sp: SpeciesId| d.sp(sp).abilities.first() == Some(&k.a_snowwarning);
    (0..2).any(|s| {
        !b.sides[s].mega_used
            && b.sides[s].active.iter().any(|&i| i < 6 && !b.sides[s].mons[i as usize].fainted && b.sides[s].mons[i as usize].can_mega.map_or(false, brings))
    }) || {
        let own = &b.sides[p.side as usize];
        (0..own.n as usize).any(|i| !own.active.contains(&(i as u8)) && !own.mons[i].fainted && own.mons[i].ability == k.a_snowwarning)
            || b.ally_alive(p).map_or(false, |q| b.m(q).moves.iter().any(|&m| d.mv(m).weather.as_deref().map_or(false, |w| Weather::parse(w) == Weather::Snow)))
    }
}

/// Options that can't be right: status moves that must fail, single-target attacks into an immunity, Protect
/// right after Protect, setting a weather/terrain/Tailwind/screen that is already up.
pub fn slot_useless(b: &Battle, p: Pos, o: &SlotChoice) -> bool {
    let k = ids();
    let d = dex();
    let SlotChoice::Move { slot, target, mega } = *o else { return false };
    if slot == 4 {
        return false;
    }
    let m = b.m(p);
    let mid = m.moves[slot as usize];
    let mv = d.mv(mid);
    let side = p.side as usize;
    let tpos = if target != 0 { p.from_loc(target) } else { None };
    let tgt_alive = tpos.map_or(false, |t| b.is_active_alive(t));
    // the user's own side
    if mv.stalling && m.vol.stall_counter > 1 && mv.target == Target::User {
        return true;
    }
    if mid == k.m_tailwind && b.sides[side].cond.tailwind > 1 {
        return true;
    }
    if (mid == k.m_reflect && b.sides[side].cond.reflect > 1)
        || (mid == k.m_lightscreen && b.sides[side].cond.light_screen > 1)
        || (mid == k.m_auroraveil && (b.sides[side].cond.aurora_veil > 1 || (b.weather() != Weather::Snow && !snow_may_come(b, p))))
    {
        return true;
    }
    if let Some(w) = mv.weather.as_deref() {
        if Weather::parse(w) == b.field.weather && b.field.weather != Weather::None {
            return true;
        }
    }
    if let Some(t) = mv.terrain.as_deref() {
        if Terrain::parse(t) == b.field.terrain && b.field.terrain != Terrain::None {
            return true;
        }
    }
    if mv.target == Target::AdjacentAlly && b.ally_alive(p).is_none() {
        return true;
    }
    let Some(t) = tpos else { return false };
    if !tgt_alive {
        return false;
    }
    let tm = b.m(t);
    let foe = t.side != p.side;
    if mv.is_status() {
        if foe {
            if let Some(st) = mv.status {
                if tm.status != Status::None || b.sides[t.side as usize].cond.safeguard > 0 {
                    return true;
                }
                let immune = match st {
                    Status::Par => tm.has_type(Type::Electric) || (mid == k.m_thunderwave && tm.has_type(Type::Ground)),
                    Status::Brn => tm.has_type(Type::Fire),
                    Status::Psn | Status::Tox => tm.has_type(Type::Poison) || tm.has_type(Type::Steel),
                    Status::Slp => b.ability(t) == k.a_insomnia || b.ability(t) == k.a_vitalspirit,
                    _ => false,
                };
                if immune {
                    return true;
                }
            }
            if mv.has(flags::POWDER) && (tm.has_type(Type::Grass) || b.ability(t) == k.a_overcoat || b.item(t) == k.i_safetygoggles) {
                return true;
            }
            if mid == k.m_taunt && tm.vol.taunt_turns > 0 {
                return true;
            }
            if mid == k.m_encore && (tm.last_move.is_none() || tm.vol.encore_turns > 0) {
                return true;
            }
            if b.ability(t) == k.a_goodasgold {
                return true;
            }
            if b.ability(p) == k.a_prankster && tm.has_type(Type::Dark) && mv.priority >= 0 {
                return true;
            }
        }
        return false;
    }
    // a single-target attack into a type immunity (spread moves still hit the other target)
    if !mv.target.is_spread() && !mv.ignore_immunity.unwrap_or(false) {
        let mut am = ActiveMove::new(mid);
        am.typ = move_type_for(b, p, mid);
        // the weather gives Weather Ball its type, and may yet change
        if mid != k.m_weatherball && b.move_immune(p, t, &am) {
            // a Pokémon that Mega Evolves this turn attacks with the new ability (Aerilate, Scrappy)
            if let Some(forme) = m.can_mega.filter(|_| mega) {
                let mut after = *b;
                after.sides[side].mons[b.sides[side].active[p.slot as usize] as usize].ability = d.sp(forme).abilities.first().copied().unwrap_or(m.ability);
                am.typ = move_type_for(&after, p, mid);
                return after.move_immune(p, t, &am);
            }
            return true;
        }
    }
    false
}

thread_local! {
    /// Whether the root's search tries a second Protect in a row (a one in three chance): 0 never, 1 for them, 2 for us
    /// too. A player's own setting (`ag=`), over $VGC_AGAIN. People do it on about one turn in 25.
    pub static AGAIN: std::cell::Cell<Option<u8>> = const { std::cell::Cell::new(None) };
}

fn again() -> u8 {
    static ENV: std::sync::OnceLock<u8> = std::sync::OnceLock::new();
    AGAIN.with(|c| c.get()).unwrap_or_else(|| *ENV.get_or_init(|| std::env::var("VGC_AGAIN").ok().and_then(|x| x.parse().ok()).unwrap_or(0)))
}

thread_local! {
    /// With several guesses at their sets (closed sheets): whether the first pass tries each of their choices in all the
    /// guesses together (N times) instead of twice in each, a guess without its own games reading the others'. 0 off. A
    /// player's own setting (`fp=N`), over $VGC_FIRST_PASS.
    pub static FIRST_PASS: std::cell::Cell<Option<u8>> = const { std::cell::Cell::new(None) };
}

fn first_pass() -> u32 {
    static ENV: std::sync::OnceLock<u8> = std::sync::OnceLock::new();
    FIRST_PASS.with(|c| c.get()).unwrap_or_else(|| *ENV.get_or_init(|| std::env::var("VGC_FIRST_PASS").ok().and_then(|x| x.parse().ok()).unwrap_or(0))) as u32
}

/// Joint choices worth searching for `side` at the current request.
pub fn candidates(b: &Battle, side: usize) -> Vec<Choice> {
    candidates_again(b, side, false)
}

/// The same, with a second Protect in a row among them if `again`.
fn candidates_again(b: &Battle, side: usize, again: bool) -> Vec<Choice> {
    if b.request != RequestKind::Move {
        return b.legal_choices(side, false);
    }
    let mut per: [Vec<SlotChoice>; 2] = [vec![], vec![]];
    let mut can_mega = [false; 2];
    for slot in 0..2 {
        let p = Pos::new(side, slot);
        let opts = b.slot_options(side, slot, true);
        let twice = |o: &SlotChoice| matches!(*o, SlotChoice::Move { slot, .. } if slot < 4 && dex().mv(b.m(p).moves[slot as usize]).stalling);
        let kept: Vec<SlotChoice> = opts.iter().copied().filter(|o| !slot_useless(b, p, o) || (again && twice(o))).collect();
        per[slot] = if kept.is_empty() { opts } else { kept };
        can_mega[slot] = per[slot].iter().any(|o| matches!(o, SlotChoice::Move { mega: true, .. }));
    }
    let mut out = vec![];
    for a in &per[0] {
        for c in &per[1] {
            if let (SlotChoice::Switch(x), SlotChoice::Switch(y)) = (a, c) {
                if x == y {
                    continue;
                }
            }
            let ma = matches!(a, SlotChoice::Move { mega: true, .. });
            let mc = matches!(c, SlotChoice::Move { mega: true, .. });
            if ma && mc {
                continue;
            }
            // Mega Evolve whenever possible: a capable slot that moves without it, while nobody megas, is pruned
            let moves_a = matches!(a, SlotChoice::Move { .. });
            let moves_c = matches!(c, SlotChoice::Move { .. });
            let wants = (can_mega[0] && moves_a) || (can_mega[1] && moves_c);
            if wants && !ma && !mc {
                continue;
            }
            out.push(Choice { slots: [*a, *c] });
        }
    }
    if out.is_empty() {
        out = b.legal_choices(side, false);
    }
    out
}

/// Replacements after faints (or a mid-turn switch request): each side picks the maximin choice by the
/// evaluation of the position right after the switch.
pub fn replacement(b: &Battle, cx: &mut Ctx) -> [Choice; 2] {
    let c0 = b.legal_choices(0, false);
    let c1 = b.legal_choices(1, false);
    if c0.len() == 1 && c1.len() == 1 {
        return [c0[0], c1[0]];
    }
    // six a side: up to a dozen choices each, so each side answers the other's in turn instead of trying every pair
    if b.sides.iter().any(|s| s.n > 4) && c0.len() > 1 && c1.len() > 1 {
        let mut at = [0usize; 2];
        for side in [0, 1, 0] {
            let own = if side == 0 { &c0 } else { &c1 };
            let mut best = (f32::MIN, 0);
            for i in 0..own.len() {
                let mut t = *b;
                t.choose(cx, if side == 0 { [c0[i], c1[at[1]]] } else { [c0[at[0]], c1[i]] });
                let v = eval::evaluate(&t);
                let v = if side == 0 { v } else { 1.0 - v };
                if v > best.0 {
                    best = (v, i);
                }
            }
            at[side] = best.1;
        }
        return [c0[at[0]], c1[at[1]]];
    }
    let mut v = vec![0f32; c0.len() * c1.len()];
    for i in 0..c0.len() {
        for j in 0..c1.len() {
            let mut t = *b;
            t.choose(cx, [c0[i], c1[j]]);
            v[i * c1.len() + j] = eval::evaluate(&t);
        }
    }
    let best0 = (0..c0.len())
        .max_by(|&a, &b2| {
            let ma = (0..c1.len()).map(|j| v[a * c1.len() + j]).fold(f32::MAX, f32::min);
            let mb = (0..c1.len()).map(|j| v[b2 * c1.len() + j]).fold(f32::MAX, f32::min);
            ma.partial_cmp(&mb).unwrap()
        })
        .unwrap();
    let best1 = (0..c1.len())
        .min_by(|&a, &b2| {
            let ma = (0..c0.len()).map(|i| v[i * c1.len() + a]).fold(f32::MIN, f32::max);
            let mb = (0..c0.len()).map(|i| v[i * c1.len() + b2]).fold(f32::MIN, f32::max);
            ma.partial_cmp(&mb).unwrap()
        })
        .unwrap();
    [c0[best0], c1[best1]]
}

/// One side's replacement choice (see `replacement`).
pub fn replacement_for(b: &Battle, side: usize, rng: &mut Xoshiro) -> Choice {
    let mut cx = Ctx::new(rng);
    replacement(b, &mut cx)[side]
}

/// Applies both choices and settles any switch requests that follow, until the next move request or the end.
pub fn advance(b: &mut Battle, cx: &mut Ctx, ch: [Choice; 2]) {
    b.choose(cx, ch);
    let mut guard = 0;
    while b.request == RequestKind::Switch && !b.ended && guard < 8 {
        guard += 1;
        let r = replacement(b, cx);
        b.choose(cx, r);
    }
}

thread_local! {
    /// The opponent's play as given (choice, probability), in place of the human policy for `SearchParams::human`'s
    /// share: with human 1, the search best-responds to it (the exploiter, `player::ExploitPlayer`).
    pub static OPP_PRIOR: std::cell::RefCell<Option<Vec<(Choice, f32)>>> = const { std::cell::RefCell::new(None) };
}

#[derive(Clone, Debug)]
pub struct SearchParams {
    pub time_ms: u64,
    /// Fraction of the time spent on two-turn lookahead for the pairs that matter (0 = one turn only).
    pub deep: f32,
    pub threads: usize,
    /// Stop after this many simulations (0: no limit).
    pub max_sims: u64,
    pub seed: u64,
    /// The lookahead phase plays this many turns greedily after the pair instead of solving the next turn's matrix
    /// game (0: the matrix game).
    pub rollout: u16,
    /// The lookahead phase visits a persistent SM-MCTS tree below each pair, this many turns deep (0: a fresh
    /// one-sample matrix game per lookahead sample).
    pub tree_depth: u8,
    /// Weight of the human policy (`human::model()`) in the opponent's play: the opponent plays it with this
    /// probability and its best strategy otherwise (a restricted Nash response; 0: plain Nash).
    pub human: f32,
}

impl Default for SearchParams {
    fn default() -> Self {
        SearchParams { time_ms: 1000, deep: 0.5, threads: 1, max_sims: 0, seed: 1, rollout: 0, tree_depth: 0, human: 0.0 }
    }
}

#[derive(Clone, Debug)]
pub struct SearchResult {
    pub choices: Vec<Choice>,
    pub policy: Vec<f32>,
    /// Expected win probability for the searching side.
    pub value: f32,
    pub opp_choices: Vec<Choice>,
    pub opp_policy: Vec<f32>,
    /// The opponent's equilibrium mix in the game without the human prior (block 0; `opp_policy` when the prior is
    /// off; may be empty), and the human policy's probabilities of its choices (empty when not computed).
    pub opp_eq: Vec<f32>,
    pub opp_human: Vec<f32>,
    /// Each of our choices' expected win probability against the opponent's play as the search ends (its strategy,
    /// mixed with the human policy by the prior's weight): what a choice is worth, for game review. Empty when not
    /// computed.
    pub row_values: Vec<f32>,
    /// Each of our choices' worst value over the opponent's plausible replies (the columns with at least 3% of the
    /// opponent model's weight, and its three likeliest): the cautious style's measure. Empty when not computed.
    pub row_worst: Vec<f32>,
    /// The game's value with no human prior (both sides at equilibrium): the side-neutral win chance, `value`
    /// when the prior is off.
    pub eq_value: f32,
    pub sims: u64,
    pub ms: u64,
}

impl SearchResult {
    /// The choice to play: a draw from the mixed strategy (dust below 3% removed).
    pub fn pick(&self, rng: &mut dyn Rng) -> Choice {
        self.pick_cut(rng, 0.03)
    }
    /// A draw from the mixed strategy without the choices below `cut`.
    pub fn pick_cut(&self, rng: &mut dyn Rng, cut: f32) -> Choice {
        let tot: f32 = self.policy.iter().filter(|&&p| p >= cut).sum();
        if tot <= 0.0 {
            return self.best();
        }
        let mut r = rng.random(1 << 24) as f32 / (1 << 24) as f32 * tot;
        for (c, &p) in self.choices.iter().zip(&self.policy) {
            if p < cut {
                continue;
            }
            if r < p {
                return *c;
            }
            r -= p;
        }
        self.best()
    }
    pub fn best(&self) -> Choice {
        let i = (0..self.policy.len()).max_by(|&a, &b| self.policy[a].partial_cmp(&self.policy[b]).unwrap()).unwrap();
        self.choices[i]
    }
}

/// Value of the position for side 0 after one sample of (c0, c1); with `deep`, the next turn is searched too.
/// Also returns how many turn simulations it took.
/// The value for `side` of `ours` against `theirs` this turn, averaged over `k` samples (the next turn's position
/// by the evaluation): `offeval`'s score of a choice against what the opponent really did.
pub fn value_pair(b: &Battle, side: usize, ours: Choice, theirs: Choice, k: u32, seed: u64) -> f32 {
    let mut rng = Xoshiro::new(seed);
    let (c0, c1) = if side == 0 { (ours, theirs) } else { (theirs, ours) };
    let v: f32 = (0..k).map(|_| sample_pair(b, c0, c1, &mut rng, false).0).sum::<f32>() / k as f32;
    if side == 0 { v } else { 1.0 - v }
}

/// As `value_pair`, with the next turn searched as a matrix game (`sample_pair`'s `deep`).
pub fn value_pair_deep(b: &Battle, side: usize, ours: Choice, theirs: Choice, k: u32, seed: u64) -> f32 {
    let mut rng = Xoshiro::new(seed);
    let (c0, c1) = if side == 0 { (ours, theirs) } else { (theirs, ours) };
    let v: f32 = (0..k).map(|_| sample_pair(b, c0, c1, &mut rng, true).0).sum::<f32>() / k as f32;
    if side == 0 { v } else { 1.0 - v }
}

fn sample_pair(b: &Battle, c0: Choice, c1: Choice, rng: &mut Xoshiro, deep: bool) -> (f32, u32) {
    sample_pair_r(b, c0, c1, rng, deep, 0)
}

fn sample_pair_r(b: &Battle, c0: Choice, c1: Choice, rng: &mut Xoshiro, deep: bool, rollout: u16) -> (f32, u32) {
    let mut t = *b;
    {
        let mut cx = Ctx::new(rng);
        advance(&mut t, &mut cx, [c0, c1]);
    }
    if deep && rollout > 0 {
        let mut p0 = player::GreedyPlayer { rng: Xoshiro::new(rng.next_u64()) };
        let mut p1 = player::GreedyPlayer { rng: Xoshiro::new(rng.next_u64()) };
        let mut n = 1;
        for _ in 0..rollout {
            if t.ended || t.request != RequestKind::Move {
                break;
            }
            use player::Player;
            let a = p0.choose(&t, 0);
            let c = p1.choose(&t, 1);
            let mut cx = Ctx::new(rng);
            advance(&mut t, &mut cx, [a, c]);
            n += 1;
        }
        return (eval::evaluate(&t), n);
    }
    if deep {
        let (v, n) = nested_value_count(&t, rng);
        (v, n + 1)
    } else {
        (eval::evaluate(&t), 1)
    }
}

/// A smaller candidate set for nested nodes: per slot the three most damaging attacks, every status move that
/// isn't useless, and one switch.
pub fn reduced_candidates(b: &Battle, side: usize) -> Vec<Choice> {
    if b.request != RequestKind::Move {
        return b.legal_choices(side, false);
    }
    let full = candidates(b, side);
    let mut keep: [Vec<SlotChoice>; 2] = [vec![], vec![]];
    for slot in 0..2 {
        let p = Pos::new(side, slot);
        let mut opts: Vec<SlotChoice> = vec![];
        for c in &full {
            if !opts.contains(&c.slots[slot]) {
                opts.push(c.slots[slot]);
            }
        }
        if !b.is_active_alive(p) {
            keep[slot] = opts;
            continue;
        }
        let mut attacks: Vec<(f32, SlotChoice)> = vec![];
        let mut other: Vec<SlotChoice> = vec![];
        let mut switched = false;
        for o in opts {
            match o {
                SlotChoice::Move { slot: ms, .. } if ms < 4 && !dex().mv(b.m(p).moves[ms as usize]).is_status() => {
                    attacks.push((player::greedy_slot_score(b, p, &o), o));
                }
                SlotChoice::Switch(_) => {
                    if !switched {
                        other.push(o);
                        switched = true;
                    }
                }
                _ => other.push(o),
            }
        }
        attacks.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap());
        keep[slot] = attacks.into_iter().take(3).map(|x| x.1).chain(other).collect();
    }
    let out: Vec<Choice> = full.into_iter().filter(|c| keep[0].contains(&c.slots[0]) && keep[1].contains(&c.slots[1])).collect();
    if out.is_empty() {
        candidates(b, side)
    } else {
        out
    }
}

/// The value (side 0) of a position by a one-sample matrix game over the next turn's reduced choices.
pub fn nested_value(b: &Battle, rng: &mut Xoshiro) -> f32 {
    nested_value_count(b, rng).0
}

fn nested_value_count(b: &Battle, rng: &mut Xoshiro) -> (f32, u32) {
    if b.ended || b.request != RequestKind::Move {
        return (eval::evaluate(b), 0);
    }
    let c0 = reduced_candidates(b, 0);
    let c1 = reduced_candidates(b, 1);
    let (r, c) = (c0.len(), c1.len());
    if lazy() {
        let (v, n) = nash::solve_lazy(r, c, 200, 0.005, |i, j| sample_pair(b, c0[i], c1[j], rng, false).0);
        return (v, n as u32);
    }
    let mut m = vec![0f32; r * c];
    for i in 0..r {
        for j in 0..c {
            m[i * c + j] = sample_pair(b, c0[i], c1[j], rng, false).0;
        }
    }
    (nash::solve(&m, r, c, 200).value, (r * c) as u32)
}

thread_local! {
    /// The lookahead's next-turn games solved with only the pairs they need (`nash::solve_lazy`): a player's own
    /// (spec `lz=0|1`; one-thread searches only, as the others' threads don't see it), over $VGC_LAZY=1.
    pub static LAZY: std::cell::Cell<Option<bool>> = const { std::cell::Cell::new(None) };
}

fn lazy() -> bool {
    static ENV: std::sync::OnceLock<bool> = std::sync::OnceLock::new();
    LAZY.with(|c| c.get()).unwrap_or_else(|| *ENV.get_or_init(|| std::env::var("VGC_LAZY").map(|x| x == "1").unwrap_or(false)))
}

pub fn search(b: &Battle, side: usize, p: &SearchParams) -> SearchResult {
    search_multi(std::slice::from_ref(b), side, p)
}

/// Search over several guesses at the opponent's hidden information (determinizations, equally likely; our own
/// side must be the same in all). The opponent picks a strategy per guess, we pick one against them all
/// (a Bayesian matrix game, `nash::solve_blocks`). The opponent's choices and policy returned are the first guess's.
/// Common random numbers in the search's samples (`$VGC_CRN=1`; see `search_multi_with`).
fn crn_on() -> bool {
    static ON: std::sync::OnceLock<bool> = std::sync::OnceLock::new();
    *ON.get_or_init(|| std::env::var("VGC_CRN").map(|x| x == "1").unwrap_or(false))
}

thread_local! {
    /// A player's own stall bonus (arena spec `sb=X`), over $VGC_STALL_BONUS.
    pub static STALL_BONUS: std::cell::Cell<Option<f32>> = const { std::cell::Cell::new(None) };
    /// A player's own tree prior weight (arena spec `tp=X`, `mcts::MctsParams::prior`), over $VGC_TREE_PRIOR.
    pub static TREE_PRIOR: std::cell::Cell<Option<f32>> = const { std::cell::Cell::new(None) };
    /// A player's own endgame threshold (arena spec `te=N`), over $VGC_TREE_END.
    pub static TREE_END: std::cell::Cell<Option<u8>> = const { std::cell::Cell::new(None) };
}

/// Endgames only: the lookahead tree to the battle's end when this many Pokémon or fewer are left, both sides
/// together (arena spec `te=N`, over $VGC_TREE_END; 0, the default, never). Against people's real replies the tree
/// gains nothing over the whole game but does in endgames (docs/ENGINE.md, Dec 21).
pub fn tree_end() -> u8 {
    if let Some(x) = TREE_END.with(|c| c.get()) {
        return x;
    }
    static B: std::sync::OnceLock<u8> = std::sync::OnceLock::new();
    *B.get_or_init(|| std::env::var("VGC_TREE_END").ok().and_then(|x| x.parse().ok()).unwrap_or(0))
}

/// Pokémon left in the battle, both sides together.
pub fn mons_left(b: &Battle) -> u8 {
    b.sides.iter().map(|s| s.mons[..s.n as usize].iter().filter(|m| !m.fainted).count() as u8).sum()
}

fn tree_prior() -> f32 {
    if let Some(x) = TREE_PRIOR.with(|c| c.get()) {
        return x;
    }
    static B: std::sync::OnceLock<f32> = std::sync::OnceLock::new();
    *B.get_or_init(|| std::env::var("VGC_TREE_PRIOR").ok().and_then(|x| x.parse().ok()).unwrap_or(0.0))
}

/// Experiment ($VGC_STALL_BONUS=X): X win-probability points added to every cell of each of our rows, per slot of the
/// row that uses a stalling move (Protect and kin). Ladder data has the engine protecting at 8% where people do at 21%.
fn stall_bonus() -> f32 {
    if let Some(x) = STALL_BONUS.with(|c| c.get()) {
        return x;
    }
    static B: std::sync::OnceLock<f32> = std::sync::OnceLock::new();
    *B.get_or_init(|| std::env::var("VGC_STALL_BONUS").ok().and_then(|x| x.parse().ok()).unwrap_or(0.0))
}

fn stall_slots(b: &Battle, side: usize, c: &Choice) -> u32 {
    (0..2)
        .filter(|&k| match c.slots[k] {
            SlotChoice::Move { slot, .. } if slot < 4 => {
                let mi = b.sides[side].active[k] as usize;
                mi < 6 && dex().mv(b.sides[side].mons[mi].moves[slot as usize]).stalling
            }
            _ => false,
        })
        .count() as u32
}

/// The move race (`$VGC_MOVE_RACE=TURNS[/SHARE[/WEIGHT[/KEEP]]]`, spec `mr=`): the last SHARE (0.5) of a decision's time
/// plays the search's KEEP (6) best choices against the same replies with the same dice, TURNS further turns as people
/// play (`human::model`) and then the evaluation; WEIGHT (0.6) of the race and the rest of the search's value decide.
/// Games played on like that predict who really wins (docs/ENGINE.md, Dec 23). 0 turns, the default: off.
#[derive(Copy, Clone, Debug, PartialEq)]
pub struct MoveRace {
    pub turns: u16,
    pub share: f32,
    pub weight: f32,
    pub keep: usize,
}

/// How many games of the race weigh as much as the search does (a game's result between two choices is about 0.3 off,
/// the search's difference between them about 0.04).
const RACE_DOUBT: f64 = 60.0;

pub fn parse_move_race(s: &str) -> Option<MoveRace> {
    let mut it = s.split('/');
    let turns = it.next()?.parse().ok()?;
    let mut num = |d: f32| it.next().map_or(Some(d), |x| x.parse::<f32>().ok());
    let (share, weight, keep) = (num(0.5)?, num(0.6)?, num(6.0)?);
    Some(MoveRace { turns, share: share.clamp(0.05, 0.95), weight: weight.clamp(0.0, 1.0), keep: (keep as usize).max(2) })
}

thread_local! {
    /// A player's own move race, over the environment's.
    pub static MOVE_RACE: std::cell::Cell<Option<MoveRace>> = const { std::cell::Cell::new(None) };
}

fn move_race() -> Option<MoveRace> {
    static ENV: std::sync::OnceLock<Option<MoveRace>> = std::sync::OnceLock::new();
    MOVE_RACE.with(|c| c.get()).or_else(|| *ENV.get_or_init(|| std::env::var("VGC_MOVE_RACE").ok().and_then(|x| parse_move_race(&x)))).filter(|r| r.turns > 0)
}

/// One game of the move race: this turn's choices, then `turns` turns as people play them, then the evaluation (or the
/// result, once it's over). Side 0's value and the turns played.
fn played_on(b: &Battle, ch: [Choice; 2], turns: u16, seed: u64, mix: Option<salnet::Mix>) -> (f32, u32) {
    let mut rng = Xoshiro::new(seed);
    let mut t = *b;
    advance(&mut t, &mut Ctx::new(&mut rng), ch);
    let mut p = player::HumanPlayer::pair(seed, mix.map(|m| (m.play, m.net)));
    let mut n = 1;
    while n <= turns as u32 && !t.ended && t.request == RequestKind::Move {
        let c = player::HumanPlayer::both(&mut p, &t);
        advance(&mut t, &mut Ctx::new(&mut rng), c);
        n += 1;
    }
    (eval::evaluate(&t), n)
}

pub fn search_multi(dets: &[Battle], side: usize, p: &SearchParams) -> SearchResult {
    search_multi_with(dets, side, p, &[])
}

/// The most choices a side keeps in the matrix of a six-a-side position (each guess at theirs has its own), and the fewest
/// when the time is short.
const WIDE_ROWS: (usize, usize) = (40, 12);
const WIDE_COLS: (usize, usize) = (28, 7);
/// The share of the search's time the first pass over that matrix may take.
const WIDE_FIRST: f64 = 0.3;

/// How many choices of ours and of each of `guesses` of theirs to keep, so that the first pass (two games a pair) fits in
/// `games`: fewer of both sides alike.
fn wide_size(games: f64, guesses: usize) -> (usize, usize) {
    let full = (2 * WIDE_ROWS.0 * WIDE_COLS.0 * guesses) as f64;
    let k = (games / full).min(1.0).sqrt();
    let at = |(most, least): (usize, usize)| ((most as f64 * k) as usize).max(least);
    (at(WIDE_ROWS), at(WIDE_COLS))
}

/// Keeps their `most` likeliest choices of each guess, by the human policy `q` (shares made whole again).
fn keep_likely(theirs: &mut [Vec<Choice>], q: &mut Vec<f32>, most: usize) {
    let mut out = vec![];
    let mut at = 0;
    for t in theirs.iter_mut() {
        let own = &q[at..at + t.len()];
        at += t.len();
        let mut idx: Vec<usize> = (0..t.len()).collect();
        idx.sort_by(|&a, &b| own[b].total_cmp(&own[a]));
        idx.truncate(most);
        idx.sort_unstable();
        let z: f32 = idx.iter().map(|&i| own[i]).sum();
        out.extend(idx.iter().map(|&i| if z > 0.0 { own[i] / z } else { 1.0 / idx.len() as f32 }));
        *t = idx.iter().map(|&i| t[i]).collect();
    }
    *q = out;
}

/// Our choices by a quick look: one turn against the same few of their likely choices (drawn from `q` over the
/// guesses) and the same dice for each of ours. Best first (`extra` before all), with the number of games it took.
fn rank_ours(dets: &[Battle], side: usize, mine: &[Choice], extra: &[Choice], theirs: &[Vec<Choice>], q: &[f32], seed: u64) -> (Vec<usize>, usize) {
    // the better half goes on to each next round
    const ROUNDS: [usize; 3] = [6, 6, 8];
    let mut rng = Xoshiro::new(seed ^ 0x51DE_0F51);
    let mut starts = vec![0];
    for t in theirs {
        starts.push(starts.last().unwrap() + t.len());
    }
    let looks: Vec<(usize, Choice, u64)> = (0..ROUNDS.iter().sum())
        .map(|l| {
            let k = l % dets.len();
            let own = &q[starts[k]..starts[k + 1]];
            let mut u = rng.next_f64() as f32 * own.iter().sum::<f32>();
            let j = own.iter().position(|x| { u -= x; u < 0.0 }).unwrap_or(own.len() - 1);
            (k, theirs[k][j], rng.next_u64())
        })
        .collect();
    let mut score: Vec<f32> = mine.iter().map(|c| if extra.contains(c) { f32::INFINITY } else { 0.0 }).collect();
    let mut order: Vec<usize> = (0..mine.len()).collect();
    let (mut left, mut from, mut games) = (mine.len(), 0, 0);
    for n in ROUNDS {
        for &i in &order[..left] {
            for &(k, t, s) in &looks[from..from + n] {
                let (a, b) = if side == 0 { (mine[i], t) } else { (t, mine[i]) };
                let v = sample_pair_r(&dets[k], a, b, &mut Xoshiro::new(s), false, 0).0;
                score[i] += if side == 0 { v } else { 1.0 - v };
            }
        }
        games += n * left;
        from += n;
        order[..left].sort_by(|&a, &b| score[b].total_cmp(&score[a]));
        left = (left / 2).max(extra.len()).max(1);
    }
    (order, games)
}

/// `search_multi` with `extra` choices of ours added to the candidates (a choice the candidates prune, such as one a
/// player made in a game under review, still gets a value).
pub fn search_multi_with(dets: &[Battle], side: usize, p: &SearchParams, extra: &[Choice]) -> SearchResult {
    let t0 = Instant::now();
    let b = &dets[0];
    let endgame;
    let p = if p.tree_depth == 0 && tree_end() > 0 && mons_left(b) <= tree_end() {
        endgame = SearchParams { tree_depth: 99, ..p.clone() };
        &endgame
    } else {
        p
    };
    // the move race takes its share from the end
    let whole = p;
    let race = move_race().filter(|_| b.request == RequestKind::Move && human::model().is_some());
    let (cutp, widep);
    let mut p = match race {
        Some(r) => {
            let left = 1.0 - r.share;
            cutp = SearchParams { time_ms: (p.time_ms as f32 * left) as u64, max_sims: (p.max_sims as f32 * left).ceil() as u64, ..p.clone() };
            &cutp
        }
        None => p,
    };
    let mut mine = candidates_again(b, side, again() >= 2);
    for c in extra {
        if !mine.contains(c) {
            mine.push(*c);
        }
    }
    let mut theirs_k: Vec<Vec<Choice>> = vec![];
    let mut blocks: Vec<(usize, usize, f32)> = vec![];
    let mut col_of: Vec<(u16, u16)> = vec![];
    for (k, d) in dets.iter().enumerate() {
        let t = candidates_again(d, 1 - side, again() >= 1);
        blocks.push((col_of.len(), t.len(), 1.0));
        for j in 0..t.len() {
            col_of.push((k as u16, j as u16));
        }
        theirs_k.push(t);
    }
    // the human policy's play, per guess (block); or, with OPP_PRIOR set, that given play
    let lam = if p.human > 0.0 { p.human.min(1.0) } else { 0.0 };
    let prior = OPP_PRIOR.with(|o| o.borrow().clone());
    let mut q_human: Vec<f32> = match (&prior, human::model()) {
        (Some(pr), _) if lam > 0.0 => theirs_k
            .iter()
            .flat_map(|t| {
                let q: Vec<f32> = t.iter().map(|c| pr.iter().find(|x| x.0 == *c).map_or(0.0, |x| x.1)).collect();
                let z: f32 = q.iter().sum();
                q.into_iter().map(move |x| if z > 0.0 { x / z } else { 1.0 / t.len() as f32 })
            })
            .collect(),
        (None, Some(hm)) if lam > 0.0 => dets.iter().zip(&theirs_k).flat_map(|(d, t)| hm.joint_probs(d, 1 - side, t)).collect(),
        _ => vec![],
    };
    let lam = if q_human.is_empty() { 0.0 } else { lam };
    // six a side: some ninety choices each, nearly all of them switches
    if dets.iter().any(|d| d.sides.iter().any(|s| s.n > 4)) && !q_human.is_empty() {
        keep_likely(&mut theirs_k, &mut q_human, WIDE_COLS.0);
        // (a second turn solved whole costs too much here: a dozen games of it in a second, where the move race plays hundreds)
        widep = SearchParams { deep: 0.0, ..p.clone() };
        p = &widep;
        let from = Instant::now();
        let (best, games) = rank_ours(dets, side, &mine, extra, &theirs_k, &q_human, p.seed);
        let games = WIDE_FIRST * if p.max_sims > 0 {
            p.max_sims as f64
        } else {
            p.time_ms as f64 * p.threads.max(1) as f64 * games as f64 / (from.elapsed().as_secs_f64() * 1000.0).max(1e-3)
        };
        let (most, cols) = wide_size(games, dets.len());
        if std::env::var_os("VGC_PHASE_DEBUG").is_some() {
            eprintln!("wide: {} of ours ranked from {} to {} ms, {} games fit, {most} by {cols}", mine.len(), t0.elapsed().as_millis() - from.elapsed().as_millis(), t0.elapsed().as_millis(), games as u64);
        }
        let mut keep = best[..best.len().min(most.max(extra.len()))].to_vec();
        keep.sort_unstable();
        mine = keep.into_iter().map(|i| mine[i]).collect();
        keep_likely(&mut theirs_k, &mut q_human, cols);
        blocks.clear();
        col_of.clear();
        for (k, t) in theirs_k.iter().enumerate() {
            blocks.push((col_of.len(), t.len(), 1.0));
            col_of.extend((0..t.len()).map(|j| (k as u16, j as u16)));
        }
    }
    // Salamence's network in what we expect of them (`salnet::Mix`); the second look below reads the human model's own chances
    let mix = salnet::mix().filter(|_| lam > 0.0 && b.request == RequestKind::Move && dets.iter().all(|d| d.sides.iter().all(|s| s.n <= 4)));
    let mix_reply = |k: usize, q: &mut [f32]| {
        if let Some(m) = mix.filter(|_| prior.is_none()) {
            salnet::mix_in(m.net, m.reply, &dets[k], 1 - side, &theirs_k[k], q);
        }
    };
    let q_people = q_human.clone();
    if lam > 0.0 {
        for (k, &(start, len, _)) in blocks.iter().enumerate() {
            mix_reply(k, &mut q_human[start..start + len]);
        }
    }
    let theirs = theirs_k[0].clone();
    let (rows, cols) = (mine.len(), col_of.len());
    let n = rows * cols;
    // the same choice of theirs in every guess, when the first pass is shared (`FIRST_PASS`)
    let shared = if dets.len() > 1 { first_pass() } else { 0 };
    let (group, groups): (Vec<usize>, usize) = if shared > 0 {
        let mut seen: std::collections::HashMap<Choice, usize> = Default::default();
        let g = col_of.iter().map(|&(k, j)| { let m = seen.len(); *seen.entry(theirs_k[k as usize][j as usize]).or_insert(m) }).collect();
        (g, seen.len())
    } else {
        (vec![], 0)
    };
    let phases = std::env::var_os("VGC_PHASE_DEBUG").is_some();
    let mut sum = vec![0f64; n];
    let mut cnt = vec![0u32; n];
    let mut sims: u64;
    let threads = p.threads.max(1);
    let mut round = 0u64;
    let pair = |idx: usize| -> (&Battle, Choice, Choice) {
        let (i, c) = (idx / cols, idx % cols);
        let (k, j) = col_of[c];
        let t = theirs_k[k as usize][j as usize];
        let d = &dets[k as usize];
        if side == 0 {
            (d, mine[i], t)
        } else {
            (d, t, mine[i])
        }
    };
    let cost = std::sync::atomic::AtomicU64::new(0);
    // Common random numbers ($VGC_CRN=1): a cell's k-th sample draws from a stream fixed by k (and the phase), not by
    // the cell, so every choice is tried against the same damage rolls, accuracy checks and speed ties, and the
    // differences between choices, which the equilibrium is made of, carry less noise.
    let crn = crn_on();
    let crn_rng = |k: u32, deep: bool| Xoshiro::new(p.seed ^ 0xC0FF_EE00_D15E_A5E5 ^ (k as u64).wrapping_mul(0x9E37_79B9_7F4A_7C15) ^ if deep { 0xDEE9 } else { 0 });
    let run = |work: &[(usize, u32)], round: u64, deep: bool| -> Vec<(usize, f32)> {
        if threads == 1 || (work.len() < 64 && !deep) {
            let mut rng = Xoshiro::new(p.seed ^ round.wrapping_mul(0x9E37_79B9_7F4A_7C15));
            return work.iter().map(|&(idx, k)| {
                let (d, a, c) = pair(idx);
                let (v, n) = if crn {
                    sample_pair_r(d, a, c, &mut crn_rng(k, deep), deep, p.rollout)
                } else {
                    sample_pair_r(d, a, c, &mut rng, deep, p.rollout)
                };
                cost.fetch_add(n as u64, std::sync::atomic::Ordering::Relaxed);
                (idx, v)
            }).collect();
        }
        // threads take small blocks as they finish: lookahead samples differ widely in cost, and with fixed shares
        // every round waited for the slowest
        let block = if deep { 1 } else { 16 };
        let next = std::sync::atomic::AtomicUsize::new(0);
        std::thread::scope(|s| {
            let hs: Vec<_> = (0..threads)
                .map(|_| {
                    let (pair, cost, crn_rng, next, who) = (&pair, &cost, &crn_rng, &next, human::who());
                    s.spawn(move || {
                        human::put_who(who);
                        let mut out = vec![];
                        loop {
                            let at = next.fetch_add(block, std::sync::atomic::Ordering::Relaxed);
                            if at >= work.len() {
                                return out;
                            }
                            // the stream follows the block, not the thread: a seed gives the same samples however
                            // the threads share them out
                            let mut rng = Xoshiro::new(p.seed ^ round.wrapping_mul(0x9E37_79B9_7F4A_7C15) ^ ((at as u64 + 1) << 32));
                            for &(idx, k) in &work[at..(at + block).min(work.len())] {
                                let (d, a, c) = pair(idx);
                                let (v, n) = if crn {
                                    sample_pair_r(d, a, c, &mut crn_rng(k, deep), deep, p.rollout)
                                } else {
                                    sample_pair_r(d, a, c, &mut rng, deep, p.rollout)
                                };
                                cost.fetch_add(n as u64, std::sync::atomic::Ordering::Relaxed);
                                out.push((idx, v));
                            }
                        }
                    })
                })
                .collect();
            hs.into_iter().flat_map(|h| h.join().unwrap()).collect()
        })
    };
    let mut dsum = vec![0f64; n];
    let mut dcnt = vec![0u32; n];
    // persistent lookahead trees, one per thread; a pair always goes to the same tree
    let trees: Vec<std::sync::Mutex<mcts::Tree>> = (0..if p.tree_depth > 0 { threads } else { 0 })
        .map(|_| std::sync::Mutex::new(mcts::Tree::new(mcts::MctsParams { depth: p.tree_depth, prior: tree_prior(), ..Default::default() })))
        .collect();
    let run_tree = |work: &[usize], round: u64| -> Vec<(usize, f32)> {
        let one = |ti: usize, w: Vec<usize>| -> Vec<(usize, f32)> {
            let mut rng = Xoshiro::new(p.seed ^ round.wrapping_mul(0x9E37_79B9_7F4A_7C15) ^ ((ti as u64 + 1) << 40) ^ 0x5EED);
            let mut tree = trees[ti].lock().unwrap();
            let before = tree.sims;
            let out = w
                .iter()
                .map(|&idx| {
                    let (d, a, c) = pair(idx);
                    let mut t = *d;
                    {
                        let mut cx = Ctx::new(&mut rng);
                        advance(&mut t, &mut cx, [a, c]);
                    }
                    (idx, tree.visit(idx as u64 ^ 0xA11CE, &t, p.tree_depth, &mut rng))
                })
                .collect();
            cost.fetch_add(tree.sims - before + w.len() as u64, std::sync::atomic::Ordering::Relaxed);
            out
        };
        if threads == 1 {
            return one(0, work.to_vec());
        }
        std::thread::scope(|s| {
            let hs: Vec<_> = (0..threads)
                .map(|ti| {
                    let w: Vec<usize> = work.iter().copied().filter(|i| i % threads == ti).collect();
                    let (one, who) = (&one, human::who());
                    s.spawn(move || { human::put_who(who); one(ti, w) })
                })
                .collect();
            hs.into_iter().flat_map(|h| h.join().unwrap()).collect()
        })
    };
    // what our own turn 1s in earlier games against them say about these choices
    let own = human::own_opening_bonus(b, side, &mine);
    // each pair's value in one turn's games: its own, and one more's weight of the same pair's in every guess
    let pooled = |sum: &[f64], cnt: &[u32]| -> Vec<f32> {
        if groups == 0 {
            return vec![];
        }
        let mut all = vec![(0f64, 0u32); rows * groups];
        for i in 0..n {
            let a = &mut all[i / cols * groups + group[i % cols]];
            a.0 += sum[i];
            a.1 += cnt[i];
        }
        (0..n)
            .map(|i| {
                let (s, c) = all[i / cols * groups + group[i % cols]];
                if c == 0 { 0.5 } else { ((sum[i] + s / c as f64) / (cnt[i] + 1) as f64) as f32 }
            })
            .collect()
    };
    let solve = |q_human: &[f32], sum: &[f64], cnt: &[u32], dsum: &[f64], dcnt: &[u32], lam: f32| {
        let pool = pooled(sum, cnt);
        let m: Vec<f32> = (0..n)
            .map(|i| {
                let v = if dcnt[i] > 0 {
                    (dsum[i] / dcnt[i] as f64) as f32
                } else if groups > 0 {
                    pool[i]
                } else if cnt[i] > 0 {
                    (sum[i] / cnt[i] as f64) as f32
                } else {
                    0.5
                };
                if side == 0 { v } else { 1.0 - v }
            })
            .collect();
        let mut m = m;
        let sb = stall_bonus();
        if sb != 0.0 {
            for i in 0..rows {
                let k = stall_slots(b, side, &mine[i]);
                if k > 0 {
                    for x in &mut m[i * cols..(i + 1) * cols] {
                        *x += sb * k as f32;
                    }
                }
            }
        }
        if let Some(own) = &own {
            for (r, &o) in m.chunks_mut(cols).zip(own) {
                r.iter_mut().for_each(|x| *x += o);
            }
        }
        if lam > 0.0 {
            // the opponent plays the human policy with probability lam: each cell gets lam of that row's value
            // against it
            for &(start, len, _) in blocks.iter() {
                for i in 0..rows {
                    let r = &mut m[i * cols + start..i * cols + start + len];
                    let v: f32 = r.iter().zip(&q_human[start..start + len]).map(|(a, q)| a * q).sum();
                    for x in r.iter_mut() {
                        *x = lam * v + (1.0 - lam) * *x;
                    }
                }
            }
        }
        let iters = if n > 4000 { 400 } else { 1000 };
        (nash::solve_blocks(&m, rows, &blocks, iters), m)
    };
    // first pass: every pair twice, if there is time
    let all: Vec<(usize, u32)> = if groups > 0 {
        let mut cols_of: Vec<Vec<usize>> = vec![vec![]; groups];
        for (j, &g) in group.iter().enumerate() {
            cols_of[g].push(j);
        }
        // in turn round the guesses that have the choice, from another one for each pair
        (0..rows)
            .flat_map(|i| {
                let of = &cols_of;
                (0..groups).flat_map(move |g| {
                    (0..shared as usize).map(move |s| { let c = &of[g]; (i * cols + c[(i + g + s) % c.len()], (s / c.len()) as u32) })
                })
            })
            .collect()
    } else {
        (0..n).flat_map(|i| [(i, 0), (i, 1)]).collect()
    };
    if p.max_sims > 0 || groups > 0 {
        for (idx, v) in run(&all, round, false) {
            sum[idx] += v as f64;
            cnt[idx] += 1;
        }
    } else {
        // By the clock: a big table, or a crowded machine, would otherwise take several times the whole search's time. Every pair
        // once, spread over the table, until 0.85 of the time; the second tries until 0.6 of it
        let stride = (n * 5 / 8..).find(|x| gcd(*x, n) == 1).unwrap_or(1);
        for (k, share) in [(0, 0.85), (1, 0.6)] {
            let end = (p.time_ms as f64 * share) as u128;
            let work: Vec<(usize, u32)> = (0..n).map(|i| (i * stride % n, k)).collect();
            for (at, part) in work.chunks(512).enumerate() {
                if t0.elapsed().as_millis() >= end && (k > 0 || at > 0) {
                    break;
                }
                for (idx, v) in run(part, round + ((1 + at as u64 * 2 + k as u64) << 32), false) {
                    sum[idx] += v as f64;
                    cnt[idx] += 1;
                }
            }
        }
        fill_untried(cols, &mut sum, &mut cnt);
    }
    sims = cost.load(std::sync::atomic::Ordering::Relaxed);
    let first_ms = t0.elapsed().as_millis();
    // the second look (`reply`): the human model's chances again, now that every pair has been tried
    if lam > 0.0 && prior.is_none() && b.request == RequestKind::Move {
        let tap = reply::TAP.with(|t| t.borrow().is_some());
        if let (true, Some(hm)) = (tap || reply::model().is_some(), human::model()) {
            let pool = pooled(&sum, &cnt);
            for (k, &(start, len, _)) in blocks.iter().enumerate() {
                // (it was fitted on choices that were seen: the unseen ones come in after it)
                let ours = hm.as_recorded(&dets[k], side, &mine, &hm.joint_probs(&dets[k], side, &mine));
                let q = hm.as_recorded(&dets[k], 1 - side, &theirs_k[k], &q_people[start..start + len]);
                let at = |i: usize, j: usize| {
                    let x = i * cols + start + j;
                    let v = if groups > 0 { pool[x] } else { (sum[x] / cnt[x].max(1) as f64) as f32 };
                    if side == 0 { v } else { 1.0 - v }
                };
                let f = reply::features(hm, &dets[k], side, &theirs_k[k], &q, &ours, at);
                if let Some(r) = reply::model() {
                    q_human[start..start + len].copy_from_slice(&hm.with_unseen(&dets[k], 1 - side, &theirs_k[k], &r.probs(&f)));
                    mix_reply(k, &mut q_human[start..start + len]);
                }
                if k == 0 && tap {
                    reply::TAP.with(|t| *t.borrow_mut() = Some(f));
                }
            }
        }
    }
    let (mut sol, _) = solve(&q_human, &sum, &cnt, &dsum, &dcnt, lam);
    let budget = |sims: u64| (p.max_sims == 0 || sims < p.max_sims) && (t0.elapsed().as_millis() as u64) < p.time_ms;
    let shallow_ms = ((1.0 - p.deep.clamp(0.0, 1.0)) * p.time_ms as f32) as u64;
    while budget(sims) {
        round += 1;
        let deep_now = if p.max_sims > 0 {
            sims as f32 >= (1.0 - p.deep.clamp(0.0, 1.0)) * p.max_sims as f32 || (t0.elapsed().as_millis() as u64) >= shallow_ms
        } else {
            (t0.elapsed().as_millis() as u64) >= shallow_ms
        };
        if p.deep > 0.0 && deep_now {
            // two-turn lookahead on the pairs the equilibrium plays, fewest deep samples first
            let mut pri: Vec<(f32, usize)> = (0..n)
                .map(|idx| {
                    let (i, j) = (idx / cols, idx % cols);
                    let cj = if lam > 0.0 { lam * q_human[j] + (1.0 - lam) * sol.col[j] } else { sol.col[j] };
                    let w = sol.row[i] * cj + 1e-4 * (sol.row[i] + cj);
                    (w / (dcnt[idx] as f32 + 1.0), idx)
                })
                .collect();
            // a nested matrix game is ~100 turns; a rollout a few, so it takes bigger batches between solves
            let k = if p.tree_depth > 0 {
                (threads * 64).min(n)
            } else if p.rollout > 0 {
                (threads * 48).min(n)
            } else if threads > 1 {
                // several each, so that no thread waits long for the others before the next solve
                (threads * 4).min(n)
            } else {
                2.min(n)
            };
            pri.select_nth_unstable_by(k - 1, |a, b| b.0.partial_cmp(&a.0).unwrap());
            let work: Vec<usize> = pri[..k].iter().map(|x| x.1).collect();
            let res = if p.tree_depth > 0 {
                run_tree(&work, round)
            } else {
                let wk: Vec<(usize, u32)> = work.iter().map(|&i| (i, dcnt[i])).collect();
                run(&wk, round, true)
            };
            for (idx, v) in res {
                dsum[idx] += v as f64;
                dcnt[idx] += 1;
            }
            sims = cost.load(std::sync::atomic::Ordering::Relaxed);
            sol = solve(&q_human, &sum, &cnt, &dsum, &dcnt, lam).0;
            continue;
        }
        // spend samples where the equilibrium (and near-equilibrium) play is
        let er = 0.05 / rows as f32;
        let ec = 0.05 / cols as f32;
        let mut pri: Vec<(f32, usize)> = (0..n)
            .map(|idx| {
                let (i, j) = (idx / cols, idx % cols);
                let cj = if lam > 0.0 { lam * q_human[j] + (1.0 - lam) * sol.col[j] } else { sol.col[j] };
                let w = (sol.row[i] + er) * (cj + ec);
                (w / (cnt[idx] as f32 + 1.0).sqrt(), idx)
            })
            .collect();
        let k = (n / 6).max(128).min(n);
        pri.select_nth_unstable_by(k - 1, |a, b| b.0.partial_cmp(&a.0).unwrap());
        let work: Vec<usize> = pri[..k].iter().map(|x| x.1).collect();
        // two samples each, to keep the thread overhead low
        let work: Vec<(usize, u32)> = work.into_iter().flat_map(|i| [(i, cnt[i]), (i, cnt[i] + 1)]).collect();
        for (idx, v) in run(&work, round, false) {
            sum[idx] += v as f64;
            cnt[idx] += 1;
        }
        sims = cost.load(std::sync::atomic::Ordering::Relaxed);
        sol = solve(&q_human, &sum, &cnt, &dsum, &dcnt, lam).0;
    }
    if phases {
        let deep: u32 = dcnt.iter().sum();
        eprintln!("phases rows {rows} cols {cols} groups {groups} first {} ms {first_ms} shallow {} deep {deep} over {} ms {}", all.len(), cnt.iter().sum::<u32>(), dcnt.iter().filter(|&&c| c > 0).count(), t0.elapsed().as_millis());
    }
    let (sol_m, m_final) = solve(&q_human, &sum, &cnt, &dsum, &dcnt, lam);
    let csum: f32 = sol_m.col.iter().sum::<f32>().max(1e-9);
    let mut row_values: Vec<f32> = (0..rows)
        .map(|i| (0..cols).map(|j| m_final[i * cols + j] * sol_m.col[j]).sum::<f32>() / csum)
        .collect();
    // the opponent model as the search ends: its strategy mixed with the human policy by the prior's weight
    let model: Vec<f32> = (0..cols)
        .map(|j| if lam > 0.0 { lam * q_human.get(j).copied().unwrap_or(0.0) + (1.0 - lam) * sol_m.col[j] } else { sol_m.col[j] })
        .collect();
    let mut order: Vec<usize> = (0..cols).collect();
    order.sort_by(|&a, &b| model[b].partial_cmp(&model[a]).unwrap());
    let plausible: Vec<usize> = order.iter().enumerate().filter(|(k, &j)| *k < 3 || model[j] >= 0.03).map(|(_, &j)| j).collect();
    let mut row_worst: Vec<f32> = (0..rows)
        .map(|i| plausible.iter().map(|&j| m_final[i * cols + j]).fold(f32::INFINITY, f32::min))
        .collect();
    let mut sol = sol_m;
    if let Some(r) = race.filter(|_| rows > 1) {
        let mut alive: Vec<usize> = (0..rows).collect();
        alive.sort_by(|&x, &y| row_values[y].partial_cmp(&row_values[x]).unwrap());
        alive.truncate(r.keep);
        // the replies, spread over the draws as their chances are
        let tot: f32 = model.iter().sum();
        let start = Xoshiro::new(p.seed ^ 0x4ACE).next_u64() as f64 / u64::MAX as f64;
        let draw = |k: u64| {
            let mut x = ((start + k as f64 * 0.618_033_988_749_894_9).fract() as f32) * tot;
            for (j, &q) in model.iter().enumerate() {
                if x < q {
                    return j;
                }
                x -= q;
            }
            order[0]
        };
        let (mut rsum, mut k) = (vec![0f64; rows], 0u64);
        let (sims0, share) = (sims, r.share as f64);
        let raced = alive.clone();
        // the first half of what time is left for all of them, the second for the best three
        let from = t0.elapsed().as_millis() as f64;
        let left = (whole.time_ms as f64 - from).max(0.0);
        let mut halfway = (vec![], 1.0);
        let own = |i: usize| own.as_ref().map_or(0.0, |o| o[i]) as f64;
        for (stage, keep) in [(1.0, r.keep), (2.0, 3)] {
            if stage > 1.0 {
                alive.sort_by(|&x, &y| (rsum[y] + own(y) * k as f64).partial_cmp(&(rsum[x] + own(x) * k as f64)).unwrap());
                alive.truncate(keep);
                halfway = (rsum.clone(), k as f64);
            }
            loop {
                let one = |k: u64| -> Vec<(f32, u32)> {
                    let (j, sd) = (draw(k), p.seed ^ 0x4ACE ^ (k + 1).wrapping_mul(0x9E37_79B9_7F4A_7C15));
                    alive.iter().map(|&i| { let (d, a, c) = pair(i * cols + j); played_on(d, [a, c], r.turns, sd, mix) }).collect()
                };
                let res: Vec<Vec<(f32, u32)>> = if threads == 1 {
                    vec![one(k)]
                } else {
                    std::thread::scope(|s| {
                        let hs: Vec<_> = (0..threads as u64).map(|t| { let (one, who) = (&one, human::who()); s.spawn(move || { human::put_who(who); one(k + t) }) }).collect();
                        hs.into_iter().map(|h| h.join().unwrap()).collect()
                    })
                };
                k += res.len() as u64;
                for g in &res {
                    for (&i, &(v, n)) in alive.iter().zip(g) {
                        rsum[i] += if side == 0 { v } else { 1.0 - v } as f64;
                        sims += n as u64;
                    }
                }
                let time_up = t0.elapsed().as_millis() as f64 >= from + left * stage / 2.0;
                if time_up || (whole.max_sims > 0 && (sims - sims0) as f64 >= whole.max_sims as f64 * share * stage / 2.0) {
                    break;
                }
            }
        }
        if phases {
            eprintln!("race games {k} ms {}", t0.elapsed().as_millis());
        }
        // each raced choice's rate: a finalist's over all its games, another's as far from the finalists' as it was in
        // the games they shared
        let mean = |v: &[f64], n: f64| alive.iter().map(|&i| v[i]).sum::<f64>() / alive.len() as f64 / n;
        let gap = mean(&rsum, k as f64) - mean(&halfway.0, halfway.1);
        let rate = |i: usize| (own(i) + if alive.contains(&i) { rsum[i] / k as f64 } else { halfway.0[i] / halfway.1 + gap }) as f32;
        // a race cut short by the clock says little: its say grows with its games
        let trust = |i: usize| { let n = if alive.contains(&i) { k as f64 } else { halfway.1 }; r.weight * (n / (n + RACE_DOUBT)) as f32 };
        // the race's differences, at the search's level
        let shift = raced.iter().map(|&i| trust(i) * (row_values[i] - rate(i))).sum::<f32>() / raced.iter().map(|&i| trust(i)).sum::<f32>().max(1e-9);
        if std::env::var_os("VGC_RACE_DEBUG").is_some() {
            for &i in &raced {
                eprintln!("{:<40} search {:.3} race {:.3} weight {:.2} games {k}", b.choice_string(side, &mine[i]), row_values[i], rate(i), trust(i));
            }
        }
        for &i in &raced {
            let v = (row_values[i] + trust(i) * (rate(i) + shift - row_values[i])).clamp(0.0, 1.0);
            row_worst[i] = (row_worst[i] + v - row_values[i]).clamp(0.0, 1.0);
            row_values[i] = v;
        }
        // the best of them, by any reading of the result
        let top = raced.iter().map(|&i| row_values[i]).fold(f32::MIN, f32::max);
        sol.row = vec![0.0; rows];
        for &i in &raced {
            sol.row[i] = ((row_values[i] - top) / 0.01).exp();
        }
        let z: f32 = sol.row.iter().sum();
        sol.row.iter_mut().for_each(|x| *x /= z);
        sol.value = top;
    }
    let opp_policy = sol.col[..theirs.len()].to_vec();
    let (opp_eq, eq_value) = if lam > 0.0 {
        let e = solve(&q_human, &sum, &cnt, &dsum, &dcnt, 0.0).0;
        (e.col[..theirs.len()].to_vec(), e.value)
    } else {
        (opp_policy.clone(), sol.value)
    };
    let opp_human = if q_human.len() >= theirs.len() { q_human[..theirs.len()].to_vec() } else { vec![] };
    if !trees.is_empty() && std::env::var_os("VGC_TREE_DEBUG").is_some() {
        let mut per = [0u32; 16];
        let mut md = 0;
        for t in &trees {
            let t = t.lock().unwrap();
            md = md.max(t.max_depth);
            for (a, b) in per.iter_mut().zip(t.per_depth) {
                *a += b;
            }
        }
        let deep: u32 = dcnt.iter().sum();
        let used = dcnt.iter().filter(|&&c| c > 0).count();
        eprintln!("tree turn {} pairs {n} deep visits {deep} over {used} pairs, max depth {md}, nodes by depth {:?}", b.turn, &per[..(md as usize + 1).min(16)]);
    }
    SearchResult {
        choices: mine,
        policy: sol.row,
        value: sol.value,
        eq_value,
        opp_choices: theirs,
        opp_policy,
        opp_eq,
        opp_human,
        row_values,
        row_worst,
        sims,
        ms: t0.elapsed().as_millis() as u64,
    }
}

fn gcd(a: usize, b: usize) -> usize {
    if b == 0 { a } else { gcd(b, a % b) }
}

/// Pairs the first pass had no time for get what their row and column say, counted as one try.
fn fill_untried(cols: usize, sum: &mut [f64], cnt: &mut [u32]) {
    if cnt.iter().all(|c| *c > 0) {
        return;
    }
    let rows = cnt.len() / cols;
    let (mut r, mut c, mut t) = (vec![(0f64, 0u32); rows], vec![(0f64, 0u32); cols], (0f64, 0u32));
    for (i, (&s, &k)) in sum.iter().zip(cnt.iter()).enumerate() {
        for x in [&mut r[i / cols], &mut c[i % cols], &mut t] {
            x.0 += s;
            x.1 += k;
        }
    }
    let all = if t.1 == 0 { 0.5 } else { t.0 / t.1 as f64 };
    let mean = |x: (f64, u32)| if x.1 == 0 { all } else { x.0 / x.1 as f64 };
    for i in 0..cnt.len() {
        if cnt[i] == 0 {
            sum[i] = (mean(r[i / cols]) + mean(c[i % cols]) - all).clamp(0.0, 1.0);
            cnt[i] = 1;
        }
    }
}

#[cfg(test)]
mod first_pass_tests {
    #[test]
    fn untried_pairs_follow_their_row_and_column() {
        // 0.6 0.4 / 0.8 ?: the second row is 0.2 better, the second column 0.2 worse
        let (mut s, mut c) = (vec![1.2, 0.4, 0.8, 0.0], vec![2, 1, 1, 0]);
        super::fill_untried(2, &mut s, &mut c);
        assert_eq!(c, [2, 1, 1, 1]);
        assert_eq!(&s[..3], [1.2, 0.4, 0.8]);
        assert!((s[3] - (0.8 + 0.4 - 0.6)).abs() < 1e-9, "{}", s[3]);
        let (mut s, mut c) = (vec![0.0; 4], vec![0; 4]);
        super::fill_untried(2, &mut s, &mut c);
        assert_eq!((s, c), (vec![0.5; 4], vec![1; 4]));
    }
}
